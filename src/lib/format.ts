import type { OrderStatus, RequestKind, RequestStatus } from "./types";

export const REQUEST_LABELS: Record<RequestKind, string> = {
  call_staff: "Staff called to the room",
  towels: "Fresh towels",
  cleaning: "Room cleaning",
  water: "Drinking water",
  bedding: "Extra pillows or blanket",
  other: "Request",
};

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  new: "Sent",
  in_progress: "On the way",
  done: "Done",
  cancelled: "Cancelled",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Received",
  preparing: "Preparing",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export function formatPrice(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : rupees.format(value);
}

const time = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
const dayTime = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
export function formatTime(iso: string): string {
  const date = new Date(iso);
  return Date.now() - date.getTime() > 20 * 3600 * 1000 ? dayTime.format(date) : time.format(date);
}

export function minutesAgo(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h ${minutes % 60} min ago`;
}

/** Current hour and minute in India, whatever the server or phone timezone. */
export function indiaClock(now = new Date()): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(now);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return { hour: get("hour"), minute: get("minute") };
}

export function greeting(now = new Date()): string {
  const { hour } = indiaClock(now);
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
