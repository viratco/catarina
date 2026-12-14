"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DbError, rpc } from "@/lib/db";
import { endStaffSession, pinMatches, requireStaff, startStaffSession } from "@/lib/session";
import type { OrderStatus, RequestKind, RequestStatus } from "@/lib/types";

export type ActionResult = { ok: true; total?: number | null } | { ok: false; error: string };

function guestError(error: unknown): ActionResult {
  const code = error instanceof DbError ? error.code : "unknown";
  if (code === "unknown" || code === "not_configured") console.error(error);
  const messages: Record<string, string> = {
    not_found: "This room was not found. Please scan the QR code in your room again.",
    room_closed: "Requests are paused for this room. Please call the caretaker.",
    too_many: "You've sent several requests in the last few minutes. Staff will be with you shortly.",
    bad_request: "Please add a short note so we know what you need.",
    bad_items: "Some items are no longer available. Please refresh the menu and try again.",
  };
  return { ok: false, error: messages[code] ?? "Something went wrong. Please try again, or call the caretaker." };
}

function roomNumber(value: unknown): number {
  const room = Number(value);
  return Number.isInteger(room) && room > 0 && room < 1000 ? room : 0;
}

// ---------------------------------------------------------------------------
// Guest
// ---------------------------------------------------------------------------

const KINDS: RequestKind[] = ["call_staff", "towels", "cleaning", "water", "bedding", "other"];

export async function sendRequest(room: number, kind: RequestKind, message: string): Promise<ActionResult> {
  if (!roomNumber(room) || !KINDS.includes(kind)) return guestError(new DbError("bad_request", "input"));
  try {
    await rpc("guest_request", { p_room: roomNumber(room), p_kind: kind, p_message: String(message ?? "").slice(0, 500) });
  } catch (error) {
    return guestError(error);
  }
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
    const result = await rpc<{ id: string; total: number | null }>("guest_order", {
      p_room: roomNumber(room),
      p_items: clean,
      p_note: String(note ?? "").slice(0, 500),
      p_deliver_at: String(deliverAt ?? "").slice(0, 40),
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

export async function saveSettings(form: FormData): Promise<void> {
  await requireStaff();
  await rpc("staff_save_settings", {
    p_property_name: text(form, "property_name", 80) || "Catarina by Sandane Homes",
    p_staff_phone: text(form, "staff_phone", 20).replace(/[^\d+]/g, ""),
    p_breakfast_hours: text(form, "breakfast_hours", 60),
    p_show_prices: form.get("show_prices") === "on",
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
