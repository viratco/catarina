import Link from "next/link";
import { LayoutGrid, LogOut, QrCode, Settings } from "lucide-react";
import { logout } from "@/app/actions";

const LINKS = [
  { href: "/staff", label: "Board", icon: LayoutGrid },
  { href: "/staff/setup", label: "Setup", icon: Settings },
  { href: "/staff/qr", label: "QR codes", icon: QrCode },
];

export function StaffNav({ active }: { active: string }) {
  return (
    <header className="s-top no-print">
      <div className="inner">
        <div className="brand">
          <span className="brand-mark">C</span>
          <span>
            <span className="s-title">Catarina</span>
            <span className="tiny" style={{ display: "block", opacity: 0.7 }}>
              Staff
            </span>
          </span>
        </div>
        <nav className="s-nav" aria-label="Staff">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className={active === link.href ? "on" : ""} aria-current={active === link.href ? "page" : undefined}>
              <link.icon />
              <span className="label">{link.label}</span>
            </Link>
          ))}
          <form action={logout}>
            <button aria-label="Sign out">
              <LogOut />
              <span className="label">Sign out</span>
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
