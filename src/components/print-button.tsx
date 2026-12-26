"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button type="button" className="btn btn-dark btn-sm" onClick={() => window.print()}>
      <Printer /> Print all
    </button>
  );
}

/** Prints only the card with this id (the rest of the page is hidden while printing). */
export function PrintCardButton({ cardId }: { cardId: string }) {
  const printOne = () => {
    const card = document.getElementById(cardId);
    if (!card) return;
    card.classList.add("print-solo");
    document.body.classList.add("printing-one");
    const done = () => {
      card.classList.remove("print-solo");
      document.body.classList.remove("printing-one");
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  };
  return (
    <button type="button" className="btn btn-sm" onClick={printOne}>
      <Printer /> Print
    </button>
  );
}
