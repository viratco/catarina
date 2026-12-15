"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import type { OrderStatus, RequestStatus } from "@/lib/types";

export function haptic(pattern: number | number[] = 12) {
  if (typeof navigator !== "undefined") navigator.vibrate?.(pattern);
}

/** Bottom sheet: slides up, closes on backdrop tap or Escape, keeps the page behind from scrolling. */
export function Sheet({
  open,
  onClose,
  label,
  children,
  locked = false,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  locked?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Latest close handler and lock state, read from the listeners below. Keeping them out of the
  // effect's dependencies matters: re-running it on every render (each keystroke in a text box
  // re-renders the parent) would move focus back to the sheet and close the phone keyboard.
  const latest = useRef({ onClose, locked });
  useEffect(() => {
    latest.current = { onClose, locked };
  });
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !latest.current.locked) latest.current.onClose();
    };
    document.addEventListener("keydown", onKey);
    // Focus the sheet once when it opens (for screen readers and Escape), never while typing.
    ref.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) return null;
  // Rendered at the end of <body> so it always sits above the tab bar and animated sections.
  return createPortal(
    <div className="sheet-backdrop" onClick={() => !locked && onClose()}>
      <div
        ref={ref}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-grip" />
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function SheetClose({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="icon-btn" onClick={onClick} disabled={disabled} aria-label="Close" style={{ marginLeft: "auto" }}>
      <X />
    </button>
  );
}

export function SuccessCheck() {
  return (
    <svg className="check-anim" viewBox="0 0 76 76" aria-hidden="true">
      <circle cx="38" cy="38" r="36" />
      <path d="M24 39 l10 10 l19 -21" />
    </svg>
  );
}

export type ToastState = { kind: "ok" | "error"; text: string } | null;

export function Toast({ toast, onDone }: { toast: ToastState; onDone: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onDone, toast.kind === "error" ? 5000 : 2600);
    return () => clearTimeout(timer);
  }, [toast, onDone]);
  if (!toast) return null;
  return (
    <div className={`toast ${toast.kind === "error" ? "error" : ""}`} role={toast.kind === "error" ? "alert" : "status"}>
      {toast.kind === "error" ? <CircleAlert /> : <CircleCheck />}
      {toast.text}
    </div>
  );
}

const REQUEST_STEPS: { status: RequestStatus; label: string }[] = [
  { status: "new", label: "Sent" },
  { status: "in_progress", label: "On the way" },
  { status: "done", label: "Done" },
];
const ORDER_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "new", label: "Received" },
  { status: "preparing", label: "Preparing" },
  { status: "delivered", label: "Delivered" },
];

/** Three-step progress bar for a request or an order. */
export function Steps({ type, status }: { type: "request" | "order"; status: RequestStatus | OrderStatus }) {
  const steps = type === "request" ? REQUEST_STEPS : ORDER_STEPS;
  const index = steps.findIndex((step) => step.status === status);
  const final = index === steps.length - 1;
  return (
    <div className="steps" aria-label={`Status: ${steps[index]?.label ?? status}`}>
      {steps.map((step, i) => (
        <div key={step.status} className={`step ${i <= index ? "on" : ""} ${i === index && !final ? "now" : ""}`}>
          <div className="step-bar" />
          <span>{step.label}</span>
        </div>
      ))}
    </div>
  );
}
