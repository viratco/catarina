"use client";

import { useState } from "react";
import { Check, Copy, Info, Wifi } from "lucide-react";
import { haptic } from "./ui";

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    // Older phones / non-HTTPS: fall back to a hidden textarea.
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

function Field({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="wifi-field">
      <div className="grow">
        <div className="label">{label}</div>
        <div className="value">{value || "—"}</div>
      </div>
      {value ? (
        <button
          type="button"
          className={`copy-btn ${copied ? "copied" : ""}`}
          aria-label={`Copy ${label.toLowerCase()}`}
          onClick={async () => {
            if (await copyText(value)) {
              haptic();
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy"}
        </button>
      ) : null}
    </div>
  );
}

export function WifiPass({ ssid, password }: { ssid: string; password: string }) {
  return (
    <div className="wifi">
      <div className="wifi-head">
        <div className="wifi-icon">
          <Wifi />
        </div>
        <div>
          <h2 style={{ fontSize: "1.3rem" }}>Wi-Fi</h2>
          <p className="small muted">For your phone, tablet or laptop</p>
        </div>
      </div>
      <div className="wifi-fields">
        <Field label="Network" value={ssid} />
        <Field label="Password" value={password} />
      </div>
      <p className="wifi-help">
        <Info />
        <span>
          Copy the password, then open Settings → Wi-Fi, choose {ssid ? <strong>{ssid}</strong> : "the network"} and paste it.
        </span>
      </p>
    </div>
  );
}
