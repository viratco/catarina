"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Languages } from "lucide-react";
import { LANG_COOKIE, staffText, type Lang } from "@/lib/staff-i18n";

/** हिंदी / English for the staff screens; remembered on this phone for a year. */
export function LangSwitch({ lang, className = "" }: { lang: Lang; className?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      className={`lang-switch ${className}`}
      disabled={pending}
      lang={lang === "hi" ? "en" : "hi"}
      onClick={() => {
        const next: Lang = lang === "hi" ? "en" : "hi";
        document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
        startTransition(() => router.refresh());
      }}
    >
      <Languages />
      <span>{staffText(lang).nav.switchTo}</span>
    </button>
  );
}
