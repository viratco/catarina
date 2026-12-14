"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, CirclePause, Coffee, House, ListChecks, Phone } from "lucide-react";
import type { GuestRoomData, RequestKind } from "@/lib/types";
import { ActivityCard, buildActivity } from "./activity";
import { BreakfastMenu } from "./breakfast";
import { SERVICES, ServiceSheet } from "./service";
import { Toast, type ToastState } from "./ui";
import { WifiPass } from "./wifi";

type Tab = "home" | "breakfast" | "activity";
const TABS: Tab[] = ["home", "breakfast", "activity"];
const TILES: RequestKind[] = ["towels", "cleaning", "water", "bedding"];

export function GuestApp({ data, greeting }: { data: GuestRoomData; greeting: string }) {
  const { room, settings, menu, requests, orders } = data;
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("home");
  const [service, setService] = useState<RequestKind | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const clearToast = useCallback(() => setToast(null), []);

  const activity = buildActivity(requests, orders);
  const active = activity.filter((entry) => entry.active);
  const open = room.accepting_requests;
  const firstName = settings.property_name.split(" by ")[0] || settings.property_name;

  // Open the tab named in the address (#breakfast, #activity) and keep it there on reload.
  useEffect(() => {
    const sync = () => {
      const fromHash = window.location.hash.slice(1) as Tab;
      setTab(TABS.includes(fromHash) ? fromHash : "home");
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  function go(next: Tab) {
    setTab(next);
    window.history.replaceState(null, "", next === "home" ? window.location.pathname : `#${next}`);
    window.scrollTo({ top: 0 });
  }

  const refresh = () => router.refresh();
  const showError = (text: string) => setToast({ kind: "error", text });

  return (
    <div className="g-shell">
      <Toast toast={toast} onDone={clearToast} />

      {tab === "home" ? (
        <div className="g-tab">
          <header className="hero">
            <div className="hero-top">
              <div className="brand">
                <span className="brand-mark">{firstName.charAt(0)}</span>
                <span className="brand-text">
                  {firstName}
                  <br />
                  by Sandane Homes
                </span>
              </div>
              <span className="room-pill">{room.name}</span>
            </div>
            <div className="hero-greet">
              <p suppressHydrationWarning>{greeting},</p>
              <h1>
                welcome to <em>{firstName}</em>
              </h1>
            </div>
          </header>

          <main className="g-main lift">
            {active.length ? (
              <section className="g-section" aria-live="polite">
                <div className="g-section-head">
                  <h2>Happening now</h2>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => go("activity")}>
                    See all
                  </button>
                </div>
                <div className="tracker">
                  {active.slice(0, 3).map((entry) => (
                    <ActivityCard
                      key={entry.type === "request" ? entry.request.id : entry.order.id}
                      entry={entry}
                      showPrices={settings.show_prices}
                    />
                  ))}
                </div>
              </section>
            ) : null}

            <WifiPass ssid={room.wifi_ssid} password={room.wifi_password} />

            {open ? (
              <>
                <section className="g-section">
                  <div className="g-section-head">
                    <h2>How can we help?</h2>
                  </div>
                  <button type="button" className="call-card" onClick={() => setService("call_staff")}>
                    <span className="bell">
                      <SERVICES.call_staff.icon />
                    </span>
                    <span>
                      <strong>Call staff to my room</strong>
                      <span>Someone will come right up</span>
                    </span>
                    <ChevronRight className="go" />
                  </button>
                  <div className="tiles">
                    {TILES.map((kind) => {
                      const option = SERVICES[kind];
                      return (
                        <button key={kind} type="button" className="tile" onClick={() => setService(kind)}>
                          <span className="ic">
                            <option.icon />
                          </span>
                          <span>
                            <strong>{option.title}</strong>
                            <span>{option.hint}</span>
                          </span>
                        </button>
                      );
                    })}
                    <button type="button" className="tile wide" onClick={() => setService("other")}>
                      <span className="ic">
                        <SERVICES.other.icon />
                      </span>
                      <span>
                        <strong>{SERVICES.other.title}</strong>
                        <span>{SERVICES.other.hint}</span>
                      </span>
                      <ChevronRight />
                    </button>
                  </div>
                </section>

                <button type="button" className="promo" onClick={() => go("breakfast")}>
                  <span className="ic">
                    <Coffee />
                  </span>
                  <span>
                    <strong>Breakfast in your room</strong>
                    <span className="small muted">
                      {settings.breakfast_hours ? `Order from the menu · ${settings.breakfast_hours}` : "Order from the menu"}
                    </span>
                  </span>
                  <ChevronRight />
                </button>
              </>
            ) : (
              <div className="paused">
                <CirclePause />
                <div>
                  <strong>Requests are paused for this room</strong>
                  <p className="small">Please speak to the caretaker if you need anything.</p>
                </div>
              </div>
            )}

            <footer className="g-foot stack" style={{ gap: 6 }}>
              {settings.staff_phone ? (
                <a href={`tel:${settings.staff_phone}`} className="btn btn-soft btn-sm" style={{ justifySelf: "center" }}>
                  <Phone /> Phone the caretaker
                </a>
              ) : null}
              <span>{settings.property_name} · Sushant Lok 3, Gurugram</span>
            </footer>
          </main>
        </div>
      ) : null}

      {tab === "breakfast" ? (
        <div className="g-tab">
          <header className="g-header static">
            <p className="eyebrow muted">{room.name}</p>
            <h1>Breakfast</h1>
          </header>
          <main className="g-main" style={{ gap: 12 }}>
            {open ? (
              <BreakfastMenu
                room={room.number}
                menu={menu}
                showPrices={settings.show_prices}
                hours={settings.breakfast_hours}
                onPlaced={refresh}
                onError={showError}
                onTrack={() => go("activity")}
              />
            ) : (
              <div className="paused">
                <CirclePause />
                <div>
                  <strong>Breakfast orders are paused for this room</strong>
                  <p className="small">Please speak to the caretaker.</p>
                </div>
              </div>
            )}
          </main>
        </div>
      ) : null}

      {tab === "activity" ? (
        <div className="g-tab">
          <header className="g-header">
            <p className="eyebrow muted">{room.name}</p>
            <h1>Activity</h1>
          </header>
          <main className="g-main top">
            {activity.length ? (
              <div className="timeline" aria-live="polite">
                {activity.map((entry) => (
                  <ActivityCard
                    key={entry.type === "request" ? entry.request.id : entry.order.id}
                    entry={entry}
                    showPrices={settings.show_prices}
                  />
                ))}
                <p className="tiny muted" style={{ textAlign: "center" }}>
                  Updates automatically. Shows the last 18 hours.
                </p>
              </div>
            ) : (
              <div className="empty">
                <div className="ic">
                  <ListChecks />
                </div>
                <h2>Nothing yet</h2>
                <p>Your requests and breakfast orders will appear here, with live updates from our team.</p>
                {open ? (
                  <div className="row" style={{ justifyContent: "center", marginTop: 6 }}>
                    <button type="button" className="btn" onClick={() => go("breakfast")}>
                      <Coffee /> Breakfast
                    </button>
                    <button type="button" className="btn btn-primary" onClick={() => setService("call_staff")}>
                      <SERVICES.call_staff.icon /> Call staff
                    </button>
                  </div>
                ) : null}
              </div>
            )}
          </main>
        </div>
      ) : null}

      <nav className="bottom-nav" aria-label="Main">
        <div className="inner">
          <button type="button" className={tab === "home" ? "on" : ""} onClick={() => go("home")} aria-current={tab === "home" ? "page" : undefined}>
            <House />
            Home
          </button>
          <button
            type="button"
            className={tab === "breakfast" ? "on" : ""}
            onClick={() => go("breakfast")}
            aria-current={tab === "breakfast" ? "page" : undefined}
          >
            <Coffee />
            Breakfast
          </button>
          <button
            type="button"
            className={tab === "activity" ? "on" : ""}
            onClick={() => go("activity")}
            aria-current={tab === "activity" ? "page" : undefined}
          >
            <ListChecks />
            Activity
            {active.length ? <span className="badge">{active.length}</span> : null}
          </button>
        </div>
      </nav>

      <ServiceSheet
        room={room.number}
        roomName={room.name}
        kind={service}
        onClose={() => setService(null)}
        onSent={refresh}
        onError={showError}
        onTrack={() => go("activity")}
      />
    </div>
  );
}
