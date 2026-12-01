import { book } from "@/lib/data";
import { SHOW_SAMPLE_SECTIONS } from "@/lib/flags";
import { pct } from "@/lib/format";
import DebatesChat from "./DebatesChat";
import type { Security } from "@/lib/types";

export type SectionId = "valuation" | "comps" | "targets" | "filings" | "debates";

/** The sections this component renders: the ones still drawn from the sample
 *  book. Valuation and Filings come from EDGAR and are rendered by their own
 *  components, and the type is what stops this file being handed one of them
 *  and silently falling through to Debates. */
export type SampleSectionId = Exclude<SectionId, "valuation" | "filings">;

/** Drawn from a source rather than from `lib/data.ts`, so no dagger and no
 *  dependence on the sample book having the ticker. One set, read by the tab
 *  strip and by the page, so the two cannot disagree about what is real. */
export const REAL_SECTIONS = new Set<SectionId>(["valuation", "filings"]);

const ALL_SECTIONS: { id: SectionId; label: string }[] = [
  { id: "valuation", label: "Valuation" },
  { id: "comps", label: "Comps" },
  { id: "targets", label: "Targets" },
  { id: "filings", label: "Filings" },
  { id: "debates", label: "Debates" },
];

export const SECTIONS = ALL_SECTIONS.filter(
  (s) => SHOW_SAMPLE_SECTIONS || REAL_SECTIONS.has(s.id),
);

export default function SecuritySections({
  security,
  section,
}: {
  security: Security;
  section: SampleSectionId;
}) {
  if (section === "comps") {
    return (
      <>
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Mkt cap</th>
                <th>EV/EBITDA</th>
                <th>P/E fwd</th>
                <th>Rev growth</th>
                <th>Gross margin</th>
              </tr>
            </thead>
            <tbody>
              {security.comps.map((c) => (
                <tr key={c.ticker} style={c.self ? { background: "var(--surf2)" } : undefined}>
                  <td>
                    <span className="tk">{c.ticker}</span>
                    {/* What the peer does, so the row means something to
                        someone who does not already know the sector. */}
                    {book.businesses[c.ticker] && (
                      <div className="does">{book.businesses[c.ticker].does}</div>
                    )}
                  </td>
                  <td className="n">{c.marketCap}</td>
                  <td className="n">{c.evEbitda}</td>
                  <td className="n">{c.forwardPE}</td>
                  <td className="n">{c.revGrowth}</td>
                  <td className="n">{c.grossMargin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
          <p className="fine">
            <span className="dtag" style={{ marginLeft: 0 }}>sample</span> Peers by exposure to
            accelerated computing.
          </p>
        </div>
      </>
    );
  }

  if (section === "targets") {
    const sorted = [...security.targets].map((t) => t.target).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    return (
      <>
        <div className="pad">
          <p className="lbl">
            Median ${median}, {pct((median / security.price - 1) * 100)} from here
          </p>
        </div>
        {security.targets.map((t) => (
          <article className="art" key={t.firm}>
            <div className="src">
              <span>{t.firm}</span>
              <span>{t.rating}</span>
              <span>{t.when}</span>
            </div>
            <h3 className="pt">
              ${t.target} <span className="fine">{pct((t.target / security.price - 1) * 100)}</span>
            </h3>
            <p className="why">{t.note}</p>
            <a
              className="fine"
              href={`https://www.google.com/search?q=${encodeURIComponent(
                `${t.firm} ${security.name} price target note`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Research note →
            </a>
          </article>
        ))}
      </>
    );
  }

  return (
    <>
      <div className="pad">
        <p className="sub">{security.debates.length} open questions.</p>
      </div>
      {security.debates.map((d) => (
        <article className="art" key={d.question}>
          <h3>{d.question}</h3>
          <dl className="dl" style={{ marginTop: 12 }}>
            <dt>Where it stands</dt>
            <dd>{d.state}</dd>
            <dt>Why it moves price</dt>
            <dd>{d.why}</dd>
            <dt>What to watch</dt>
            <dd>{d.watch}</dd>
          </dl>
        </article>
      ))}
      <DebatesChat canned={security.cannedChat} />
    </>
  );
}
