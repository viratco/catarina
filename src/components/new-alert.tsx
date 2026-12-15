"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

/**
 * Rings (and vibrates, where supported) when a request or order id appears
 * that this tab has not seen yet, then again every 20 seconds while anything is
 * still new. Browsers only allow sound after a tap, so
 * staff turn it on once per device; the choice is remembered.
 */
export function NewAlert({
  newIds,
  text = { on: "Sound on", off: "Turn on sound" },
  titleTemplate = "(n) New · Catarina staff",
}: {
  newIds: string[];
  text?: { on: string; off: string };
  titleTemplate?: string;
}) {
  const seen = useRef<Set<string> | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const [soundOn, setSoundOn] = useState(false);

  useEffect(() => {
    // Restore the saved choice after hydration; sound is only possible once the AudioContext exists.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (localStorage.getItem("catarina-sound") === "on") setSoundOn(true);
  }, []);

  // A loud three-tone chime, played twice.
  const ring = useCallback(() => {
    audio.current ??= new AudioContext();
    const ctx = audio.current;
    void ctx.resume();
    [0, 0.18, 0.36, 0.9, 1.08, 1.26].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = [880, 1175, 1568][i % 3];
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.9, ctx.currentTime + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.18);
    });
  }, []);

  useEffect(() => {
    const fresh = newIds.filter((id) => !seen.current?.has(id));
    const first = seen.current === null;
    seen.current = new Set([...(seen.current ?? []), ...newIds]);
    document.title = newIds.length ? titleTemplate.replace("(n)", `(${newIds.length})`) : "Catarina staff";
    if (first || fresh.length === 0) return;
    navigator.vibrate?.([600, 200, 600, 200, 600]);
    if (soundOn) ring();
  }, [newIds, soundOn, ring, titleTemplate]);

  // While anything is still waiting, ring again every 20 seconds until someone taps it.
  const waiting = newIds.length > 0;
  useEffect(() => {
    if (!waiting || !soundOn) return;
    const timer = setInterval(() => {
      navigator.vibrate?.([400, 150, 400]);
      ring();
    }, 20_000);
    return () => clearInterval(timer);
  }, [waiting, soundOn, ring]);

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
      {soundOn ? text.on : text.off}
    </button>
  );
}
