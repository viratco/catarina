"use client";

import { useState, useTransition } from "react";
import { BedDouble, BellRing, GlassWater, MessageSquarePlus, ShowerHead, Sparkles, type LucideIcon } from "lucide-react";
import { sendRequest } from "@/app/actions";
import type { RequestKind } from "@/lib/types";
import { Sheet, SheetClose, SuccessCheck, haptic } from "./ui";

export type ServiceOption = {
  kind: RequestKind;
  icon: LucideIcon;
  title: string;
  hint: string;
  sheetText: string;
  placeholder: string;
  button: string;
  noteRequired?: boolean;
};

export const SERVICES: Record<RequestKind, ServiceOption> = {
  call_staff: {
    kind: "call_staff",
    icon: BellRing,
    title: "Call staff",
    hint: "Someone will come to your room",
    sheetText: "A member of staff will come to your room. Add a note if it helps us bring the right thing.",
    placeholder: "Anything we should know? (optional)",
    button: "Call staff now",
  },
  towels: {
    kind: "towels",
    icon: ShowerHead,
    title: "Fresh towels",
    hint: "A fresh set to your room",
    sheetText: "We'll bring fresh towels to your room.",
    placeholder: "How many? Bath, hand or both? (optional)",
    button: "Request towels",
  },
  cleaning: {
    kind: "cleaning",
    icon: Sparkles,
    title: "Clean my room",
    hint: "Housekeeping visit",
    sheetText: "Housekeeping will come and clean your room.",
    placeholder: "Prefer a time? e.g. after 2 pm (optional)",
    button: "Request cleaning",
  },
  water: {
    kind: "water",
    icon: GlassWater,
    title: "Drinking water",
    hint: "Brought to your room",
    sheetText: "We'll bring drinking water to your room.",
    placeholder: "How many bottles? (optional)",
    button: "Request water",
  },
  bedding: {
    kind: "bedding",
    icon: BedDouble,
    title: "Pillows & blanket",
    hint: "Extra bedding",
    sheetText: "We'll bring extra pillows or a blanket.",
    placeholder: "e.g. 2 pillows, 1 blanket (optional)",
    button: "Request bedding",
  },
  other: {
    kind: "other",
    icon: MessageSquarePlus,
    title: "Something else",
    hint: "Tell us what you need",
    sheetText: "Tell us what you need and we'll take care of it.",
    placeholder: "e.g. an iron, a hair dryer, help with the TV…",
    button: "Send request",
    noteRequired: true,
  },
};

export function ServiceSheet({
  room,
  roomName,
  kind,
  onClose,
  onSent,
  onError,
  onTrack,
}: {
  room: number;
  roomName: string;
  kind: RequestKind | null;
  onClose: () => void;
  onSent: () => void;
  onError: (message: string) => void;
  onTrack: () => void;
}) {
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();
  const option = kind ? SERVICES[kind] : null;

  function close() {
    setNote("");
    setSent(false);
    onClose();
  }

  function submit() {
    if (!option) return;
    startTransition(async () => {
      const result = await sendRequest(room, option.kind, note.trim());
      if (result.ok) {
        haptic([12, 60, 18]);
        setSent(true);
        onSent();
      } else {
        onError(result.error);
      }
    });
  }

  const Icon = option?.icon;
  return (
    <Sheet open={Boolean(option)} onClose={close} label={option?.title ?? "Request"} locked={pending}>
      {option && Icon ? (
        sent ? (
          <div className="success">
            <SuccessCheck />
            <h2>{option.kind === "call_staff" ? "Staff are on the way" : "Request sent"}</h2>
            <p className="muted">
              The team can see it now, tagged {roomName}. You can follow it in Activity.
            </p>
            <div className="row" style={{ width: "100%", marginTop: 8 }}>
              <button
                type="button"
                className="btn btn-lg grow"
                onClick={() => {
                  close();
                  onTrack();
                }}
              >
                Track it
              </button>
              <button type="button" className="btn btn-lg btn-dark grow" onClick={close}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="sheet-head">
              <div className="track-icon" style={{ width: 48, height: 48, borderRadius: 16 }}>
                <Icon />
              </div>
              <div>
                <h2>{option.title}</h2>
                <p className="small muted">{roomName}</p>
              </div>
              <SheetClose onClick={close} disabled={pending} />
            </div>
            <p className="muted">{option.sheetText}</p>
            <label className="field">
              <span className="sr-only">Note</span>
              <textarea
                className="textarea"
                maxLength={500}
                placeholder={option.placeholder}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                autoFocus={option.noteRequired}
              />
            </label>
            <button
              type="button"
              className="btn btn-primary btn-lg btn-block"
              onClick={submit}
              disabled={pending || (option.noteRequired && !note.trim())}
            >
              {pending ? "Sending…" : option.button}
            </button>
          </>
        )
      ) : null}
    </Sheet>
  );
}
