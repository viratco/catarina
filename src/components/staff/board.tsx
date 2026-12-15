"use client";

import { useEffect, useState, useTransition } from "react";
import { ChevronDown, Clock, Coffee, CircleCheck, X } from "lucide-react";
import { setOrderStatus, setRequestStatus } from "@/app/actions";
import { NewAlert } from "@/components/new-alert";
import { PushSetup } from "./push-setup";
import { SERVICES } from "@/components/guest/service";
import { ORDER_STATUS_LABELS, REQUEST_LABELS, REQUEST_STATUS_LABELS, formatPrice, formatTime } from "@/lib/format";
import type { BreakfastOrder, OrderStatus, RequestStatus, ServiceRequest, StaffBoardData } from "@/lib/types";

type Job =
  | { type: "request"; id: string; room: number; at: string; status: RequestStatus; request: ServiceRequest }
  | { type: "order"; id: string; room: number; at: string; status: OrderStatus; order: BreakfastOrder };

const LATE_NEW_MIN = 10;
const LATE_STARTED_MIN = 30;

function useNow(intervalMs = 20000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

function age(at: string, now: number): { text: string; minutes: number } {
  const minutes = Math.max(0, Math.floor((now - new Date(at).getTime()) / 60000));
  if (minutes < 1) return { text: "just now", minutes };
  if (minutes < 60) return { text: `${minutes} min ago`, minutes };
  return { text: `${Math.floor(minutes / 60)} h ${minutes % 60} min ago`, minutes };
}

function chipClass(status: RequestStatus | OrderStatus): string {
  if (status === "new") return "chip chip-new";
  if (status === "in_progress" || status === "preparing") return "chip chip-progress";
  if (status === "cancelled") return "chip chip-cancelled";
  return "chip chip-done";
}

function JobCard({ job, roomName, now }: { job: Job; roomName: string; now: number }) {
  const [pending, startTransition] = useTransition();
  const { text, minutes } = age(job.at, now);
  const late = job.status === "new" ? minutes >= LATE_NEW_MIN : minutes >= LATE_STARTED_MIN;

  function move(status: RequestStatus | OrderStatus) {
    startTransition(async () => {
      if (job.type === "request") await setRequestStatus(job.id, status as RequestStatus);
      else await setOrderStatus(job.id, status as OrderStatus);
    });
  }

  function cancel() {
    if (window.confirm(`Cancel this ${job.type === "order" ? "breakfast order" : "request"} for ${roomName}?`)) move("cancelled");
  }

  const Icon = job.type === "order" ? Coffee : (SERVICES[job.request.kind]?.icon ?? CircleCheck);
  const title = job.type === "order" ? "Breakfast" : job.request.kind === "call_staff" ? "Guest is calling staff" : REQUEST_LABELS[job.request.kind];
  const label = job.type === "order" ? ORDER_STATUS_LABELS[job.status] : REQUEST_STATUS_LABELS[job.status];

  return (
    <article className={`job ${job.status === "new" ? "is-new" : ""} ${late ? "is-late" : ""}`} aria-busy={pending}>
      <div className="job-head">
        <div className="room-badge" aria-label={roomName}>
          <small>Room</small>
          <b>{job.room}</b>
        </div>
        <div className="grow">
          <div className="job-title">
            <Icon />
            {title}
          </div>
          <div className={`job-age ${late ? "late" : ""}`} suppressHydrationWarning>
            {formatTime(job.at)} · {text}
            {late ? " · waiting" : ""}
          </div>
        </div>
        <span className={chipClass(job.status)}>{label}</span>
      </div>

      {job.type === "order" ? (
        <>
          <div className="job-when">
            <Clock /> Bring: {job.order.deliver_at}
          </div>
          <ul className="job-items">
            {job.order.items.map((line) => (
              <li key={line.item_id}>
                <b>{line.qty}×</b>
                <span className="grow">{line.name}</span>
              </li>
            ))}
          </ul>
          {job.order.note ? <div className="job-note">“{job.order.note}”</div> : null}
          {job.order.total !== null ? <div className="small muted">Total {formatPrice(job.order.total)}</div> : null}
        </>
      ) : job.request.message ? (
        <div className="job-note">“{job.request.message}”</div>
      ) : null}

      <div className="job-actions">
        {job.type === "request" ? (
          job.status === "new" ? (
            <button className="btn btn-primary main" onClick={() => move("in_progress")} disabled={pending}>
              On my way
            </button>
          ) : (
            <button className="btn btn-ok main" onClick={() => move("done")} disabled={pending}>
              Mark done
            </button>
          )
        ) : job.status === "new" ? (
          <button className="btn btn-primary main" onClick={() => move("preparing")} disabled={pending}>
            Start preparing
          </button>
        ) : (
          <button className="btn btn-ok main" onClick={() => move("delivered")} disabled={pending}>
            Mark delivered
          </button>
        )}
        <button className="icon-btn" style={{ width: 46, height: 46 }} onClick={cancel} disabled={pending} aria-label="Cancel" title="Cancel">
          <X />
        </button>
      </div>
    </article>
  );
}

export function StaffBoard({ data, renderedAt, vapidKey }: { data: StaffBoardData; renderedAt: string; vapidKey: string }) {
  const now = useNow();
  const [filter, setFilter] = useState<number | "all">("all");
  const { rooms, requests, orders } = data;
  const roomName = (number: number) => rooms.find((room) => room.number === number)?.name ?? `Room ${number}`;

  const jobs: Job[] = [
    ...requests.map((request) => ({ type: "request" as const, id: request.id, room: request.room_number ?? 0, at: request.created_at, status: request.status, request })),
    ...orders.map((order) => ({ type: "order" as const, id: order.id, room: order.room_number ?? 0, at: order.created_at, status: order.status, order })),
  ];
  const isOpen = (job: Job) => job.status === "new" || job.status === "in_progress" || job.status === "preparing";
  const open = jobs
    .filter(isOpen)
    .sort((a, b) => Number(b.status === "new") - Number(a.status === "new") || a.at.localeCompare(b.at));
  const finished = jobs.filter((job) => !isOpen(job)).sort((a, b) => b.at.localeCompare(a.at));
  const shown = filter === "all" ? open : open.filter((job) => job.room === filter);
  const newIds = open.filter((job) => job.status === "new").map((job) => job.id);
  const started = open.length - newIds.length;
  const doneToday = finished.filter((job) => job.status === "done" || job.status === "delivered").length;

  return (
    <div className="s-body">
      <div className="spread" style={{ flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: "1.9rem" }}>Today</h1>
          <span className="live" suppressHydrationWarning>
            <span className="pulse-dot" /> Live · updated {formatTime(renderedAt)}
          </span>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <NewAlert newIds={newIds} />
        </div>
      </div>

      <PushSetup vapidKey={vapidKey} />

      <div className="stats">
        <div className={`stat ${newIds.length ? "hot" : ""}`}>
          <span className="small muted">New</span>
          <span className="n">{newIds.length}</span>
        </div>
        <div className="stat">
          <span className="small muted">In progress</span>
          <span className="n">{started}</span>
        </div>
        <div className="stat">
          <span className="small muted">Done in 24 h</span>
          <span className="n">{doneToday}</span>
        </div>
      </div>

      <div className="filters" role="tablist" aria-label="Filter by room">
        <button role="tab" aria-selected={filter === "all"} className={`filter ${filter === "all" ? "on" : ""}`} onClick={() => setFilter("all")}>
          All rooms {open.length ? <span className="n">{open.length}</span> : null}
        </button>
        {rooms.map((room) => {
          const count = open.filter((job) => job.room === room.number).length;
          return (
            <button
              key={room.number}
              role="tab"
              aria-selected={filter === room.number}
              className={`filter ${filter === room.number ? "on" : ""} ${room.accepting_requests ? "" : "paused-room"}`}
              onClick={() => setFilter(room.number)}
              title={room.accepting_requests ? undefined : "Requests paused"}
            >
              {room.name}
              {count ? <span className="n">{count}</span> : null}
            </button>
          );
        })}
      </div>

      {shown.length ? (
        <div className="queue">
          {shown.map((job) => (
            <JobCard key={job.id} job={job} roomName={roomName(job.room)} now={now} />
          ))}
        </div>
      ) : (
        <div className="card calm">
          <div className="ic">
            <CircleCheck />
          </div>
          <h2>All caught up</h2>
          <p className="muted">
            {filter === "all" ? "No open requests or breakfast orders." : `Nothing open for ${roomName(filter)}.`} New ones appear here
            automatically.
          </p>
        </div>
      )}

      <details className="card panel">
        <summary>
          <span>Finished in the last 24 hours ({finished.length})</span>
          <ChevronDown />
        </summary>
        <div className="table-wrap">
          {finished.length ? (
            <table className="history">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Room</th>
                  <th>What</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {finished.map((job) => (
                  <tr key={job.id}>
                    <td suppressHydrationWarning>{formatTime(job.at)}</td>
                    <td>{roomName(job.room)}</td>
                    <td>
                      {job.type === "order"
                        ? `Breakfast: ${job.order.items.map((line) => `${line.qty}× ${line.name}`).join(", ")}`
                        : `${REQUEST_LABELS[job.request.kind]}${job.request.message ? `: ${job.request.message}` : ""}`}
                    </td>
                    <td>
                      <span className={chipClass(job.status)}>
                        {job.type === "order" ? ORDER_STATUS_LABELS[job.status] : REQUEST_STATUS_LABELS[job.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="small muted" style={{ paddingBottom: 8 }}>
              Nothing yet.
            </p>
          )}
        </div>
      </details>
    </div>
  );
}
