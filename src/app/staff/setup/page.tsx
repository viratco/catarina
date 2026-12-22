import Link from "next/link";
import { Building2, CircleCheck, Utensils, Wifi } from "lucide-react";
import { saveRoom, saveSettings, setWifiForAllRooms } from "@/app/actions";
import { MenuAdmin } from "@/components/staff/menu-admin";
import { StaffNav } from "@/components/staff-nav";
import { rpc } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { staffLang } from "@/lib/staff-lang";
import { isSpot, placePath } from "@/lib/places";
import type { StaffSetupData } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Setup · Catarina staff" };

type Tab = "property" | "rooms" | "menu";
type Props = { searchParams: Promise<{ saved?: string; tab?: string }> };

const TABS: { id: Tab; label: string; icon: typeof Wifi }[] = [
  { id: "rooms", label: "Rooms & Wi-Fi", icon: Wifi },
  { id: "menu", label: "Breakfast menu", icon: Utensils },
  { id: "property", label: "Property", icon: Building2 },
];

function Saved({ when }: { when: boolean }) {
  return when ? (
    <span className="saved-flash" role="status">
      <CircleCheck /> Saved
    </span>
  ) : null;
}

export default async function SetupPage({ searchParams }: Props) {
  await requireStaff();
  const params = await searchParams;
  const tab: Tab = TABS.some((item) => item.id === params.tab) ? (params.tab as Tab) : "rooms";
  const saved = params.saved;
  const { settings, rooms, menu } = await rpc<StaffSetupData>("staff_setup");
  const sameWifi = rooms.every((room) => room.wifi_ssid === rooms[0]?.wifi_ssid && room.wifi_password === rooms[0]?.wifi_password);

  return (
    <div className="s-shell">
      <StaffNav active="/staff/setup" lang={await staffLang()} />
      <div className="s-body">
        <div>
          <h1 style={{ fontSize: "1.9rem" }}>Setup</h1>
          <p className="small muted">Changes show on guests&apos; phones within seconds. No code changes needed.</p>
        </div>
        <nav className="setup-tabs" aria-label="Setup sections">
          {TABS.map((item) => (
            <Link key={item.id} href={`/staff/setup?tab=${item.id}`} className={tab === item.id ? "on" : ""} aria-current={tab === item.id ? "page" : undefined}>
              <item.icon /> {item.label}
            </Link>
          ))}
        </nav>

        {tab === "rooms" ? (
          <>
            <form action={setWifiForAllRooms} className="card pad stack">
              <div>
                <h2 style={{ fontSize: "1.3rem" }}>One Wi-Fi for the whole villa</h2>
                <p className="small muted">
                  {sameWifi ? "All rooms currently use the same network." : "Rooms currently have different networks."} Saving here
                  sets it on every room.
                </p>
              </div>
              <div className="form-grid">
                <label className="field">
                  <span>Network name</span>
                  <input className="input" name="wifi_ssid" defaultValue={rooms[0]?.wifi_ssid ?? ""} maxLength={64} required />
                </label>
                <label className="field">
                  <span>Password</span>
                  <input className="input" name="wifi_password" defaultValue={rooms[0]?.wifi_password ?? ""} maxLength={64} />
                </label>
              </div>
              <div className="row">
                <button className="btn btn-dark btn-sm">Apply to all rooms</button>
                <Saved when={saved === "wifi-all"} />
              </div>
            </form>

            <div className="room-grid">
              {rooms.map((room) => (
                <form key={room.number} action={saveRoom} className="card pad stack">
                  <input type="hidden" name="number" value={room.number} />
                  <div className="spread">
                    <div className="row" style={{ gap: 10 }}>
                      <div className="room-badge" style={{ width: 44, height: 44, borderRadius: 13 }}>
                        <b style={{ fontSize: "1.25rem" }}>{isSpot(room.number) ? room.name.charAt(0) : room.number}</b>
                      </div>
                      <div>
                        <strong>{room.name}</strong>
                        <div className="tiny muted">{placePath(room.number)}</div>
                      </div>
                    </div>
                    <Saved when={saved === `room-${room.number}`} />
                  </div>
                  <label className="field">
                    <span>Room name shown to guests</span>
                    <input className="input" name="name" defaultValue={room.name} maxLength={60} required />
                  </label>
                  <label className="field">
                    <span>Wi-Fi network</span>
                    <input className="input" name="wifi_ssid" defaultValue={room.wifi_ssid} maxLength={64} />
                  </label>
                  <label className="field">
                    <span>Wi-Fi password</span>
                    <input className="input" name="wifi_password" defaultValue={room.wifi_password} maxLength={64} />
                  </label>
                  <label className="switch">
                    <input type="checkbox" name="accepting_requests" defaultChecked={room.accepting_requests} />
                    Guests can send requests &amp; order
                  </label>
                  <button className="btn btn-sm">Save {room.name}</button>
                </form>
              ))}
            </div>
            <p className="small muted">
              Tip: switch &ldquo;Guests can send requests&rdquo; off while a room is empty, so an old photo of its QR code can&apos;t
              place orders. Wi-Fi still shows.
            </p>
          </>
        ) : null}

        {tab === "menu" ? (
          <section className="card pad stack">
            <div className="spread">
              <h2 style={{ fontSize: "1.3rem" }}>Breakfast menu</h2>
              <Saved when={saved === "menu"} />
            </div>
            <MenuAdmin menu={menu} />
          </section>
        ) : null}

        {tab === "property" ? (
          <form action={saveSettings} className="card pad stack">
            <h2 style={{ fontSize: "1.3rem" }}>Property</h2>
            <div className="form-grid">
              <label className="field">
                <span>Name shown to guests</span>
                <input className="input" name="property_name" defaultValue={settings.property_name} maxLength={80} />
              </label>
              <label className="field">
                <span>Help desk phone</span>
                <input className="input" name="staff_phone" type="tel" defaultValue={settings.staff_phone} placeholder="+91 98…" />
              </label>
              <label className="field">
                <span>Breakfast hours</span>
                <input className="input" name="breakfast_hours" defaultValue={settings.breakfast_hours} maxLength={60} placeholder="8:00 am to 11:00 am" />
              </label>
            </div>
            <p className="tiny muted">With a number here, every room page shows a &ldquo;Call the help desk&rdquo; button that rings it directly. Leave it empty to hide the button.</p>
            <label className="switch">
              <input type="checkbox" name="show_prices" defaultChecked={settings.show_prices} /> Show breakfast prices to guests
            </label>

            <h3 style={{ fontSize: "1.1rem", marginTop: 10 }}>Next stay and reviews</h3>
            <div className="form-grid">
              <label className="field">
                <span>WhatsApp number for bookings</span>
                <input className="input" name="booking_whatsapp" type="tel" defaultValue={settings.booking_whatsapp ? `+${settings.booking_whatsapp}` : ""} placeholder="+91 98…" />
              </label>
              <label className="field">
                <span>Short note under it (optional)</span>
                <input className="input" name="book_direct_note" defaultValue={settings.book_direct_note} maxLength={160} placeholder="e.g. a perk for booking direct" />
              </label>
              <label className="field">
                <span>Review link (optional)</span>
                <input className="input" name="review_url" type="url" defaultValue={settings.review_url} maxLength={300} placeholder="https://g.page/r/…" />
              </label>
            </div>
            <p className="tiny muted">
              With a WhatsApp number, guests see a &ldquo;Come back to Catarina&rdquo; card with a Book on WhatsApp button. Leave it
              empty to hide the card. Airbnb&rsquo;s rules don&rsquo;t allow inviting its guests to book outside Airbnb, so clear the
              number if that matters for the guests staying now. Only promise a perk in the note that you will give.
            </p>
            <div className="row">
              <button className="btn btn-dark btn-sm">Save</button>
              <Saved when={saved === "settings"} />
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
}
