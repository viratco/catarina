"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

/**
 * Beeps (and vibrates, where supported) when a request or order id appears
 * that this tab has not seen yet. Browsers only allow sound after a tap, so
 * staff turn it on once per device; the choice is remembered.
 */
export function NewAlert({ newIds }: { newIds: string[] }) {
  const seen = useRef<Set<string> | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    // Restore the saved choice after hydration; sound is only possible once the AudioContext exists.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (localStorage.getItem("catarina-sound") === "on") setSoundOn(true);
  }, []);

  useEffect(() => {
    const fresh = newIds.filter((id) => !seen.current?.has(id));
    const first = seen.current === null;
    seen.current = new Set([...(seen.current ?? []), ...newIds]);
    document.title = newIds.length ? `(${newIds.length}) New · Catarina staff` : "Catarina staff";
    if (first || fresh.length === 0) return;
    navigator.vibrate?.([200, 100, 200]);
    if (!soundOn) return;
    audio.current ??= new AudioContext();
    const ctx = audio.current;
    void ctx.resume();
    [0, 0.25].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.22);
    });
  }, [newIds, soundOn]);

  return (
    <button
      type="button"
      className={`btn btn-sm no-print ${soundOn ? "" : "btn-primary"}`}
      onClick={() => {
        const next = !soundOn;
        setSoundOn(next);
        localStorage.setItem("catarina-sound", next ? "on" : "off");
        if (next) {
          audio.current ??= new AudioContext();
          void audio.current.resume();
        }
      }}
    >
      {soundOn ? <Volume2 /> : <VolumeX />}
      {soundOn ? "Sound on" : "Turn on sound"}
    </button>
  );
}
