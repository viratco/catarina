"use client";

import { Coffee } from "lucide-react";
import { ORDER_STATUS_LABELS, REQUEST_LABELS, formatPrice, formatTime } from "@/lib/format";
import type { BreakfastOrder, ServiceRequest } from "@/lib/types";
import { SERVICES } from "./service";
import { Steps } from "./ui";

export type ActivityEntry =
  | { type: "request"; at: string; active: boolean; request: ServiceRequest }
  | { type: "order"; at: string; active: boolean; order: BreakfastOrder };

export function buildActivity(requests: ServiceRequest[], orders: BreakfastOrder[]): ActivityEntry[] {
  return [
    ...requests.map((request) => ({
      type: "request" as const,
      at: request.created_at,
      active: request.status === "new" || request.status === "in_progress",
      request,
    })),
    ...orders.map((order) => ({
      type: "order" as const,
      at: order.created_at,
      active: order.status === "new" || order.status === "preparing",
      order,
    })),
  ].sort((a, b) => Number(b.active) - Number(a.active) || b.at.localeCompare(a.at));
}

export function ActivityCard({ entry, showPrices }: { entry: ActivityEntry; showPrices: boolean }) {
  if (entry.type === "request") {
    const { request } = entry;
    const Icon = SERVICES[request.kind]?.icon ?? Coffee;
    return (
      <div className={`track ${entry.active ? "" : "done"}`}>
        <div className="track-top">
          <div className="track-icon">
            <Icon />
          </div>
          <div className="grow">
            <strong>{REQUEST_LABELS[request.kind]}</strong>
            <p className="tiny muted" suppressHydrationWarning>
              {formatTime(request.created_at)}
              {request.message ? ` · “${request.message}”` : ""}
            </p>
          </div>
          {entry.active ? <span className="pulse-dot" aria-hidden="true" /> : null}
        </div>
        {request.status === "cancelled" ? (
          <span className="chip chip-cancelled" style={{ width: "max-content" }}>
            Cancelled
          </span>
        ) : (
          <Steps type="request" status={request.status} />
        )}
      </div>
    );
  }

  const { order } = entry;
  return (
    <div className={`track ${entry.active ? "" : "done"}`}>
      <div className="track-top">
        <div className="track-icon">
          <Coffee />
        </div>
        <div className="grow">
          <strong>Breakfast</strong>
          <p className="tiny" style={{ fontWeight: 600, color: "var(--ink-2)" }}>
            {order.deliver_at === "As soon as possible" ? "As soon as possible" : `For ${order.deliver_at.charAt(0).toLowerCase()}${order.deliver_at.slice(1)}`}
          </p>
          <p className="tiny muted" suppressHydrationWarning>
            {order.items.map((line) => `${line.qty}× ${line.name}`).join(", ")}
            {showPrices && order.total !== null ? ` · ${formatPrice(order.total)}` : ""}
          </p>
        </div>
        {entry.active ? <span className="pulse-dot" aria-hidden="true" /> : null}
      </div>
      {order.status === "cancelled" ? (
        <span className="chip chip-cancelled" style={{ width: "max-content" }}>
          {ORDER_STATUS_LABELS.cancelled}
        </span>
      ) : (
        <Steps type="order" status={order.status} />
      )}
    </div>
  );
}
