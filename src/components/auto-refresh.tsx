"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Re-fetches the page on a timer while the tab is visible (not while typing), and again when it comes back into view. */
export function AutoRefresh({ seconds }: { seconds: number }) {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      // Skip while someone is typing in a field, so the page never shifts under their fingers.
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName ?? "");
      if (document.visibilityState === "visible" && !typing) router.refresh();
    };
    const timer = setInterval(refresh, seconds * 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router, seconds]);
  return null;
}
