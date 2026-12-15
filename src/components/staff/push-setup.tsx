"use client";

import { useEffect, useState } from "react";
import { BellOff, BellRing, Share, SquarePlus } from "lucide-react";
import { removePushSubscription, savePushSubscription } from "@/app/actions";

type State = "loading" | "no-key" | "ios-install" | "unsupported" | "denied" | "off" | "on" | "working";

function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function deviceLabel(): string {
  const ua = navigator.userAgent;
  const device = /iPhone|iPad/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : "Computer";
  return `${device} · ${new Date().toLocaleDateString("en-IN")}`;
}

const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

/**
 * Lets each staff phone turn on push notifications, which arrive even when the
 * app is closed. iPhones need the app added to the Home Screen first (iOS 16.4+).
 */
export function PushSetup({ vapidKey }: { vapidKey: string }) {
  const [state, setState] = useState<State>("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function check(): Promise<State> {
      if (!vapidKey) return "no-key";
      const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!supported) return isIos() && !isStandalone() ? "ios-install" : "unsupported";
      const reg = await navigator.serviceWorker.register("/sw.js");
      if (Notification.permission === "denied") return "denied";
      const sub = await reg.pushManager.getSubscription();
      if (!sub) return "off";
      // Keep the server's copy current (quietly, no test notification).
      await savePushSubscription(sub.toJSON(), deviceLabel(), false);
      return "on";
    }
    check()
      .then((next) => !cancelled && setState(next))
      .catch(() => !cancelled && setState("off"));
    return () => {
      cancelled = true;
    };
  }, [vapidKey]);

  async function turnOn() {
    setError("");
    setState("working");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe(); // a subscription made with an older key would never receive anything
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapidKey) });
      const result = await savePushSubscription(sub.toJSON(), deviceLabel());
      if (!result.ok) setError("Turned on, but the test notification didn't arrive. Check the phone's notification settings.");
      setState("on");
    } catch (e) {
      console.error(e);
      setError("Couldn't turn on notifications on this phone. Please try again.");
      setState("off");
    }
  }

  async function turnOff() {
    if (!confirm("Stop notifications on this phone?")) return;
    setState("working");
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await removePushSubscription(sub.endpoint).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
    setState("off");
  }

  if (state === "loading" || state === "no-key" || state === "unsupported") return null;

  if (state === "on") {
    return (
      <button type="button" className="btn btn-sm no-print" onClick={turnOff} title="Notifications are on for this phone">
        <BellRing /> Notifications on
      </button>
    );
  }

  return (
    <div className="push-card no-print">
      <span className="push-ic">{state === "denied" ? <BellOff /> : <BellRing />}</span>
      <div className="grow stack" style={{ gap: 4 }}>
        {state === "ios-install" ? (
          <>
            <strong>Get alerts on this iPhone</strong>
            <p className="small">
              Tap <Share className="inline-ic" /> Share, then <SquarePlus className="inline-ic" /> Add to Home Screen. Open
              Catarina from the Home Screen and turn on notifications here.
            </p>
          </>
        ) : state === "denied" ? (
          <>
            <strong>Notifications are blocked</strong>
            <p className="small">Allow notifications for this app in the phone&rsquo;s settings, then reopen this page.</p>
          </>
        ) : (
          <>
            <strong>Get an alert for every request</strong>
            <p className="small">New requests and breakfast orders arrive on this phone even when the app is closed.</p>
            {error ? <p className="small" style={{ color: "var(--danger)" }}>{error}</p> : null}
          </>
        )}
      </div>
      {state === "off" || state === "working" ? (
        <button type="button" className="btn btn-primary btn-sm" onClick={turnOn} disabled={state === "working"}>
          {state === "working" ? "Turning on…" : "Turn on"}
        </button>
      ) : null}
    </div>
  );
}
