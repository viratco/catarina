"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { DbError, rpc } from "@/lib/db";
import { REQUEST_LABELS } from "@/lib/format";
import { asLang, deliverLabel, staffText } from "@/lib/staff-i18n";
import { toHindi } from "@/lib/translate";
import { notifyOne, notifyStaff, type PushMessage } from "@/lib/push";
import { endStaffSession, pinMatches, requireStaff, startStaffSession } from "@/lib/session";
import type { OrderStatus, RequestKind, RequestStatus, StaffBoardData } from "@/lib/types";

export type ActionResult = { ok: true; total?: number | null } | { ok: false; error: string };

function guestError(error: unknown): ActionResult {
  const code = error instanceof DbError ? error.code : "unknown";
  if (code === "unknown" || code === "not_configured") console.error(error);
  const messages: Record<string, string> = {
    not_found: "This room was not found. Please scan the QR code in your room again.",
    room_closed: "Requests are paused for this room. Please call the help desk.",
    too_many: "You've sent several requests in the last few minutes. Staff will be with you shortly.",
    bad_request: "Please add a short note so we know what you need.",
    bad_items: "Some items are no longer available. Please refresh the menu and try again.",
  };
  return { ok: false, error: messages[code] ?? "Something went wrong. Please try again, or call the help desk." };
}

function roomNumber(value: unknown): number {
  const room = Number(value);
  return Number.isInteger(room) && room > 0 && room < 1000 ? room : 0;
}

// Re-alert staff phones at 2 and 4 minutes while nobody has picked the item up
// (it is still "new" on the board). Same tag, so the phone rings again instead of
// stacking notifications. Runs after the guest's response; the room page allows
// the function to live for up to 5 minutes (maxDuration).
/** Hindi for what the guest typed: saved for the staff board, returned for the phone alert ("" if unavailable). */
async function translateNote(type: "request" | "order", id: string, text: string): Promise<string> {
  const hindi = await toHindi(text);
  if (!hindi) return "";
  try {
    await rpc("staff_save_translation", { p_type: type, p_id: id, p_text: hindi });
  } catch {
    // The alert still carries the Hindi; only the board keeps showing the original words.
  }
  return hindi;
}

const REMIND_AFTER_MINUTES = [2, 4];

async function remindWhileNew(type: "request" | "order", id: string, alert: PushMessage): Promise<void> {
  let waited = 0;
  for (const minutes of REMIND_AFTER_MINUTES) {
    await new Promise((resolve) => setTimeout(resolve, (minutes - waited) * 60_000));
    waited = minutes;
    try {
      const board = await rpc<StaffBoardData>("staff_board");
      const item = type === "request" ? board.requests.find((r) => r.id === id) : board.orders.find((o) => o.id === id);
      if (!item || item.status !== "new") return;
    } catch {
      return;
    }
    await notifyStaff({
      ...alert,
      title: `⏰ ${minutes} मिनट से इंतज़ार · ${alert.title.replace(/^\S+ /, "")}`,
      body: `Still waiting ${minutes} min, nobody has picked this up. ${alert.body}`,
    });
  }
}

// ---------------------------------------------------------------------------
// Guest
// ---------------------------------------------------------------------------

const KINDS: RequestKind[] = ["call_staff", "towels", "cleaning", "water", "bedding", "other"];

export async function sendRequest(room: number, kind: RequestKind, message: string): Promise<ActionResult> {
  if (!roomNumber(room) || !KINDS.includes(kind)) return guestError(new DbError("bad_request", "input"));
  let created: { id: string } | null = null;
  try {
    created = await rpc<{ id: string }>("guest_request", {
      p_room: roomNumber(room),
      p_kind: kind,
      p_message: String(message ?? "").slice(0, 500),
    });
  } catch (error) {
    return guestError(error);
  }
  const note = String(message ?? "").trim();
  // Hindi on top, English underneath, so every staff phone can read it.
  const hindi = staffText("hi");
  const english = kind === "call_staff" ? `Room ${room} is calling staff` : `Room ${room}: ${REQUEST_LABELS[kind]}`;
  const alert = {
    title: `🔔 कमरा ${room} · ${kind === "call_staff" ? "मेहमान स्टाफ़ को बुला रहे हैं" : hindi.requests[kind]}`,
    body: note ? `${english} · “${note.slice(0, 140)}”` : english,
    tag: `request-${created?.id ?? `${room}-${kind}`}`,
  };
  // Sent after the guest already has the answer, so translation or a slow push service never delays them.
  after(async () => {
    const hindiNote = created?.id && note ? await translateNote("request", created.id, note) : "";
    const message = hindiNote ? { ...alert, body: `💬 ${hindiNote}\n${alert.body}` } : alert;
    await notifyStaff(message);
    if (created?.id) await remindWhileNew("request", created.id, message);
  });
  revalidatePath(`/room/${room}`);
  return { ok: true };
}

export async function placeOrder(
  room: number,
  items: { id: string; qty: number }[],
  note: string,
  deliverAt: string,
): Promise<ActionResult> {
  if (!roomNumber(room) || !Array.isArray(items)) return guestError(new DbError("bad_items", "input"));
  const clean = items
    .filter((item) => typeof item?.id === "string" && Number.isInteger(item.qty) && item.qty > 0)
    .map((item) => ({ id: item.id, qty: item.qty }));
  try {
    const result = await rpc<{
      id: string;
      total: number | null;
      items?: { name: string; qty: number }[];
      deliver_at?: string;
    }>("guest_order", {
      p_room: roomNumber(room),
      p_items: clean,
      p_note: String(note ?? "").slice(0, 500),
      p_deliver_at: String(deliverAt ?? "").slice(0, 40),
    });
    const alert = {
      title: `🍳 कमरा ${room} · नाश्ते का ऑर्डर${result?.deliver_at ? ` · ${deliverLabel(result.deliver_at, "hi")}` : ""}`,
      body: [
        `Room ${room}: breakfast`,
        (result?.items ?? []).map((line) => `${line.qty}× ${line.name}`).join(", "),
        result?.deliver_at ? `Bring: ${result.deliver_at}` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      tag: `order-${result?.id ?? room}`,
    };
    const guestNote = String(note ?? "").trim();
    after(async () => {
      const hindiNote = result?.id && guestNote ? await translateNote("order", result.id, guestNote) : "";
      const message = guestNote
        ? { ...alert, body: `${alert.body}\n💬 ${hindiNote || `“${guestNote.slice(0, 140)}”`}${hindiNote ? ` (“${guestNote.slice(0, 100)}”)` : ""}` }
        : alert;
      await notifyStaff(message);
      if (result?.id) await remindWhileNew("order", result.id, message);
    });
    revalidatePath(`/room/${room}`);
    return { ok: true, total: result?.total ?? null };
  } catch (error) {
    return guestError(error);
  }
}

// ---------------------------------------------------------------------------
// Staff
// ---------------------------------------------------------------------------

export async function login(_state: { error?: string } | undefined, form: FormData): Promise<{ error?: string }> {
  const pin = String(form.get("pin") ?? "");
  if (!pinMatches(pin)) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { error: "Wrong PIN." };
  }
  await startStaffSession();
  redirect("/staff");
}

export async function logout(): Promise<void> {
  await endStaffSession();
  redirect("/staff/login");
}

const REQUEST_STATUSES: RequestStatus[] = ["new", "in_progress", "done", "cancelled"];
const ORDER_STATUSES: OrderStatus[] = ["new", "preparing", "delivered", "cancelled"];

export async function setRequestStatus(id: string, status: RequestStatus): Promise<void> {
  await requireStaff();
  if (!REQUEST_STATUSES.includes(status)) return;
  await rpc("staff_set_request_status", { p_id: id, p_status: status });
  revalidatePath("/staff");
}

export async function setOrderStatus(id: string, status: OrderStatus): Promise<void> {
  await requireStaff();
  if (!ORDER_STATUSES.includes(status)) return;
  await rpc("staff_set_order_status", { p_id: id, p_status: status });
  revalidatePath("/staff");
}

function text(form: FormData, name: string, max: number): string {
  return String(form.get(name) ?? "").trim().slice(0, max);
}

function done(tab: "property" | "rooms" | "menu", saved: string): never {
  revalidatePath("/staff/setup");
  revalidatePath("/room/[room]", "page");
  redirect(`/staff/setup?tab=${tab}&saved=${saved}`);
}

// "+91 98123 45678" or "098123 45678" -> "919812345678"; a 10-digit Indian mobile gets 91 in front.
function whatsappDigits(value: string): string {
  let digits = value.replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length === 10) digits = `91${digits}`;
  return digits.length >= 11 && digits.length <= 15 ? digits : "";
}

function reviewUrl(value: string): string {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

export async function saveSettings(form: FormData): Promise<void> {
  await requireStaff();
  await rpc("staff_save_settings", {
    p_property_name: text(form, "property_name", 80) || "Catarina by Sandane Homes",
    p_staff_phone: text(form, "staff_phone", 20).replace(/[^\d+]/g, ""),
    p_breakfast_hours: text(form, "breakfast_hours", 60),
    p_show_prices: form.get("show_prices") === "on",
    p_booking_whatsapp: whatsappDigits(text(form, "booking_whatsapp", 24)),
    p_book_direct_note: text(form, "book_direct_note", 160),
    p_review_url: reviewUrl(text(form, "review_url", 300)),
  });
  done("property", "settings");
}

export async function saveRoom(form: FormData): Promise<void> {
  await requireStaff();
  const number = roomNumber(form.get("number"));
  if (!number) return;
  await rpc("staff_save_room", {
    p_number: number,
    p_name: text(form, "name", 60) || `Room ${number}`,
    p_wifi_ssid: text(form, "wifi_ssid", 64),
    p_wifi_password: String(form.get("wifi_password") ?? "").slice(0, 64),
    p_accepting_requests: form.get("accepting_requests") === "on",
  });
  done("rooms", `room-${number}`);
}

export async function setWifiForAllRooms(form: FormData): Promise<void> {
  await requireStaff();
  await rpc("staff_set_wifi_all", {
    p_wifi_ssid: text(form, "wifi_ssid", 64),
    p_wifi_password: String(form.get("wifi_password") ?? "").slice(0, 64),
  });
  done("rooms", "wifi-all");
}

export async function saveMenuItem(form: FormData): Promise<void> {
  await requireStaff();
  const id = text(form, "id", 36);
  const name = text(form, "name", 80);
  if (!name) return;
  const priceText = text(form, "price", 12);
  const price = priceText === "" ? null : Number(priceText);
  await rpc("staff_save_menu_item", {
    p_id: id || null,
    p_category: text(form, "category", 40),
    p_name: name,
    p_description: text(form, "description", 200),
    p_price: price !== null && Number.isFinite(price) && price >= 0 ? price : null,
    p_veg: form.get("veg") === "on",
    p_available: form.get("available") === "on",
    p_sort: Math.trunc(Number(form.get("sort")) || 0),
  });
  done("menu", "menu");
}

export async function deleteMenuItem(form: FormData): Promise<void> {
  await requireStaff();
  const id = text(form, "id", 36);
  if (id) await rpc("staff_delete_menu_item", { p_id: id });
  done("menu", "menu");
}

export async function setMenuItemAvailable(id: string, available: boolean): Promise<void> {
  await requireStaff();
  await rpc("staff_set_menu_item_available", { p_id: id, p_available: available });
  revalidatePath("/staff/setup");
  revalidatePath("/room/[room]", "page");
}

// ---------------------------------------------------------------------------
// Staff notifications
// ---------------------------------------------------------------------------

type PushSubscriptionInput = { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };

function cleanSubscription(input: PushSubscriptionInput) {
  const endpoint = String(input?.endpoint ?? "");
  const p256dh = String(input?.keys?.p256dh ?? "");
  const auth = String(input?.keys?.auth ?? "");
  if (!endpoint.startsWith("https://") || endpoint.length > 1000 || !p256dh || p256dh.length > 200 || !auth || auth.length > 100) {
    return null;
  }
  return { endpoint, p256dh, auth };
}

/** Saves this phone's subscription and, unless test is false, sends it a test notification. */
export async function savePushSubscription(
  input: PushSubscriptionInput,
  label: string,
  test = true,
  lang?: string,
): Promise<{ ok: boolean }> {
  await requireStaff();
  const sub = cleanSubscription(input);
  if (!sub) return { ok: false };
  await rpc("staff_push_save", { p_endpoint: sub.endpoint, p_p256dh: sub.p256dh, p_auth: sub.auth, p_label: String(label ?? "").slice(0, 120) });
  if (!test) return { ok: true };
  const t = staffText(asLang(lang)).push;
  const sent = await notifyOne(sub, { title: t.testTitle, body: t.testBody, tag: "catarina-test" });
  return { ok: sent };
}

export async function removePushSubscription(endpoint: string): Promise<void> {
  await requireStaff();
  await rpc("staff_push_remove", { p_endpoint: String(endpoint ?? "").slice(0, 1000) });
}
