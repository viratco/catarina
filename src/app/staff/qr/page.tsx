import { headers } from "next/headers";
import { Coffee, BellRing, Wifi, TriangleAlert } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import { StaffNav } from "@/components/staff-nav";
import { rpc } from "@/lib/db";
import { qrSvg, roomUrl } from "@/lib/qr";
import { requireStaff } from "@/lib/session";
import { staffLang } from "@/lib/staff-lang";
import type { StaffSetupData } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "QR codes · Catarina staff" };

async function baseUrl(): Promise<string> {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL;
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost:3000";
  const proto = list.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function QrPage() {
  await requireStaff();
  const base = await baseUrl();
  const { rooms, settings } = await rpc<StaffSetupData>("staff_setup");
  const cards = await Promise.all(
    rooms.map(async (room) => {
      const url = roomUrl(base, room.number);
      return { room, url, svg: await qrSvg(url) };
    }),
  );
  const local = /localhost|127\.0\.0\.1|192\.168\./.test(base);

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
          <PrintButton />
        </div>
        {local ? (
          <div className="paused no-print">
            <TriangleAlert />
            <div>
              <strong>This is a local address</strong>
              <p className="small">Print from the live site (or set NEXT_PUBLIC_APP_URL) so guests&apos; phones can open it.</p>
            </div>
          </div>
        ) : null}
        <div className="qr-grid">
          {cards.map(({ room, url, svg }) => (
            <div className="qr-card" key={room.number}>
              <div className="top">
                <span className="eyebrow" style={{ opacity: 0.75 }}>
                  {settings.property_name}
                </span>
                <span className="room">{room.name}</span>
              </div>
              <div className="code" dangerouslySetInnerHTML={{ __html: svg }} />
              <div className="bottom">
                <strong style={{ fontFamily: "var(--display)", fontWeight: 500, fontSize: "1.2rem" }}>Scan with your phone camera</strong>
                <div className="feats">
                  <span>
                    <Wifi /> Wi-Fi
                  </span>
                  <span>
                    <BellRing /> Room service
                  </span>
                  <span>
                    <Coffee /> Breakfast
                  </span>
                </div>
                <span className="tiny muted">{url.replace(/^https?:\/\//, "")}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
