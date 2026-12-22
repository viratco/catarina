import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import { StaffNav } from "@/components/staff-nav";
import { GUIDELINE_CARDS } from "@/lib/guidelines";
import { requireStaff } from "@/lib/session";
import { staffLang } from "@/lib/staff-lang";

export const dynamic = "force-dynamic";
export const metadata = { title: "Guideline cards · Catarina staff" };

export default async function GuidelinesPage() {
  await requireStaff();
  const pairs: (typeof GUIDELINE_CARDS)[] = [];
  for (let i = 0; i < GUIDELINE_CARDS.length; i += 2) pairs.push(GUIDELINE_CARDS.slice(i, i + 2));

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
            <p className="small muted">
              A5 cards, two to an A4 sheet (landscape). Print in colour with <strong>Background graphics</strong> on, then cut down the middle.
            </p>
          </div>
          <PrintButton />
        </div>
        <div className="gl-sheets">
          {pairs.map((pair, i) => (
            <div className="gl-sheet" key={i}>
              {pair.map((card) => (
                <article className={`gl-card gl-${card.id}`} key={card.id}>
                  <header className="gl-head">
                    <span className="qr-logo gl-logo" role="img" aria-label="Sandane Homes" />
                    <p className="gl-brand">
                      Catarina <span>by Sandane Homes</span>
                    </p>
                    <p className="gl-kicker">
                      <span>{card.kicker}</span>
                    </p>
                    <h2 className="gl-title">{card.title}</h2>
                    <p className="gl-intro">{card.intro}</p>
                  </header>
                  <ul className="gl-list">
                    {card.items.map(({ icon: Icon, title, text }) => (
                      <li key={title}>
                        <span className="gl-ic">
                          <Icon />
                        </span>
                        <span>
                          <strong>{title}</strong>
                          <span>{text}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <footer className="gl-outro">{card.outro}</footer>
                </article>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
