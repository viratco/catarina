import Link from "next/link";
import { headers } from "next/headers";
import { Armchair, BedDouble, BellRing, Clock, Coffee, Download, Flame, RotateCcw, Wine, Phone, Sparkles, ScrollText, Wifi, type LucideIcon } from "lucide-react";
import { PrintButton, PrintCardButton } from "@/components/print-button";
import { StaffNav } from "@/components/staff-nav";
import { rpc } from "@/lib/db";
import { spotByNumber, placePath } from "@/lib/places";
import { styledQrSvg } from "@/lib/qr";
import { requireStaff } from "@/lib/session";
import { staffLang } from "@/lib/staff-lang";
import type { StaffSetupData } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "QR codes · Catarina staff" };

// Printed cards must never point at a computer on this network: a local address
// (localhost, 127.0.0.1, 192.168.x) is swapped for the live site.
const LIVE_URL = "https://catarina-rooms.vercel.app";
const isLocal = (url: string) => /localhost|127\.0\.0\.1|192\.168\.|\.local\b/.test(url);

// Ready-made print PDFs in public/qr, made from these same cards and scan-tested. A room
// or area without one (added later) still has the Print button.
const READY_PDFS = new Set(["room-1", "room-2", "room-3", "room-4", "room-5", "pool-table", "terrace"]);
const cardSlug = (number: number) => spotByNumber(number)?.slug ?? `room-${number}`;

async function baseUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured && !isLocal(configured)) return configured;
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "";
  const url = `${list.get("x-forwarded-proto") ?? "https"}://${host}`;
  return host && !isLocal(host) ? url : LIVE_URL;
}

export default async function QrPage() {
  await requireStaff();
  const base = await baseUrl();
  const { rooms, settings } = await rpc<StaffSetupData>("staff_setup");
  const cards = await Promise.all(
    rooms.map(async (room) => {
      const url = `${base.replace(/\/+$/, "")}${placePath(room.number)}`;
      return { room, url, svg: styledQrSvg(url, { logoHref: "/brand/sandane-mark.png", dark: "#14302a", eye: "#9a6a28" }) };
    }),
  );

  return (
    <div className="s-shell">
      <StaffNav active="/staff/qr" lang={await staffLang()} />
      <div className="s-body">
        <div className="spread no-print" style={{ flexWrap: "wrap" }}>
          <div>
            <h1 style={{ fontSize: "1.9rem" }}>Room QR codes</h1>
            <p className="small muted">
              They open <strong>{base.replace(/^https?:\/\//, "")}/room/…</strong>. Print, cut and place one in each room.
            </p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <Link href="/staff/qr/guidelines" className="btn btn-sm">
              <ScrollText /> Guideline cards
            </Link>
            <a href="/qr/catarina-qr-cards.pdf" download className="btn btn-sm">
              <Download /> All cards (PDF)
            </a>
            <PrintButton />
          </div>
        </div>
        <div className="qr-sheets">
          {sheets(cards, 4).map((sheet, i) => (
            <div className="qr-sheet" key={i}>
              {sheet.map(({ room, svg }) => (
                <div className="qr-item" id={`card-${cardSlug(room.number)}`} key={room.number}>
                <article className="qr-card">
                  <header className="qr-head">
                    <span className="qr-logo" role="img" aria-label="Sandane Homes" />
                    <h2 className="qr-name">Catarina</h2>
                    <p className="qr-by">
                      <i aria-hidden="true" />
                      <span>by Sandane Homes</span>
                      <i aria-hidden="true" />
                    </p>
                  </header>
                  <div className="qr-arch">
                    <p className="qr-room">{room.name}</p>
                    <div className="qr-frame" dangerouslySetInnerHTML={{ __html: svg }} />
                    <p className="qr-scan">Scan with your phone camera</p>
                    <p className="qr-noapp">No app, no sign-up</p>
                  </div>
                  <div className="qr-feats">
                    <p className="qr-orn">
                      <span>At your fingertips</span>
                    </p>
                    <ul>
                      {features(room.number, Boolean(settings.staff_phone)).map(({ icon: Icon, text }) => (
                        <li key={text}>
                          <Icon />
                          {text}
                        </li>
                      ))}
                    </ul>
                    <p className="qr-more">…and many more</p>
                  </div>
                </article>
                <div className="qr-tools no-print">
                  {READY_PDFS.has(cardSlug(room.number)) ? (
                    <a href={`/qr/catarina-qr-${cardSlug(room.number)}.pdf`} download className="btn btn-dark btn-sm">
                      <Download /> Download PDF
                    </a>
                  ) : null}
                  <PrintCardButton cardId={`card-${cardSlug(room.number)}`} />
                </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const SPOT_ICONS: Record<string, LucideIcon> = {
  bell: BellRing,
  wifi: Wifi,
  rack: RotateCcw,
  ice: Wine,
  bonfire: Flame,
  chairs: Armchair,
};

function features(number: number, helpDesk: boolean) {
  const spot = spotByNumber(number);
  if (spot) {
    const list = spot.card.map(({ icon, text }) => ({ icon: SPOT_ICONS[icon] ?? Sparkles, text }));
    return [...list, helpDesk ? { icon: Phone, text: "Call the help desk" } : { icon: Clock, text: "Staff alerted instantly" }];
  }
  return [
    { icon: Wifi, text: "Wi-Fi name & password" },
    { icon: BellRing, text: "Call staff to your room" },
    { icon: Sparkles, text: "Fresh towels & cleaning" },
    { icon: BedDouble, text: "Water, pillows & blankets" },
    { icon: Coffee, text: "Breakfast to your room" },
    helpDesk ? { icon: Phone, text: "Call the help desk" } : { icon: Clock, text: "Follow your request live" },
  ];
}

/** Four cards to a printed A4 sheet. */
function sheets<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
