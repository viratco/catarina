"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowRight, Delete } from "lucide-react";
import { login } from "@/app/actions";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function LoginForm({ wrongText }: { wrongText: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  const [pin, setPin] = useState("");
  const [shake, setShake] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Wrong PIN: shake the dots and clear them.
  useEffect(() => {
    if (!state?.error) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPin("");
    setShake(true);
    navigator.vibrate?.([40, 40, 40]);
    const timer = setTimeout(() => setShake(false), 450);
    return () => clearTimeout(timer);
  }, [state]);

  // Physical keyboards work too.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (/^\d$/.test(event.key)) setPin((value) => (value + event.key).slice(0, 12));
      else if (event.key === "Backspace") setPin((value) => value.slice(0, -1));
      else if (event.key === "Enter") formRef.current?.requestSubmit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const press = (digit: string) => setPin((value) => (value + digit).slice(0, 12));

  return (
    <form ref={formRef} action={action} className="stack" style={{ gap: 18 }}>
      <input type="hidden" name="pin" value={pin} />
      <div className={`pin-dots ${shake ? "shake" : ""}`} aria-label={`${pin.length} digits entered`}>
        {Array.from({ length: Math.max(4, Math.min(12, pin.length + (pin.length < 12 ? 1 : 0))) }).map((_, i) => (
          <i key={i} className={i < pin.length ? "on" : ""} />
        ))}
      </div>
      <p className="small" style={{ textAlign: "center", color: "var(--danger)", minHeight: 20, fontWeight: 600 }} role="alert">
        {state?.error ? wrongText : ""}
      </p>
      <div className="keypad">
        {KEYS.map((digit) => (
          <button key={digit} type="button" onClick={() => press(digit)} disabled={pending}>
            {digit}
          </button>
        ))}
        <button type="button" className="fn" onClick={() => setPin((value) => value.slice(0, -1))} aria-label="Delete" disabled={pending}>
          <Delete />
        </button>
        <button type="button" onClick={() => press("0")} disabled={pending}>
          0
        </button>
        <button
          type="submit"
          aria-label="Sign in"
          disabled={pending || pin.length < 4}
          style={{ background: "var(--forest)", color: "var(--forest-ink)", borderColor: "var(--forest)" }}
        >
          {pending ? "…" : <ArrowRight />}
        </button>
      </div>
    </form>
  );
}
