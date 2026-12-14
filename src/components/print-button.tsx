"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button type="button" className="btn btn-dark btn-sm" onClick={() => window.print()}>
      <Printer /> Print all
    </button>
  );
}
