"use client";

import { useMemo, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { deleteMenuItem, saveMenuItem, setMenuItemAvailable } from "@/app/actions";
import { formatPrice } from "@/lib/format";
import type { StaffSetupData } from "@/lib/types";

type Item = StaffSetupData["menu"][number];

function Editor({ item, categories, onClose }: { item: Item | "new"; categories: string[]; onClose: () => void }) {
  const editing = item === "new" ? null : item;
  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <form className="modal" action={saveMenuItem} onClick={(event) => event.stopPropagation()}>
        <div className="spread">
          <h2 style={{ fontSize: "1.5rem" }}>{editing ? "Edit item" : "New menu item"}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X />
          </button>
        </div>
        <input type="hidden" name="id" value={editing?.id ?? ""} />
        <label className="field">
          <span>Name</span>
          <input className="input" name="name" defaultValue={editing?.name ?? ""} maxLength={80} required autoFocus />
        </label>
        <label className="field">
          <span>Description (optional)</span>
          <input className="input" name="description" defaultValue={editing?.description ?? ""} maxLength={200} placeholder="e.g. Two parathas with curd and pickle" />
        </label>
        <div className="form-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <label className="field">
            <span>Section</span>
            <input className="input" name="category" list="menu-categories" defaultValue={editing?.category ?? categories[0] ?? "Breakfast"} maxLength={40} />
            <datalist id="menu-categories">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </label>
          <label className="field">
            <span>Price ₹ (blank = no price)</span>
            <input className="input" name="price" inputMode="decimal" defaultValue={editing?.price ?? ""} placeholder="e.g. 180" />
          </label>
          <label className="field">
            <span>Position (lower shows first)</span>
            <input className="input" name="sort" type="number" defaultValue={editing?.sort ?? 0} />
          </label>
        </div>
        <div className="row" style={{ gap: 18 }}>
          <label className="switch">
            <input type="checkbox" name="veg" defaultChecked={editing?.veg ?? true} /> Vegetarian
          </label>
          <label className="switch">
            <input type="checkbox" name="available" defaultChecked={editing?.available ?? true} /> On the menu
          </label>
        </div>
        <div className="row" style={{ justifyContent: "space-between", marginTop: 4 }}>
          {editing ? (
            <button
              className="btn btn-ghost"
              style={{ color: "var(--danger)" }}
              formAction={deleteMenuItem}
              formNoValidate
              onClick={(event) => {
                if (!window.confirm(`Delete “${editing.name}” from the menu? Past orders keep their copy.`)) event.preventDefault();
              }}
            >
              <Trash2 /> Delete
            </button>
          ) : (
            <span />
          )}
          <button className="btn btn-dark">{editing ? "Save changes" : "Add to menu"}</button>
        </div>
      </form>
    </div>,
    document.body,
  );
}

function Row({ item, onEdit }: { item: Item; onEdit: () => void }) {
  const [available, setAvailable] = useState(item.available);
  const [pending, startTransition] = useTransition();
  return (
    <div className={`menu-admin-row ${available ? "" : "off"}`}>
      <div className="menu-admin-info" style={{ minWidth: 0 }}>
        <div className="dish-name">
          <span className={`veg ${item.veg ? "" : "non"}`} aria-hidden="true" />
          {item.name}
        </div>
        <div className="tiny muted">
          {item.price !== null ? formatPrice(item.price) : "No price"}
          {item.description ? ` · ${item.description}` : ""}
        </div>
      </div>
      <label className="switch" title={available ? "On the menu" : "Hidden from guests"}>
        <input
          type="checkbox"
          checked={available}
          disabled={pending}
          aria-label={`${item.name} on the menu`}
          onChange={(event) => {
            const next = event.target.checked;
            setAvailable(next);
            startTransition(() => setMenuItemAvailable(item.id, next));
          }}
        />
      </label>
      <button type="button" className="icon-btn" onClick={onEdit} aria-label={`Edit ${item.name}`}>
        <Pencil />
      </button>
    </div>
  );
}

export function MenuAdmin({ menu }: { menu: Item[] }) {
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const groups = useMemo(() => {
    const map = new Map<string, Item[]>();
    for (const item of menu) map.set(item.category, [...(map.get(item.category) ?? []), item]);
    return [...map.entries()];
  }, [menu]);

  return (
    <div className="stack">
      <div className="spread">
        <p className="small muted">Switch an item off when it&apos;s sold out; guests stop seeing it straight away.</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing("new")}>
          <Plus /> Add item
        </button>
      </div>
      {groups.length === 0 ? <p className="muted">No menu items yet. Add the first one.</p> : null}
      {groups.map(([category, items]) => (
        <div key={category} className="menu-admin">
          <h3 className="menu-admin-cat">{category}</h3>
          {items.map((item) => (
            <Row key={`${item.id}-${item.available}`} item={item} onEdit={() => setEditing(item)} />
          ))}
        </div>
      ))}
      {editing ? <Editor item={editing} categories={groups.map(([category]) => category)} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}
