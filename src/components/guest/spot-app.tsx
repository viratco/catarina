"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Armchair,
  BellRing,
  Box,
  ChevronRight,
  CircleDot,
  CirclePause,
  Flame,
  MessageSquarePlus,
  Phone,
  RotateCcw,
  Sparkles,
  Wine,
  type LucideIcon,
} from "lucide-react";
import { sendRequest } from "@/app/actions";
import type { Spot, SpotAsk } from "@/lib/places";
import type { GuestRoomData, RequestKind } from "@/lib/types";
import { Sheet, SheetClose, SuccessCheck, Toast, haptic, type ToastState } from "./ui";
import { WifiPass } from "./wifi";

const ICONS: Record<string, LucideIcon> = {
  cues: CircleDot,
  chalk: Box,
  rack: RotateCcw,
  ice: Wine,
  bonfire: Flame,
  chairs: Armchair,
  clean: Sparkles,
};

const ROOM_KEY = "catarina-my-room";

function savedRoom(rooms: { number: number }[]): number | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = Number(window.localStorage.getItem(ROOM_KEY));
    return rooms.some((room) => room.number === saved) ? saved : null;
  } catch {
    return null;
  }
}

type Pick = { kind: RequestKind; title: string; text: string; placeholder: string; button: string; message: string; icon: LucideIcon; noteRequired?: boolean };

export function SpotApp({
  spot,
  data,
  rooms,
  greeting,
}: {
  spot: Spot;
  data: GuestRoomData;
  rooms: { number: number; name: string }[];
  greeting: string;
}) {
  const { room: place, settings } = data;
  const router = useRouter();
  // The guest's room, remembered on this phone (their room page saves it too). Only
  // shown inside the request sheet, so reading it on first render can't cause a mismatch.
  const [myRoom, setMyRoom] = useState<number | null>(() => savedRoom(rooms));
  const [pick, setPick] = useState<Pick | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const clearToast = useCallback(() => setToast(null), []);
  const firstName = settings.property_name.split(" by ")[0] || settings.property_name;
  const open = place.accepting_requests;

  function chooseRoom(number: number) {
    const next = myRoom === number ? null : number;
    setMyRoom(next);
    try {
      if (next) window.localStorage.setItem(ROOM_KEY, String(next));
      else window.localStorage.removeItem(ROOM_KEY);
    } catch {
      // Private mode: the choice just isn't remembered.
    }
  }

  const callStaff: Pick = {
    kind: "call_staff",
    title: `Call staff to ${spot.the}`,
    text: `Someone will come to ${spot.the}. Add a note if it helps us bring the right thing.`,
    placeholder: "Anything we should know? (optional)",
    button: "Call staff now",
    message: "",
    icon: BellRing,
  };
  const fromAsk = (ask: SpotAsk): Pick => ({
    kind: "other",
    title: ask.label,
    text: `${ask.hint}. The team will take care of it at ${spot.the}.`,
    placeholder: "Anything to add? (optional)",
    button: "Send request",
    message: ask.message,
    icon: ICONS[ask.id] ?? MessageSquarePlus,
  });
  const other: Pick = {
    kind: "other",
    title: "Something else",
    text: `Tell us what you need at ${spot.the}.`,
    placeholder: "e.g. more plates, a speaker, help with the lights…",
    button: "Send request",
    message: "",
    icon: MessageSquarePlus,
    noteRequired: true,
  };

  return (
    <div className="g-shell">
      <Toast toast={toast} onDone={clearToast} />
      <header className="hero">
        <div className="hero-top">
          <div className="brand">
            <span className="brand-mark">{firstName.charAt(0)}</span>
            <span className="brand-text">
              {firstName}
              <br />
              by Sandane Homes
            </span>
          </div>
          <span className="room-pill">{place.name}</span>
        </div>
        <div className="hero-greet">
          <p suppressHydrationWarning>{greeting},</p>
          <h1>
            enjoy <em>{spot.the}</em>
          </h1>
        </div>
      </header>

      <main className="g-main lift" style={{ paddingBottom: 32 }}>
        <WifiPass ssid={place.wifi_ssid} password={place.wifi_password} />

        {open ? (
          <section className="g-section">
            <div className="g-section-head">
              <h2>How can we help?</h2>
            </div>
            <button type="button" className="call-card" onClick={() => setPick(callStaff)}>
              <span className="bell">
                <BellRing />
              </span>
              <span>
                <strong>Call staff to {spot.the}</strong>
                <span>Someone will come right over</span>
              </span>
              <ChevronRight className="go" />
            </button>
            {settings.staff_phone ? <HelpDesk phone={settings.staff_phone} /> : null}
            <div className="tiles">
              {spot.asks.map((ask) => {
                const Icon = ICONS[ask.id] ?? MessageSquarePlus;
                return (
                  <button key={ask.id} type="button" className="tile" onClick={() => setPick(fromAsk(ask))}>
                    <span className="ic">
                      <Icon />
                    </span>
                    <span>
                      <strong>{ask.label}</strong>
                      <span>{ask.hint}</span>
                    </span>
                  </button>
                );
              })}
              <button type="button" className="tile wide" onClick={() => setPick(other)}>
                <span className="ic">
                  <MessageSquarePlus />
                </span>
                <span>
                  <strong>Something else</strong>
                  <span>Tell us what you need</span>
                </span>
                <ChevronRight />
              </button>
            </div>
          </section>
        ) : (
          <>
            <div className="paused">
              <CirclePause />
              <div>
                <strong>Requests are paused here right now</strong>
                <p className="small">Please call the help desk if you need anything.</p>
              </div>
            </div>
            {settings.staff_phone ? <HelpDesk phone={settings.staff_phone} /> : null}
          </>
        )}

        {spot.notes.length ? (
          <section className="spot-notes">
            {spot.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </section>
        ) : null}

        <footer className="g-foot stack" style={{ gap: 6 }}>
          <span>{settings.property_name} · Sushant Lok 3, Gurugram</span>
        </footer>
      </main>

      <SpotSheet
        spot={spot}
        pick={pick}
        rooms={rooms}
        myRoom={myRoom}
        onRoom={chooseRoom}
        onClose={() => setPick(null)}
        onSent={() => router.refresh()}
        onError={(text) => setToast({ kind: "error", text })}
      />
    </div>
  );
}

function SpotSheet({
  spot,
  pick,
  rooms,
  myRoom,
  onRoom,
  onClose,
  onSent,
  onError,
}: {
  spot: Spot;
  pick: Pick | null;
  rooms: { number: number; name: string }[];
  myRoom: number | null;
  onRoom: (number: number) => void;
  onClose: () => void;
  onSent: () => void;
  onError: (message: string) => void;
}) {
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  function close() {
    setNote("");
    setSent(false);
    onClose();
  }

  function submit() {
    if (!pick) return;
    // e.g. "Room 3 guest. Ice and glasses. 4 people": staff know who to look for.
    const who = myRoom ? `${rooms.find((room) => room.number === myRoom)?.name ?? `Room ${myRoom}`} guest` : "";
    const message = [who, pick.message, note.trim()].filter(Boolean).join(". ");
    startTransition(async () => {
      const result = await sendRequest(spot.number, pick.kind, message);
      if (result.ok) {
        haptic([12, 60, 18]);
        setSent(true);
        onSent();
      } else {
        onError(result.error);
      }
    });
  }

  const Icon = pick?.icon;
  return (
    <Sheet open={Boolean(pick)} onClose={close} label={pick?.title ?? "Request"} locked={pending}>
      {pick && Icon ? (
        sent ? (
          <div className="success">
            <SuccessCheck />
            <h2>{pick.kind === "call_staff" ? "We've told the team" : "Request sent"}</h2>
            <p className="muted">
              {pick.kind === "call_staff"
                ? `Someone will come to ${spot.the} shortly.`
                : `The team has your request and will be at ${spot.the} shortly.`}
            </p>
            <button type="button" className="btn btn-lg btn-dark" style={{ width: "100%", marginTop: 8 }} onClick={close}>
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="sheet-head">
              <div className="track-icon" style={{ width: 48, height: 48, borderRadius: 16 }}>
                <Icon />
              </div>
              <div>
                <h2>{pick.title}</h2>
                <p className="small muted">{spot.name}</p>
              </div>
              <SheetClose onClick={close} disabled={pending} />
            </div>
            <p className="muted">{pick.text}</p>
            {rooms.length ? (
              <div className="room-pick">
                <span className="small">Which room are you staying in? (optional)</span>
                <div className="room-pick-row">
                  {rooms.map((room) => (
                    <button
                      key={room.number}
                      type="button"
                      className={myRoom === room.number ? "on" : ""}
                      aria-pressed={myRoom === room.number}
                      onClick={() => onRoom(room.number)}
                    >
                      {room.name}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <label className="field">
              <span className="sr-only">Note</span>
              <textarea
                className="textarea"
                maxLength={400}
                placeholder={pick.placeholder}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                autoFocus={pick.noteRequired}
              />
            </label>
            <button
              type="button"
              className="btn btn-primary btn-lg btn-block"
              onClick={submit}
              disabled={pending || (pick.noteRequired && !note.trim())}
            >
              {pending ? "Sending…" : pick.button}
            </button>
          </>
        )
      ) : null}
    </Sheet>
  );
}

function HelpDesk({ phone }: { phone: string }) {
  const m = phone.match(/^\+91(\d{5})(\d{5})$/);
  return (
    <a className="desk-card" href={`tel:${phone}`}>
      <span className="desk-ic">
        <Phone />
      </span>
      <span className="grow">
        <strong>Call the help desk</strong>
        <span>{m ? `+91 ${m[1]} ${m[2]}` : phone}</span>
      </span>
      <span className="desk-go">Call</span>
    </a>
  );
}
