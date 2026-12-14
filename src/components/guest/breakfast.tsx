"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowRight, Clock, Minus, Plus } from "lucide-react";
import { placeOrder } from "@/app/actions";
import { formatPrice, indiaClock } from "@/lib/format";
import type { MenuItem } from "@/lib/types";
import { Sheet, SheetClose, SuccessCheck, haptic } from "./ui";

const ASAP = "As soon as possible";
const SLOT_MINUTES = [450, 480, 510, 540, 570, 600, 630, 660]; // 7:30 am … 11:00 am

function clock(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${hour > 12 ? hour - 12 : hour}:${String(minute).padStart(2, "0")} am`;
}

/** Delivery choices that make sense right now (India time): later today during breakfast, otherwise tomorrow. */
function deliveryOptions(): { heading: string; slots: { label: string; value: string }[] } {
  const { hour, minute } = indiaClock();
  const now = hour * 60 + minute;
  if (now >= 300 && now <= 640) {
    const later = SLOT_MINUTES.filter((slot) => slot >= now + 20);
    return {
      heading: "Today",
      slots: [{ label: ASAP, value: ASAP }, ...later.map((slot) => ({ label: clock(slot), value: `Today, ${clock(slot)}` }))],
    };
  }
  const day = now < 300 ? "This morning" : "Tomorrow";
  return {
    heading: day === "Tomorrow" ? "Tomorrow morning" : "This morning",
    slots: SLOT_MINUTES.map((slot) => ({ label: clock(slot), value: `${day}, ${clock(slot)}` })),
  };
}

type Cart = Record<string, number>;

export function BreakfastMenu({
  room,
  menu,
  showPrices,
  hours,
  onPlaced,
  onError,
  onTrack,
}: {
  room: number;
  menu: MenuItem[];
  showPrices: boolean;
  hours: string;
  onPlaced: () => void;
  onError: (message: string) => void;
  onTrack: () => void;
}) {
  const storageKey = `catarina-cart-${room}`;
  const [cart, setCart] = useState<Cart>({});
  const [checkout, setCheckout] = useState(false);
  const [placedAt, setPlacedAt] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [options, setOptions] = useState<ReturnType<typeof deliveryOptions> | null>(null);
  const [deliverAt, setDeliverAt] = useState(ASAP);
  const [activeCat, setActiveCat] = useState("");
  const [pending, startTransition] = useTransition();
  const groupRefs = useRef<Record<string, HTMLElement | null>>({});

  // Keep the cart if the guest reloads or leaves and comes back.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "{}") as Cart;
      const valid = Object.fromEntries(Object.entries(saved).filter(([id]) => menu.some((item) => item.id === id)));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCart(valid);
    } catch {
      /* ignore */
    }
    // Only on first load: later menu changes are handled at checkout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    sessionStorage.setItem(storageKey, JSON.stringify(cart));
  }, [cart, storageKey]);

  const categories = useMemo(() => {
    const groups = new Map<string, MenuItem[]>();
    for (const item of menu) groups.set(item.category, [...(groups.get(item.category) ?? []), item]);
    return [...groups.entries()];
  }, [menu]);

  // Highlight the category chip for the section on screen.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveCat(visible[0].target.getAttribute("data-cat") ?? "");
      },
      { rootMargin: "-80px 0px -55% 0px" },
    );
    Object.values(groupRefs.current).forEach((node) => node && observer.observe(node));
    return () => observer.disconnect();
  }, [categories]);

  const lines = menu.filter((item) => cart[item.id]).map((item) => ({ item, qty: cart[item.id] }));
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const priced = showPrices && lines.every((line) => line.item.price !== null);
  const total = lines.reduce((sum, line) => sum + (line.item.price ?? 0) * line.qty, 0);

  function change(id: string, delta: number) {
    haptic(8);
    setCart((current) => {
      const qty = Math.max(0, Math.min(10, (current[id] ?? 0) + delta));
      const next = { ...current };
      if (qty) next[id] = qty;
      else delete next[id];
      return next;
    });
  }

  function openCheckout() {
    const next = deliveryOptions();
    setOptions(next);
    setDeliverAt(next.slots[next.slots[0]?.value === ASAP ? 0 : 1]?.value ?? next.slots[0]?.value ?? ASAP);
    setPlacedAt(null);
    setCheckout(true);
  }

  function closeCheckout() {
    setCheckout(false);
    setPlacedAt(null);
  }

  function submit() {
    startTransition(async () => {
      const result = await placeOrder(
        room,
        lines.map((line) => ({ id: line.item.id, qty: line.qty })),
        note.trim(),
        deliverAt,
      );
      if (result.ok) {
        haptic([12, 60, 18]);
        setCart({});
        setNote("");
        setPlacedAt(deliverAt);
        onPlaced();
      } else {
        onError(result.error);
      }
    });
  }

  if (menu.length === 0) {
    return (
      <div className="empty">
        <div className="ic">
          <Clock />
        </div>
        <h2>Menu coming soon</h2>
        <p>Breakfast ordering isn&apos;t open yet. Please call staff if you need anything.</p>
      </div>
    );
  }

  return (
    <>
      {hours ? (
        <p className="small muted" style={{ display: "flex", gap: 6, alignItems: "center", padding: "0 4px" }}>
          <Clock size={15} /> Served {hours}, brought to your room
        </p>
      ) : null}

      {categories.length > 1 ? (
        <nav className="cat-bar" aria-label="Menu sections">
          {categories.map(([category]) => (
            <button
              key={category}
              type="button"
              className={`cat-chip ${activeCat === category ? "on" : ""}`}
              onClick={() => groupRefs.current[category]?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              {category}
            </button>
          ))}
        </nav>
      ) : null}

      {categories.map(([category, items]) => (
        <section
          key={category}
          className="menu-group"
          data-cat={category}
          ref={(node) => {
            groupRefs.current[category] = node;
          }}
        >
          <h3>{category}</h3>
          {items.map((item) => {
            const qty = cart[item.id] ?? 0;
            return (
              <div className={`dish ${qty ? "in-cart" : ""}`} key={item.id}>
                <div>
                  <div className="dish-name">
                    <span className={`veg ${item.veg ? "" : "non"}`} role="img" aria-label={item.veg ? "Vegetarian" : "Non-vegetarian"} />
                    {item.name}
                  </div>
                  {item.description ? <p className="dish-desc">{item.description}</p> : null}
                  {showPrices && item.price !== null ? <p className="dish-price">{formatPrice(item.price)}</p> : null}
                </div>
                {qty ? (
                  <div className="stepper">
                    <button type="button" onClick={() => change(item.id, -1)} aria-label={`One less ${item.name}`}>
                      <Minus />
                    </button>
                    <span aria-live="polite">{qty}</span>
                    <button type="button" onClick={() => change(item.id, 1)} aria-label={`One more ${item.name}`} disabled={qty >= 10}>
                      <Plus />
                    </button>
                  </div>
                ) : (
                  <button type="button" className="add" onClick={() => change(item.id, 1)} aria-label={`Add ${item.name}`}>
                    ADD <Plus />
                  </button>
                )}
              </div>
            );
          })}
        </section>
      ))}

      {count > 0 && !checkout ? (
        <div className="cart-float">
          <button type="button" onClick={openCheckout}>
            <span className="count">{count}</span>
            <span>
              <strong style={{ display: "block" }}>{count === 1 ? "1 item" : `${count} items`}</strong>
              <span className="tiny" style={{ opacity: 0.7 }}>
                {priced ? formatPrice(total) : "Breakfast order"}
              </span>
            </span>
            <span className="cta">
              View order <ArrowRight />
            </span>
          </button>
        </div>
      ) : null}

      <Sheet open={checkout} onClose={closeCheckout} label="Your breakfast order" locked={pending}>
        {placedAt ? (
          <div className="success">
            <SuccessCheck />
            <h2>Order placed</h2>
            <p className="muted">
              {placedAt === ASAP ? "We'll bring it as soon as it's ready." : `We'll bring it ${placedAt.replace(",", " at").toLowerCase()}.`}
            </p>
            <div className="row" style={{ width: "100%", marginTop: 8 }}>
              <button
                type="button"
                className="btn btn-lg grow"
                onClick={() => {
                  closeCheckout();
                  onTrack();
                }}
              >
                Track order
              </button>
              <button type="button" className="btn btn-lg btn-dark grow" onClick={closeCheckout}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="sheet-head">
              <h2>Your order</h2>
              <SheetClose onClick={closeCheckout} disabled={pending} />
            </div>

            <div className="bill">
              {lines.map(({ item, qty }) => (
                <div className="bill-line" key={item.id}>
                  <span className={`veg ${item.veg ? "" : "non"}`} aria-hidden="true" />
                  <span className="grow">{item.name}</span>
                  <div className="mini-step">
                    <button type="button" onClick={() => change(item.id, -1)} aria-label={`One less ${item.name}`}>
                      <Minus />
                    </button>
                    <span>{qty}</span>
                    <button type="button" onClick={() => change(item.id, 1)} aria-label={`One more ${item.name}`} disabled={qty >= 10}>
                      <Plus />
                    </button>
                  </div>
                  {showPrices && item.price !== null ? (
                    <span style={{ minWidth: 56, textAlign: "right", fontWeight: 600 }}>{formatPrice(item.price * qty)}</span>
                  ) : null}
                </div>
              ))}
              {lines.length === 0 ? <p className="muted small">Your order is empty.</p> : null}
              {priced && lines.length ? (
                <div className="bill-total">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              ) : null}
            </div>

            {options ? (
              <div className="field">
                <span>When should we bring it? · {options.heading}</span>
                <div className="slots" role="radiogroup" aria-label="Delivery time">
                  {options.slots.map((slot) => (
                    <button
                      key={slot.value}
                      type="button"
                      role="radio"
                      aria-checked={deliverAt === slot.value}
                      className={`slot ${deliverAt === slot.value ? "on" : ""}`}
                      onClick={() => setDeliverAt(slot.value)}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <label className="field">
              <span>Notes for the kitchen (optional)</span>
              <textarea
                className="textarea"
                maxLength={500}
                placeholder="e.g. Less spicy, no onion, extra cups"
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>

            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={submit} disabled={pending || lines.length === 0}>
              {pending ? "Placing order…" : priced ? `Place order · ${formatPrice(total)}` : "Place order"}
            </button>
          </>
        )}
      </Sheet>
    </>
  );
}
