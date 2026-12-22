import Link from "next/link";
import { ArrowLeft, FileDown } from "lucide-react";
import { GuidelineCards } from "@/components/guideline-cards";
import { PrintButton } from "@/components/print-button";
import { StaffNav } from "@/components/staff-nav";
import { GUIDELINE_CARDS } from "@/lib/guidelines";
import { requireStaff } from "@/lib/session";
import { staffLang } from "@/lib/staff-lang";

export const dynamic = "force-dynamic";
export const metadata = { title: "Guideline cards · Catarina staff" };

export default async function GuidelinesPage() {
  await requireStaff();
  return (
    <div className="s-shell">
      <StaffNav active="/staff/qr" lang={await staffLang()} />
      <div className="s-body">
        <div className="spread no-print" style={{ flexWrap: "wrap" }}>
          <div>
            <Link href="/staff/qr" className="small muted" style={{ display: "inline-flex", gap: 4, alignItems: "center" }}>
              <ArrowLeft className="inline-ic" /> QR codes
            </Link>
            <h1 style={{ fontSize: "1.9rem" }}>Guideline cards</h1>
            <p className="small muted">A5 cards, one per page. Edit the words in src/lib/guidelines.ts.</p>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <a className="btn btn-sm" href="/guidelines/catarina-guidelines.pdf" download>
              <FileDown /> PDF
            </a>
            <PrintButton />
          </div>
        </div>
        <div style={{ marginTop: 18 }}>
          <GuidelineCards cards={GUIDELINE_CARDS} />
        </div>
      </div>
    </div>
  );
}
