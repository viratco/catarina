import Link from "next/link";
import { LayoutGrid, LogOut, QrCode, Settings } from "lucide-react";
import { logout } from "@/app/actions";
import { staffText, type Lang } from "@/lib/staff-i18n";
import { LangSwitch } from "./staff/lang-switch";
import { Wordmark } from "@/components/wordmark";

export function StaffNav({ active, lang = "en" }: { active: string; lang?: Lang }) {
  const t = staffText(lang).nav;
  const LINKS = [
    { href: "/staff", label: t.board, icon: LayoutGrid },
    { href: "/staff/setup", label: t.setup, icon: Settings },
    { href: "/staff/qr", label: t.qr, icon: QrCode },
  ];
  return (
    <header className="s-top no-print">
      <div className="inner">
        <div className="brand">
          <span>
            <Wordmark tagline="" className="wm-nav" />
            <span className="tiny" style={{ display: "block", opacity: 0.7 }}>
              {t.staff}
            </span>
          </span>
        </div>
        <LangSwitch lang={lang} />
        <nav className="s-nav" aria-label="Staff">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={active === link.href ? "on" : ""} aria-current={active === link.href ? "page" : undefined}>
              <link.icon />
              <span className="label">{link.label}</span>
            </Link>
          ))}
          <form action={logout}>
            <button aria-label={t.signOut}>
              <LogOut />
              <span className="label">{t.signOut}</span>
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
