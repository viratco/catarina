import { Barlow_Condensed, Cormorant_Garamond, IBM_Plex_Mono, IBM_Plex_Sans_Condensed } from "next/font/google";
import type { GuidelineCard } from "@/lib/guidelines";

// The same type as the Sandane Homes guideline cards already in the rooms.
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--gl-mono" });
const label = Barlow_Condensed({ subsets: ["latin"], weight: ["500"], variable: "--gl-label" });
const serif = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], variable: "--gl-serif" });
const sans = IBM_Plex_Sans_Condensed({ subsets: ["latin"], weight: ["400"], variable: "--gl-sans" });

/** White A5 cards, one per printed page. */
export function GuidelineCards({ cards }: { cards: GuidelineCard[] }) {
  return (
    <div className={`gl-cards ${mono.variable} ${label.variable} ${serif.variable} ${sans.variable}`}>
      {cards.map((card) => (
        <article className={`gl-card gl-${card.id}`} key={card.id}>
          <header className="gl-head">
            <div className="gl-welcome">
              <h2>{card.title}</h2>
              <p>{card.intro}</p>
            </div>
            <div className="gl-mark">
              <span className="gl-dogs" role="img" aria-label="Sandane Homes" />
              <span className="gl-label">{card.kicker}</span>
            </div>
          </header>
          <hr className="gl-rule" />
          <ul className="gl-list">
            {card.items.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon className="gl-ic" strokeWidth={1.35} />
                <span>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <footer className="gl-foot">
            <p className="gl-outro">{card.outro}</p>
            <p className="gl-sign">Catarina by Sandane Homes · Sushant Lok 3, Gurugram</p>
          </footer>
        </article>
      ))}
    </div>
  );
}
