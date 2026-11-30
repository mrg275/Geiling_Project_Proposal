export const metadata = { title: "Grid · Design lab" };

/* --------------------------------------------------------------------------
 * Concept 05 — GRID
 *
 * Mood: rigorous, spacious, absolute. A Zürich exhibition broadside pinned
 * above a desk at one in the morning — inked once, no undo.
 *
 * Borrowed from outside interface design: the Swiss modular grid (12 columns,
 * 24px gutters, 8px baseline, all of it left visible as a hairline field, the
 * way a designer leaves the guides on a working proof) crossed with
 * ARCHITECTURAL DIMENSIONING — extension lines, decade ticks and a witness
 * mark, which is how the 52-week range is drawn here.
 *
 * System:
 *   colour    paper #f5f4f1 · ink #0a0a0a · ink2 #5a5a57 (5.9:1) ·
 *             rule #8c8b86 (3.1:1) · grid field #dedcd6 · accent #cf2d00
 *   accent    means ACTION. Exactly one solid vermilion object exists on this
 *             page: the primary button on the newest filing. Nothing else is
 *             coloured — not the price, not the witness mark, not direction.
 *   sample    is typographic, never chromatic: outline type for the figure,
 *             and the word, knocked out white on black.
 *   type      one face, Helvetica lineage, tabular figures.
 *             180 / 76 / 44 / 38 / 17 / 13 / 11 — a 16x span with a cliff in
 *             the middle. That ratio is the hierarchy.
 *   rules     2px ink = band · 1px ink = inside a band · 1px #8c8b86 = rows
 *             and blanks · 1px #dedcd6 = the column field. No cards, no
 *             corners, no shadows, no fills.
 *   motion    120ms linear. Swiss does not ease.
 * ----------------------------------------------------------------------- */

const SIX_MONTHS =
  "0,210 20,220 40,203.3 60,190 80,196.7 100,180 120,166.7 140,173.3 " +
  "160,156.7 180,143.3 200,153.3 220,163.3 240,146.7 260,126.7 280,116.7 " +
  "300,130 320,140 340,123.3 360,106.7 380,93.3 400,103.3 420,86.7 440,73.3 " +
  "460,83.3 480,96.7 500,110 520,123.3 540,136.7 560,153.3 580,166.7 600,180 " +
  "620,190 640,173.3 660,160 680,143.3 700,130 720,113.3 740,100 760,110 " +
  "780,90 800,76.7 820,63.3 840,73.3 860,56.7 880,46.7 900,60 920,70 " +
  "940,53.3 960,40 980,30 1000,43.3 1020,56.7 1040,66.7 1060,50 1080,36.7 " +
  "1100,23.3 1120,33.3 1140,46.7 1160,53.3 1180,40 1200,33.6";

const RANGES = ["1D", "5D", "1M", "6M", "YTD", "5Y", "Total"];

const SECTIONS = [
  { label: "Securities", href: "?section=filings", here: true },
  { label: "Portfolio", href: "/", here: false },
  { label: "Convictions", href: "/convictions", here: false },
  { label: "News", href: "/news", here: false },
  { label: "Emerging tech", href: "/emerging", here: false },
];

const TABS = [
  { label: "Valuation", slug: "valuation", state: "sample" },
  { label: "Comps", slug: "comps", state: "sample" },
  { label: "Targets", slug: "targets", state: "sample" },
  { label: "Filings", slug: "filings", state: "live" },
  { label: "Debates", slug: "debates", state: "sample" },
];

const FILINGS = [
  {
    form: "10-Q",
    filed: "2026-10-26",
    what: "Quarterly report for the period ended September 28, 2026",
    cost: "~$0.10",
    newest: true,
  },
  {
    form: "8-K",
    filed: "2026-10-26",
    what: "Results of Operations and Financial Condition (Item 2.02)",
    cost: "~$0.05",
    newest: false,
  },
  {
    form: "10-K",
    filed: "2026-02-21",
    what: "Annual report for the fiscal year ended January 26, 2026",
    cost: "~$0.32",
    newest: false,
  },
];

const SOURCES = [
  {
    n: 1,
    of: "Last · after hours",
    lead: "Live.",
    text: "Consolidated tape, 15 minutes delayed. Read at 3:58pm ET.",
  },
  {
    n: 2,
    of: "52-week interval · avg volume",
    lead: "Live.",
    text: "Computed here from daily bars, not quoted from a vendor field.",
  },
  {
    n: 3,
    of: "Market cap",
    lead: "Live.",
    text: "24.30bn shares from the 10-Q filed 2026-10-26, times the last price.",
  },
  {
    n: 4,
    of: "Held · 12.4% of book",
    lead: "Sample.",
    text: "No brokerage is connected. The book behind this figure is invented.",
  },
  {
    n: 5,
    of: "Chart · 6M",
    lead: "Live.",
    text: "Consolidated tape, 15 minutes delayed, adjusted for splits.",
  },
  {
    n: 6,
    of: "Identity · filings",
    lead: "Live.",
    text: "EDGAR submissions and company facts for CIK 1045810.",
  },
  {
    n: 7,
    of: "Valuation · Comps · Targets · Debates",
    lead: "Sample.",
    text: "Invented throughout. Not computed from any source.",
  },
  {
    n: 8,
    of: "Headline",
    lead: "Sample.",
    text: "No news source is connected. The story is invented.",
  },
];

export default function GridConcept() {
  return (
    <div
      className="grd-root"
      style={{ position: "fixed", inset: 0, overflow: "auto", zIndex: 50 }}
    >
      <style>{CSS}</style>

      <div className="grd-sheet">
        {/* The working proof: the grid itself, left showing. */}
        <div className="grd-field" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} />
          ))}
        </div>

        {/* ------------------------------------------------------ masthead -- */}
        <header className="grd-mast">
          <div className="grd-g">
            <div className="grd-s-brand">
              <p className="grd-wordmark">Conviction</p>
              <p className="grd-lab">Securities</p>
            </div>
            <div className="grd-s-search" role="search">
              <label className="grd-lab grd-lab-b" htmlFor="grd-q">
                Find a ticker
              </label>
              <input
                id="grd-q"
                className="grd-input"
                type="search"
                name="q"
                defaultValue="NVDA"
                autoComplete="off"
                spellCheck={false}
                aria-describedby="grd-q-help"
              />
              <p className="grd-prov" id="grd-q-help">
                Ticker, name, or CIK. The field keeps its selection.
              </p>
            </div>
          </div>

          <nav className="grd-nav" aria-label="Sections">
            {SECTIONS.map((s) => (
              <a
                key={s.label}
                className={s.here ? "grd-navi grd-navi-on" : "grd-navi"}
                href={s.href}
                aria-current={s.here ? "page" : undefined}
              >
                {s.label}
              </a>
            ))}
          </nav>
        </header>

        <main>
          {/* ------------------------------------- identity + price band -- */}
          <section className="grd-band grd-band-first">
            <div className="grd-hl">
              <p className="grd-lab grd-hl-a grd-r1 grd-o-1">Identity · live</p>
              <h1 className="grd-ticker grd-hl-a grd-r2 grd-o-2">NVDA</h1>
              <p className="grd-ident grd-hl-a grd-r3 grd-o-3">
                NVIDIA Corporation · Semiconductors &amp; Related Devices ·
                Nasdaq · CIK 1045810 · fiscal year end 01/26
                <sup className="grd-cite" aria-hidden="true">
                  6
                </sup>
              </p>

              <p className="grd-lab grd-hl-b grd-r1 grd-o-4">Last · live</p>
              <p className="grd-price grd-hl-b grd-r2 grd-o-5">
                $184.92
                <sup className="grd-cite" aria-hidden="true">
                  1
                </sup>
              </p>
              <div className="grd-hl-b grd-r3 grd-o-6">
                <p className="grd-prov-1">
                  +1.34% · 3:58pm ET · consolidated tape, 15 min delayed
                </p>
                <p className="grd-prov">after hours $186.10 +0.64%</p>
              </div>
            </div>
          </section>

          {/* ---------------------------------------- the conviction slot -- */}
          <section className="grd-band">
            <h2 className="grd-h2">Conviction</h2>
            <div className="grd-g">
              <div className="grd-s-a">
                <p className="grd-empty">No conviction attached.</p>
                <p className="grd-prov grd-measure-s">
                  This ticker sits in the book without a written reason. The slot
                  below is the printed form it fills in — blank, and nothing in
                  it is guessed.
                </p>
                <p className="grd-act">
                  <button type="button" className="grd-btn grd-btn-2">
                    Attach a thesis
                  </button>
                </p>
              </div>

              <dl className="grd-s-b grd-form">
                <div className="grd-form-row">
                  <dt className="grd-lab">Conviction</dt>
                  <dd>
                    <span className="grd-dot-blank" aria-hidden="true" />
                    <span className="grd-prov">
                      a dot and a name, once a thesis is attached
                    </span>
                  </dd>
                </div>
                <div className="grd-form-row">
                  <dt className="grd-lab">Exposure · % of book</dt>
                  <dd>
                    <span className="grd-prov">
                      this position as a share of the whole book
                    </span>
                  </dd>
                </div>
                <div className="grd-form-row">
                  <dt className="grd-lab">What would change my mind</dt>
                  <dd>
                    <span className="grd-prov">
                      one sentence, written by you, stored with the level it was
                      at on the day you wrote it
                    </span>
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* ------------------------------------------------------ chart -- */}
          <section className="grd-band">
            <h2 className="grd-h2">Shape of the move</h2>

            <div className="grd-ranges" role="group" aria-label="Chart range">
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={r === "6M" ? "grd-rng grd-rng-on" : "grd-rng"}
                  aria-pressed={r === "6M"}
                >
                  {r}
                </button>
              ))}
            </div>

            <figure className="grd-chart">
              <div className="grd-chart-wrap">
                <svg
                  className="grd-chart-svg"
                  viewBox="0 0 1200 240"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="NVDA over the six months to 18 November 2026: a rising line interrupted by two pullbacks, ending at the last price of $184.92."
                >
                  <line
                    x1="0"
                    y1="239"
                    x2="1200"
                    y2="239"
                    stroke="#8c8b86"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                  <polyline
                    points={SIX_MONTHS}
                    fill="none"
                    stroke="#0a0a0a"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <span className="grd-chart-end" aria-hidden="true" />
              </div>
              <div className="grd-chart-axis">
                <span className="grd-lab">18 May 2026</span>
                <span className="grd-lab">18 Nov 2026</span>
              </div>
              <figcaption className="grd-prov">
                Consolidated tape, 15 minutes delayed · adjusted for splits
                <sup className="grd-cite" aria-hidden="true">
                  5
                </sup>
              </figcaption>
            </figure>
          </section>

          {/* ------------------- the measured interval (52-week range) ----- */}
          <section className="grd-band">
            <h2 className="grd-h2">Where it sits in its year</h2>

            <div className="grd-dim">
              <svg
                className="grd-dim-svg"
                viewBox="0 0 1200 96"
                preserveAspectRatio="none"
                aria-hidden="true"
                focusable="false"
              >
                <line
                  x1="0"
                  y1="48"
                  x2="1200"
                  y2="48"
                  stroke="#0a0a0a"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((p) => (
                  <line
                    key={p}
                    x1={p * 120}
                    y1="40"
                    x2={p * 120}
                    y2="56"
                    stroke="#8c8b86"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                <line
                  x1="1"
                  y1="24"
                  x2="1"
                  y2="72"
                  stroke="#0a0a0a"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1="1199"
                  y1="24"
                  x2="1199"
                  y2="72"
                  stroke="#0a0a0a"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1="936"
                  y1="6"
                  x2="936"
                  y2="90"
                  stroke="#0a0a0a"
                  strokeWidth="3"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              <p className="grd-dim-now">
                <span className="grd-dim-fig">$184.92</span>
                <span className="grd-lab grd-lab-b">Last · 78% of range</span>
              </p>
              <p className="grd-dim-lo">
                <span className="grd-dim-fig">$86.62</span>
                <span className="grd-lab">Low · 52 weeks</span>
              </p>
              <p className="grd-dim-hi">
                <span className="grd-dim-fig">$212.19</span>
                <span className="grd-lab">High · 52 weeks</span>
              </p>
            </div>

            <div className="grd-g grd-dim-foot">
              <p className="grd-s-half1">
                <span className="grd-lab">Avg volume · live</span>
                <span className="grd-fig-s">214.3M</span>
              </p>
              <p className="grd-s-half2 grd-prov">
                Low, high, the 78% and the average volume are all computed here
                from daily bars.
                <sup className="grd-cite" aria-hidden="true">
                  2
                </sup>
              </p>
            </div>
          </section>

          {/* -------------------------------------------- scale and stake -- */}
          <section className="grd-band">
            <h2 className="grd-h2">Scale, and my stake</h2>
            <div className="grd-g">
              <div className="grd-s-half1">
                <h3 className="grd-h3">How big is this business</h3>
                <p className="grd-mark">Live</p>
                <p className="grd-fig">
                  $4.49T
                  <sup className="grd-cite" aria-hidden="true">
                    3
                  </sup>
                </p>
                <p className="grd-prov">24.30bn shares · 10-Q · 2026-10-26</p>
              </div>

              <div className="grd-s-half2 grd-stake">
                <h3 className="grd-h3">What is my stake</h3>
                <p className="grd-mark grd-mark-knock">Sample</p>
                <p className="grd-fig grd-fig-sample">
                  12.4% of book
                  <sup className="grd-cite" aria-hidden="true">
                    4
                  </sup>
                </p>
                <p className="grd-fig-sub">$48,210 · +186.3%</p>
                <p className="grd-prov grd-measure-s">
                  Sample. No brokerage is connected. This is the only figure on
                  the page that asserts something about your own money, and it is
                  invented — set in outline, and labelled, so it can never be
                  mistaken for the live ones above.
                </p>
              </div>
            </div>
          </section>

          {/* ------------------------------------- how this company earns -- */}
          <section className="grd-band">
            <div className="grd-g">
              <div className="grd-s-prose">
                <h2 className="grd-h2-big">How this company earns</h2>
                <div className="grd-prose">
                  <p>
                    NVIDIA sells the accelerators that train and run large
                    models, and increasingly the whole rack around them:
                    networking, interconnect, and the software layer that makes a
                    cluster behave like one machine. Data-center revenue is the
                    business now; gaming, visualization and automotive are
                    rounding errors beside it. The pricing power is CUDA —
                    fifteen years of libraries and tooling that a competitor
                    cannot ship at any price.
                  </p>
                </div>
              </div>

              <aside className="grd-s-note grd-note">
                <p className="grd-lab grd-lab-b">One headline</p>
                <p className="grd-news">
                  Microsoft lifts capex guidance again and names accelerator
                  supply as the constraint
                </p>
                <p className="grd-prov">
                  bears on{" "}
                  <span className="grd-dot" aria-hidden="true" />
                  Compute buildout · 2h ago
                  <sup className="grd-cite" aria-hidden="true">
                    8
                  </sup>
                </p>
                <p className="grd-act">
                  <button type="button" className="grd-btn grd-btn-3" disabled>
                    Open in News
                  </button>
                </p>
                <p className="grd-prov">
                  Sample headline, and News is not built: it needs a source, and
                  the convictions real first.
                </p>
              </aside>
            </div>
          </section>

          {/* ------------------------------------------ research + filings -- */}
          <section className="grd-band" id="grd-research">
            <h2 className="grd-h2">Research</h2>

            <nav className="grd-tabs" aria-label="Research">
              {TABS.map((t) => (
                <a
                  key={t.slug}
                  className={
                    t.state === "live" ? "grd-tab grd-tab-on" : "grd-tab"
                  }
                  href={`?section=${t.slug}`}
                  aria-current={t.state === "live" ? "page" : undefined}
                >
                  <span className="grd-tab-l">{t.label}</span>
                  <span className="grd-tab-s">{t.state}</span>
                </a>
              ))}
            </nav>

            <p className="grd-prov grd-tabs-note">
              Filings is the only live tab. Valuation, Comps, Targets and Debates
              are sample content from top to bottom — every figure in them is
              invented.
              <sup className="grd-cite" aria-hidden="true">
                7
              </sup>
            </p>

            <table className="grd-table" role="table">
              <caption className="grd-caption">
                Filings for CIK 1045810, newest first, live from EDGAR.
                <sup className="grd-cite" aria-hidden="true">
                  6
                </sup>{" "}
                Cost is what one takeaways pull is estimated to spend.
              </caption>
              <colgroup>
                <col style={{ width: "7%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "39%" }} />
                <col style={{ width: "9%" }} />
                <col style={{ width: "34%" }} />
              </colgroup>
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader" scope="col">
                    Form
                  </th>
                  <th role="columnheader" scope="col">
                    Filed
                  </th>
                  <th role="columnheader" scope="col">
                    What it is
                  </th>
                  <th role="columnheader" scope="col">
                    Est. cost
                  </th>
                  <th role="columnheader" scope="col">
                    Read it
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {FILINGS.map((f) => (
                  <tr key={f.form + f.filed} role="row">
                    <th role="rowheader" scope="row" className="grd-td-form">
                      {f.form}
                    </th>
                    <td role="cell" data-l="Filed" className="grd-td-date">
                      {f.filed}
                    </td>
                    <td role="cell" data-l="What it is" className="grd-td-what">
                      {f.what}
                    </td>
                    <td role="cell" data-l="Est. cost" className="grd-td-cost">
                      {f.cost}
                    </td>
                    <td role="cell" data-l="Read it" className="grd-td-act">
                      <button
                        type="button"
                        className={
                          f.newest
                            ? "grd-btn grd-btn-1"
                            : "grd-btn grd-btn-2"
                        }
                      >
                        Biggest takeaways
                      </button>
                      <button type="button" className="grd-btn grd-btn-3">
                        Open on EDGAR
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* ---------------------------------------------------- sources -- */}
          <section className="grd-band" id="grd-sources">
            <h2 className="grd-h2">Sources</h2>
            <div className="grd-g">
              <ol className="grd-s-half1 grd-src" start={1}>
                {SOURCES.slice(0, 4).map((s) => (
                  <li key={s.n} id={`grd-src-${s.n}`}>
                    <span className="grd-src-n">{s.n}</span>
                    <span className="grd-src-of">{s.of}</span>
                    <span className="grd-src-t">
                      <b>{s.lead}</b> {s.text}
                    </span>
                  </li>
                ))}
              </ol>
              <ol className="grd-s-half2 grd-src" start={5}>
                {SOURCES.slice(4).map((s) => (
                  <li key={s.n} id={`grd-src-${s.n}`}>
                    <span className="grd-src-n">{s.n}</span>
                    <span className="grd-src-of">{s.of}</span>
                    <span className="grd-src-t">
                      <b>{s.lead}</b> {s.text}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </main>

        <footer className="grd-colo">
          <p className="grd-colo-1">
            Conviction reads. It never trades. Nothing on this page can be
            executed.
          </p>
          <p className="grd-lab">
            Design lab · concept 05 · Grid · 12 columns, 24px gutters, 8px
            baseline · Helvetica lineage, tabular figures
          </p>
        </footer>
      </div>
    </div>
  );
}

const CSS = `
/* ============================================================ foundation = */
.grd-root{
  --grd-paper:#f5f4f1;
  --grd-ink:#0a0a0a;
  --grd-ink2:#5a5a57;
  --grd-rule:#8c8b86;
  --grd-grid:#dedcd6;
  --grd-accent:#cf2d00;
  --grd-accent-h:#a82400;
  --grd-accent-a:#8e1f00;
  --grd-gap:24px;
  --grd-pad:48px;
  background:var(--grd-paper);
  color:var(--grd-ink);
  font-family:"Helvetica Neue",Helvetica,Arial,"Liberation Sans",system-ui,sans-serif;
  font-size:17px;
  line-height:1.6;
  letter-spacing:0;
  font-variant-numeric:tabular-nums;
  -webkit-font-smoothing:antialiased;
  text-rendering:optimizeLegibility;
}
@media (max-width:1099px){ .grd-root{ --grd-gap:16px; --grd-pad:32px; } }
@media (max-width:699px){  .grd-root{ --grd-gap:8px;  --grd-pad:20px; font-size:16px; } }

.grd-root h1,.grd-root h2,.grd-root h3,.grd-root p,.grd-root dl,.grd-root dt,
.grd-root dd,.grd-root ol,.grd-root li,.grd-root figure,.grd-root figcaption{
  margin:0; padding:0;
}
.grd-root ol{ list-style:none; }
.grd-root *,.grd-root *::before,.grd-root *::after{ box-sizing:border-box; }
.grd-root a{ color:var(--grd-ink); text-decoration:none; }
.grd-root a:hover{ color:var(--grd-ink); text-decoration:none; }
.grd-root :focus-visible{
  outline:3px solid var(--grd-ink);
  outline-offset:2px;
  border-radius:0;
}

.grd-sheet{
  position:relative;
  max-width:1440px;
  margin:0 auto;
  padding:0 var(--grd-pad) 96px;
}
.grd-sheet > *:not(.grd-field){ position:relative; z-index:1; }

/* the working proof: hairline column rules, visible only where they help */
.grd-field{
  position:absolute;
  top:0; bottom:0;
  left:var(--grd-pad); right:var(--grd-pad);
  display:grid;
  grid-template-columns:repeat(12,minmax(0,1fr));
  column-gap:var(--grd-gap);
  pointer-events:none;
  z-index:0;
}
.grd-field i{ border-left:1px solid var(--grd-grid); }
.grd-field i:last-child{ border-right:1px solid var(--grd-grid); }
@media (max-width:899px){ .grd-field{ display:none; } }

.grd-g{
  display:grid;
  grid-template-columns:repeat(12,minmax(0,1fr));
  column-gap:var(--grd-gap);
}

/* ================================================================ spans = */
.grd-s-brand { grid-column:1 / span 2; }
.grd-s-search{ grid-column:4 / span 5; }
.grd-s-a     { grid-column:1 / span 5; }
.grd-s-b     { grid-column:7 / span 6; }
.grd-s-half1 { grid-column:1 / span 5; }
.grd-s-half2 { grid-column:7 / span 5; }
.grd-s-prose { grid-column:1 / span 5; }
.grd-s-note  { grid-column:8 / span 4; }

@media (max-width:1099px){
  .grd-s-brand { grid-column:1 / span 4; }
  .grd-s-search{ grid-column:6 / span 7; }
  .grd-s-a     { grid-column:1 / span 6; }
  .grd-s-b     { grid-column:7 / span 6; }
  .grd-s-half1 { grid-column:1 / span 6; }
  .grd-s-half2 { grid-column:7 / span 6; }
  .grd-s-prose { grid-column:1 / -1; }
  .grd-s-note  { grid-column:1 / -1; margin-top:40px; }
}
@media (max-width:699px){
  .grd-s-brand,.grd-s-search,.grd-s-a,.grd-s-b,
  .grd-s-half1,.grd-s-half2,.grd-s-prose,.grd-s-note{ grid-column:1 / -1; }
  .grd-s-search{ margin-top:24px; }
  .grd-s-b,.grd-s-half2{ margin-top:40px; }
}

/* ============================================================ type roles = */
.grd-lab{
  font-size:11px; font-weight:500; line-height:1.45;
  letter-spacing:.17em; text-transform:uppercase;
  color:var(--grd-ink2);
}
.grd-lab-b{ color:var(--grd-ink); font-weight:700; }

.grd-h2{
  font-size:13px; font-weight:700; line-height:1.3;
  letter-spacing:.2em; text-transform:uppercase;
  color:var(--grd-ink);
}
.grd-h3{
  font-size:11px; font-weight:700; line-height:1.4;
  letter-spacing:.17em; text-transform:uppercase;
  color:var(--grd-ink);
  margin-bottom:12px;
}
/* the one exception to micro-headings. The UX brief asks for this section to
   be the second thing the eye lands on; weight, not position, is how. */
.grd-h2-big{
  font-size:clamp(28px,3.1vw,44px);
  font-weight:700;
  line-height:1.04;
  letter-spacing:-.025em;
  text-transform:none;
  margin-bottom:24px;
}

.grd-prov{
  font-size:12px; line-height:1.5; color:var(--grd-ink2);
  letter-spacing:.005em;
}
.grd-prov-1{
  font-size:13px; line-height:1.5; color:var(--grd-ink);
  letter-spacing:.005em;
}
.grd-cite{
  font-size:11px; font-weight:500; line-height:0;
  vertical-align:super; margin-left:2px;
  letter-spacing:0; color:var(--grd-ink2);
}

/* ============================================================== masthead = */
.grd-mast{ padding:32px 0 0; }
.grd-wordmark{
  font-size:13px; font-weight:700; letter-spacing:.24em;
  text-transform:uppercase; line-height:1.2;
}
.grd-s-brand .grd-lab{ margin-top:6px; }

.grd-root .grd-input{
  width:100%;
  height:48px;
  margin-top:6px;
  padding:0 0 4px;
  font-family:inherit;
  font-size:22px;
  font-weight:500;
  letter-spacing:.02em;
  color:var(--grd-ink);
  background:transparent;
  border:0;
  border-bottom:2px solid var(--grd-ink);
  border-radius:0;
  -webkit-appearance:none;
  appearance:none;
}
.grd-root .grd-input::-webkit-search-cancel-button{ display:none; }
.grd-root .grd-input:hover{ background:rgba(10,10,10,.03); }
.grd-s-search .grd-prov{ margin-top:8px; }

.grd-nav{
  display:flex;
  flex-wrap:wrap;
  gap:0 32px;
  margin-top:32px;
  border-top:1px solid var(--grd-rule);
  border-bottom:2px solid var(--grd-ink);
}
.grd-navi{
  display:flex; align-items:center; gap:10px;
  min-height:48px;
  padding:0;
  font-size:13px; font-weight:500;
  letter-spacing:.17em; text-transform:uppercase;
  color:var(--grd-ink2);
  box-shadow:inset 0 0 0 0 var(--grd-ink);
  transition:color 120ms linear, box-shadow 120ms linear;
}
.grd-navi:hover{ color:var(--grd-ink); box-shadow:inset 0 -2px 0 0 var(--grd-rule); }
.grd-navi-on{ color:var(--grd-ink); font-weight:700; box-shadow:inset 0 -6px 0 0 var(--grd-ink); }

/* ================================================================= bands = */
.grd-band{
  border-top:2px solid var(--grd-ink);
  padding-top:16px;
  margin-top:88px;
}
.grd-band-first{ margin-top:48px; }
.grd-band > .grd-h2{ margin-bottom:40px; }
@media (max-width:699px){
  .grd-band{ margin-top:56px; }
  .grd-band > .grd-h2{ margin-bottom:28px; }
}

/* -------------------------------------------- identity + price headline -- */
.grd-hl{
  display:grid;
  grid-template-columns:repeat(12,minmax(0,1fr));
  column-gap:var(--grd-gap);
  align-items:baseline;
  row-gap:14px;
}
.grd-hl-a{ grid-column:1 / span 6; }
.grd-hl-b{ grid-column:8 / span 5; }
.grd-r1{ grid-row:1; }
.grd-r2{ grid-row:2; }
.grd-r3{ grid-row:3; }

.grd-ticker{
  font-size:clamp(96px,12.4vw,182px);
  font-weight:700;
  line-height:.82;
  letter-spacing:-.055em;
}
.grd-price{
  font-size:clamp(46px,5.3vw,78px);
  font-weight:400;
  line-height:.95;
  letter-spacing:-.035em;
}
/* one line at 1440, wrapping only when the column can no longer hold it */
.grd-ident{
  font-size:12px; line-height:1.55; color:var(--grd-ink2);
  letter-spacing:.004em;
}
.grd-hl-b .grd-prov{ margin-top:6px; }

@media (max-width:1099px){
  .grd-hl > *{ grid-column:1 / -1; }
  .grd-o-1{ grid-row:1; }
  .grd-o-2{ grid-row:2; }
  .grd-o-3{ grid-row:3; }
  .grd-o-4{ grid-row:4; margin-top:32px; }
  .grd-o-5{ grid-row:5; }
  .grd-o-6{ grid-row:6; }
}

/* ------------------------------------------------- the conviction slot --- */
.grd-empty{
  font-size:clamp(24px,2.6vw,34px);
  font-weight:400;
  line-height:1.1;
  letter-spacing:-.02em;
}
.grd-measure-s{ max-width:52ch; }
.grd-s-a .grd-prov{ margin-top:16px; }
.grd-act{ margin-top:24px; display:flex; flex-wrap:wrap; gap:12px; }

.grd-form{ border-top:1px solid var(--grd-rule); }
.grd-form-row{
  display:grid;
  grid-template-columns:1fr;
  gap:6px;
  padding:16px 0;
  border-bottom:1px solid var(--grd-rule);
}
@media (min-width:900px){
  .grd-form-row{ grid-template-columns:minmax(0,13em) minmax(0,1fr); gap:var(--grd-gap); }
}
.grd-form-row dd{ display:flex; align-items:baseline; gap:10px; }
.grd-dot-blank{
  flex:0 0 auto;
  width:11px; height:11px;
  border:1px solid var(--grd-rule);
  transform:translateY(-1px);
}

/* ------------------------------------------------------------- ranges --- */
.grd-ranges{ display:flex; flex-wrap:wrap; gap:8px; margin-bottom:32px; }
.grd-rng{
  min-height:44px;
  min-width:56px;
  padding:0 14px;
  font-family:inherit;
  font-size:11px; font-weight:700;
  letter-spacing:.17em; text-transform:uppercase;
  color:var(--grd-ink);
  background:transparent;
  border:0;
  border-radius:0;
  box-shadow:inset 0 0 0 1px var(--grd-rule);
  cursor:pointer;
  -webkit-appearance:none;
  appearance:none;
  transition:background-color 120ms linear, color 120ms linear, box-shadow 120ms linear;
}
.grd-rng:hover{ box-shadow:inset 0 0 0 1px var(--grd-ink); }
.grd-rng:active{ transform:translateY(1px); }
.grd-rng-on{
  color:var(--grd-paper);
  background:var(--grd-ink);
  box-shadow:inset 0 0 0 1px var(--grd-ink);
}
.grd-rng-on:hover{ background:#2b2b28; box-shadow:inset 0 0 0 1px #2b2b28; }

/* -------------------------------------------------------------- chart --- */
.grd-chart-wrap{ position:relative; }
.grd-chart-svg{ display:block; width:100%; height:260px; overflow:visible; }
.grd-chart-end{
  position:absolute;
  right:-4px;
  top:14%;
  width:9px; height:9px;
  margin-top:-4.5px;
  background:var(--grd-ink);
}
.grd-chart-axis{
  display:flex; justify-content:space-between;
  margin-top:10px;
  padding-top:10px;
  border-top:1px solid var(--grd-rule);
}
.grd-chart-axis .grd-lab:last-child{ text-align:right; }
.grd-chart figcaption{ margin-top:12px; }
@media (max-width:699px){ .grd-chart-svg{ height:170px; } }

/* -------------------------------- the 52-week range as a dimension line -- */
.grd-dim{ position:relative; height:208px; }
.grd-dim-svg{
  position:absolute; left:0; right:0; top:56px;
  width:100%; height:96px;
  overflow:visible;
}
.grd-dim-fig{
  display:block;
  font-size:clamp(22px,2.1vw,30px);
  font-weight:400;
  line-height:1.05;
  letter-spacing:-.025em;
  margin-bottom:5px;
}
.grd-dim .grd-lab{ display:block; }
.grd-dim-now{ position:absolute; top:0; left:78%; margin-left:14px; }
.grd-dim-lo { position:absolute; top:154px; left:0; }
.grd-dim-hi { position:absolute; top:154px; right:0; text-align:right; }
/* narrow: the callout cannot live to the right of the witness mark any more,
   so it becomes a right-aligned band that ends exactly at the mark. */
@media (max-width:899px){
  .grd-dim{ height:230px; }
  .grd-dim-now{
    left:0; width:78%;
    margin-left:0;
    padding-right:12px;
    text-align:right;
  }
  .grd-dim-lo,.grd-dim-hi{ top:158px; }
}
.grd-dim-foot{ margin-top:16px; padding-top:16px; border-top:1px solid var(--grd-rule); }
.grd-dim-foot .grd-lab{ display:block; }
.grd-fig-s{
  display:block;
  margin-top:4px;
  font-size:clamp(22px,2.1vw,30px);
  font-weight:400;
  letter-spacing:-.025em;
  line-height:1.1;
}
@media (max-width:699px){ .grd-dim-foot .grd-s-half2{ margin-top:20px; } }

/* --------------------------------------------------- scale and stake ----- */
.grd-mark{
  display:inline-block;
  font-size:11px; font-weight:700; letter-spacing:.2em;
  text-transform:uppercase; line-height:1;
  padding:5px 0;
  color:var(--grd-ink2);
}
.grd-mark-knock{
  display:inline-block;
  padding:5px 9px;
  color:var(--grd-paper);
  background:var(--grd-ink);
}
.grd-fig{
  margin-top:10px;
  font-size:clamp(30px,3.2vw,44px);
  font-weight:400;
  line-height:1.05;
  letter-spacing:-.03em;
}
.grd-fig-sub{ margin-top:8px; font-size:17px; letter-spacing:-.01em; }
.grd-stake .grd-prov{ margin-top:14px; }
.grd-s-half1 > .grd-prov{ margin-top:12px; }

/* sample figures are hollow. Typographic, never chromatic — and always
   paired with the word, so the meaning never rides on the treatment. */
@supports ((-webkit-text-stroke:1px #000) or (text-stroke:1px #000)){
  .grd-fig-sample{
    color:transparent;
    -webkit-text-stroke:1.3px var(--grd-ink);
    text-stroke:1.3px var(--grd-ink);
  }
  .grd-fig-sample .grd-cite{
    color:var(--grd-ink2);
    -webkit-text-stroke:0;
    text-stroke:0;
  }
}

/* ----------------------------------------------------- prose + marginal -- */
.grd-prose p{
  max-width:33em;
  font-size:17px;
  line-height:1.62;
  letter-spacing:.002em;
}
@media (max-width:699px){ .grd-prose p{ font-size:16px; line-height:1.6; } }

.grd-note{ border-left:1px solid var(--grd-rule); padding-left:20px; }
@media (max-width:1099px){
  .grd-note{ border-left:0; border-top:1px solid var(--grd-rule); padding:20px 0 0; }
}
.grd-news{
  margin-top:10px;
  font-size:17px;
  line-height:1.35;
  letter-spacing:-.012em;
  max-width:30ch;
}
.grd-note .grd-prov{ margin-top:10px; }
.grd-dot{
  display:inline-block;
  width:8px; height:8px;
  background:var(--grd-ink);
  margin-right:5px;
}

/* ------------------------------------------------------- research tabs -- */
.grd-tabs{
  display:flex; flex-wrap:wrap; gap:0 36px;
  border-bottom:1px solid var(--grd-rule);
}
.grd-tab{
  display:flex; flex-direction:column; justify-content:center; gap:3px;
  min-height:60px; padding:8px 0;
  transition:box-shadow 120ms linear, color 120ms linear;
}
.grd-tab-l{
  font-size:13px; font-weight:500;
  letter-spacing:.17em; text-transform:uppercase;
  color:var(--grd-ink2);
}
.grd-tab-s{
  font-size:11px; letter-spacing:.17em; text-transform:uppercase;
  color:var(--grd-ink2);
}
.grd-tab:hover{ box-shadow:inset 0 -2px 0 0 var(--grd-rule); }
.grd-tab:hover .grd-tab-l{ color:var(--grd-ink); }
.grd-tab-on{ box-shadow:inset 0 -6px 0 0 var(--grd-ink); }
.grd-tab-on .grd-tab-l{ color:var(--grd-ink); font-weight:700; }
.grd-tab-on .grd-tab-s{ color:var(--grd-ink); font-weight:700; }
.grd-tabs-note{ margin-top:16px; max-width:62ch; }

/* ------------------------------------------------------------ filings --- */
.grd-root .grd-table{
  width:100%;
  min-width:0;
  margin-top:40px;
  border-collapse:collapse;
  table-layout:fixed;
}
.grd-root .grd-caption{
  caption-side:top;
  text-align:left;
  font-size:12px;
  line-height:1.5;
  color:var(--grd-ink2);
  padding:0 0 16px;
  max-width:62ch;
}
.grd-root .grd-table th,
.grd-root .grd-table td{
  text-align:left;
  white-space:normal;
  vertical-align:top;
  padding:18px var(--grd-gap) 18px 0;
  border:0;
  border-top:1px solid var(--grd-rule);
  font-weight:400;
  font-size:15px;
  letter-spacing:0;
}
.grd-root .grd-table thead th{
  font-size:11px; font-weight:500;
  letter-spacing:.17em; text-transform:uppercase;
  color:var(--grd-ink2);
  padding:0 var(--grd-gap) 10px 0;
  border:0;
  border-bottom:2px solid var(--grd-ink);
}
.grd-root .grd-table td:last-child,
.grd-root .grd-table th:last-child{ padding-right:0; }
.grd-root .grd-table .grd-td-form{ font-size:17px; font-weight:700; letter-spacing:.01em; }
.grd-root .grd-table .grd-td-date{ color:var(--grd-ink2); font-size:14px; }
.grd-root .grd-table .grd-td-what{ max-width:46ch; line-height:1.45; }
.grd-root .grd-table .grd-td-cost{ font-size:15px; }
.grd-td-act .grd-btn{ margin:0 8px 8px 0; }

@media (max-width:899px){
  .grd-root .grd-table{ margin-top:28px; }
  .grd-root .grd-table colgroup{ display:none; }
  .grd-root .grd-caption{ display:block; }
  .grd-root .grd-table thead{
    position:absolute; width:1px; height:1px;
    overflow:hidden; clip-path:inset(50%); white-space:nowrap;
  }
  .grd-root .grd-table,
  .grd-root .grd-table tbody,
  .grd-root .grd-table tr,
  .grd-root .grd-table th,
  .grd-root .grd-table td{ display:block; width:auto; }
  .grd-root .grd-table tr{
    border-top:1px solid var(--grd-rule);
    padding:20px 0 12px;
  }
  .grd-root .grd-table tr:first-child{ border-top:2px solid var(--grd-ink); }
  .grd-root .grd-table th,
  .grd-root .grd-table td{ border:0; padding:0 0 12px; }
  .grd-root .grd-table td::before{
    content:attr(data-l);
    display:block;
    font-size:11px; font-weight:500;
    letter-spacing:.17em; text-transform:uppercase;
    color:var(--grd-ink2);
    margin-bottom:3px;
  }
  .grd-root .grd-table .grd-td-what{ max-width:none; }
  .grd-root .grd-table .grd-td-form{ padding-bottom:6px; }
}

/* ============================================================== buttons = */
.grd-btn{
  display:inline-flex; align-items:center; justify-content:flex-start;
  min-height:44px;
  padding:0 18px;
  font-family:inherit;
  font-size:11px; font-weight:700;
  letter-spacing:.17em; text-transform:uppercase;
  border:0; border-radius:0;
  background:transparent;
  color:var(--grd-ink);
  cursor:pointer;
  -webkit-appearance:none;
  appearance:none;
  transition:background-color 120ms linear, color 120ms linear,
             box-shadow 120ms linear, transform 120ms linear;
}
/* tier 1 — the one action that makes something that did not exist. The only
   coloured object on this page. */
.grd-btn-1{ background:var(--grd-accent); color:#fff; }
.grd-btn-1:hover{ background:var(--grd-accent-h); }
.grd-btn-1:active{ background:var(--grd-accent-a); transform:translateY(1px); }
/* tier 2 — outlined */
.grd-btn-2{ box-shadow:inset 0 0 0 1px var(--grd-ink); }
.grd-btn-2:hover{ background:var(--grd-ink); color:var(--grd-paper); }
.grd-btn-2:active{ background:#2b2b28; color:var(--grd-paper); transform:translateY(1px); }
/* tier 3 — ruled text, the rule hugging the baseline rather than the box */
.grd-btn-3{
  padding:0;
  text-decoration:underline;
  text-decoration-thickness:1px;
  text-underline-offset:6px;
}
.grd-btn-3:hover{ text-decoration-thickness:3px; }
.grd-btn-3:active{ transform:translateY(1px); }

.grd-btn:disabled,
.grd-btn:disabled:hover{
  color:var(--grd-ink2);
  background:transparent;
  box-shadow:none;
  text-decoration-color:var(--grd-rule);
  text-decoration-thickness:1px;
  cursor:not-allowed;
  transform:none;
}

/* ============================================================== sources = */
.grd-src{ border-top:1px solid var(--grd-rule); }
.grd-src li{
  display:grid;
  grid-template-columns:28px minmax(0,1fr);
  column-gap:8px;
  padding:14px 0;
  border-bottom:1px solid var(--grd-rule);
}
.grd-src-n{
  grid-row:1 / span 2;
  font-size:13px; font-weight:700; line-height:1.4;
  letter-spacing:0;
}
.grd-src-of{
  font-size:11px; font-weight:700;
  letter-spacing:.17em; text-transform:uppercase;
  line-height:1.4;
}
.grd-src-t{
  font-size:12px; line-height:1.5;
  color:var(--grd-ink2);
  margin-top:3px;
  max-width:52ch;
}
.grd-src-t b{ color:var(--grd-ink); font-weight:700; }
@media (max-width:699px){ .grd-s-half2.grd-src{ margin-top:0; border-top:0; } }

/* ============================================================= colophon = */
.grd-colo{
  margin-top:88px;
  border-top:2px solid var(--grd-ink);
  padding-top:16px;
}
.grd-colo-1{
  font-size:15px; letter-spacing:-.005em;
  max-width:52ch;
  margin-bottom:10px;
}

@media (prefers-reduced-motion:reduce){
  .grd-root *{ transition:none !important; }
}
`;
