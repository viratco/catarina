import "server-only";
import webpush from "web-push";
import { rpc } from "@/lib/db";

/**
 * Web Push to staff phones. Needs VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and
 * VAPID_SUBJECT (a mailto: or https: contact). Without them, nothing is sent.
 */
type Subscription = { endpoint: string; p256dh: string; auth: string };
export type PushMessage = { title: string; body: string; tag?: string; url?: string };

export function vapidPublicKey(): string {
  return process.env.VAPID_PUBLIC_KEY ?? "";
}

function configured(): boolean {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY || !VAPID_SUBJECT) return false;
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  return true;
}

async function sendOne(sub: Subscription, message: PushMessage): Promise<boolean> {
  try {
    await webpush.sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(message),
      { TTL: 60 * 60, urgency: "high", topic: message.tag?.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || undefined },
    );
    return true;
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    // The phone unsubscribed or the browser dropped it: forget it.
    if (status === 404 || status === 410) await rpc("staff_push_remove", { p_endpoint: sub.endpoint }).catch(() => {});
    else console.error("push failed", status ?? error);
    return false;
  }
}

/** Sends to every subscribed staff phone. Never throws. */
export async function notifyStaff(message: PushMessage): Promise<void> {
  try {
    if (!configured()) return;
    const subs = await rpc<Subscription[]>("staff_push_list");
    await Promise.all(subs.map((sub) => sendOne(sub, message)));
  } catch (error) {
    console.error("notifyStaff", error);
  }
}

/** Sends to one phone, e.g. the confirmation right after turning notifications on. */
export async function notifyOne(sub: Subscription, message: PushMessage): Promise<boolean> {
  return configured() ? sendOne(sub, message) : false;
}
