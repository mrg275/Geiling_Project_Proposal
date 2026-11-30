export const metadata = { title: "Specimen · Design lab" };

/* ──────────────────────────────────────────────────────────────────────────
   CONCEPT 4 — SPECIMEN
   The company as a catalogued specimen in a natural-history collection.
   Mood: scholarly, tactile, quiet. Layout: a large quiet plate beside a
   small dense letterpress label. Provenance is set as a museum label,
   because a museum label is the most refined provenance format ever made.

   One system, held throughout:
     colour   ground / plate / ink / ink-soft / label / rule · one oxide accent
     type     EB Garamond (display, heading, body, label, caption)
              + DM Mono for accession numbers only
     corners  0 everywhere. the only circle is a determination dot.
     depth    no shadow. a double platemark rule instead.
     motion   140ms ease-out, ink darkening only. nothing moves.
   ────────────────────────────────────────────────────────────────────────── */

const RANGES = ["1D", "5D", "1M", "6M", "YTD", "5Y", "Total"] as const;

const SECTIONS = [
  { label: "Securities", current: true },
  { label: "Convictions", current: false },
  { label: "News", current: false },
  { label: "Portfolio", current: false },
  { label: "Emerging tech", current: false },
] as const;

const EXAMINED = [
  { label: "Valuation", live: false },
  { label: "Comps", live: false },
  { label: "Targets", live: false },
  { label: "Filings", live: true },
  { label: "Debates", live: false },
] as const;

const CITED = [
  {
    form: "10-Q",
    title: "Quarterly report for the period ended September 28, 2026.",
    filed: "NVIDIA Corporation. Filed 26 October 2026. U.S. Securities and Exchange Commission, EDGAR.",
    acc: "CIK 1045810 · 10-Q · 2026-10-26",
    cost: "~$0.10",
  },
  {
    form: "8-K",
    title: "Results of Operations and Financial Condition (Item 2.02).",
    filed: "NVIDIA Corporation. Filed 26 October 2026. U.S. Securities and Exchange Commission, EDGAR.",
    acc: "CIK 1045810 · 8-K · 2026-10-26",
    cost: "~$0.05",
  },
  {
    form: "10-K",
    title: "Annual report for the fiscal year ended January 26, 2026.",
    filed: "NVIDIA Corporation. Filed 21 February 2026. U.S. Securities and Exchange Commission, EDGAR.",
    acc: "CIK 1045810 · 10-K · 2026-02-21",
    cost: "~$0.32",
  },
] as const;

/* 6M daily close, 18 May – 18 Nov 2026. Hand-plotted: price mapped to
   y = 300 − (p − 110) × 2.5905 inside a 900 × 340 plate. */
const CLOSE_6M =
  "M60 263 L80 269 L100 258 L120 266 L140 278 L160 272 L180 255 L200 240 " +
  "L220 247 L240 231 L260 217 L280 224 L300 208 L320 193 L340 201 L360 182 " +
  "L380 168 L400 177 L420 158 L440 144 L460 155 L480 173 L500 190 L520 181 " +
  "L540 197 L560 185 L580 169 L600 149 L620 132 L640 141 L660 122 L680 105 " +
  "L700 94 L720 111 L740 124 L760 115 L780 101 L800 113 L820 120 L840 110 " +
  "L860 106";

export default function SpecimenPage() {
  return (
    <div className="spc-root">
      <style>{css}</style>

      <div className="spc-sheet">
        {/* ── accession strip: the pre-printed header of the sheet ───────── */}
        <header className="spc-strip">
          <div className="spc-strip-id">
            <span className="spc-collection">Conviction</span>
            <span className="spc-strip-sub">Securities collection · reading copy</span>
          </div>

          <nav className="spc-drawers" aria-label="Collection sections">
            <ul>
              {SECTIONS.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.current ? "#spc-determination" : "?drawer=" + s.label.toLowerCase()}
                    aria-current={s.current ? "page" : undefined}
                    className={s.current ? "spc-drawer spc-drawer-on" : "spc-drawer"}
                  >
                    {s.current ? <span className="spc-sq" aria-hidden="true" /> : null}
                    {s.label}
                    {s.current ? <span className="spc-vh"> (open drawer)</span> : null}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <form className="spc-find" role="search">
            <label className="spc-find-lab" htmlFor="spc-q">
              Specimen
            </label>
            <input
              id="spc-q"
              name="q"
              className="spc-find-in"
              type="text"
              defaultValue="NVDA"
              autoComplete="off"
              spellCheck={false}
              aria-describedby="spc-find-hint"
              // Inline, because the class rule alone lost to the UA field
              // painting: the app declares color-scheme:dark at the document
              // root, and this sheet is cream, so an unstyled control renders
              // as a black rounded box with near-invisible text.
              style={{
                appearance: "none",
                WebkitAppearance: "none",
                background: "transparent",
                borderRadius: 0,
                width: 116,
              }}
            />
            <span id="spc-find-hint" className="spc-vh">
              Type a ticker to load another specimen sheet.
            </span>
          </form>
        </header>

        <main className="spc-grid">
          {/* ── determination: the loudest group on the sheet ────────────── */}
          <section className="spc-det" id="spc-determination" aria-labelledby="spc-h1">
            <p className="spc-over">Determination</p>
            <h1 className="spc-h1" id="spc-h1">
              NVDA
            </h1>
            <p className="spc-binom">NVIDIA Corporation</p>
            <p className="spc-taxon">Semiconductors &amp; Related Devices · Nasdaq</p>

            <hr className="spc-hair" />

            <p className="spc-over">Last, consolidated</p>
            <p className="spc-price">$184.92</p>
            <p className="spc-cite">+1.34% · 3:58pm ET · consolidated tape, 15 min delayed</p>
            <p className="spc-cite spc-cite-q">after hours $186.10 +0.64%</p>
          </section>

          {/* ── the determination label: the conviction slot, unfilled ───── */}
          <section className="spc-card spc-conv" aria-labelledby="spc-conv-h">
            <p className="spc-card-h spc-double" id="spc-conv-h">
              Determination label
            </p>

            <p className="spc-indet">No conviction attached.</p>
            <p className="spc-body spc-body-s">
              <em>Indet.</em> — nothing on this sheet yet states why this security is held,
              or what would retire the claim.
            </p>

            <p className="spc-actions">
              <button type="button" className="spc-btn-2">
                Attach a thesis
              </button>
            </p>

            <p className="spc-over spc-over-mt">Reserved, pre-printed and unfilled</p>

            <dl className="spc-blankform">
              <dt>Conviction</dt>
              <dd>
                <span className="spc-dot-open" aria-hidden="true" />
                <span className="spc-blank">
                  <span className="spc-vh">blank</span>
                </span>
              </dd>

              <dt>Exposure</dt>
              <dd>
                <span className="spc-blank spc-blank-s">
                  <span className="spc-vh">blank</span>
                </span>
                <span className="spc-unit">% of book</span>
              </dd>

              <dt>Would change my mind</dt>
              <dd className="spc-dd-stack">
                <span className="spc-blank">
                  <span className="spc-vh">blank</span>
                </span>
                <span className="spc-blank">
                  <span className="spc-vh">blank</span>
                </span>
              </dd>
            </dl>
            <p className="spc-fcite">
              An open dot takes a colour and a name once a determination is recorded.
            </p>
          </section>

          {/* ── the plate: the specimen illustration ─────────────────────── */}
          <figure className="spc-plate-wrap">
            <div className="spc-ranges" role="group" aria-label="Chart range">
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  className={r === "6M" ? "spc-range spc-range-on" : "spc-range"}
                  aria-pressed={r === "6M"}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="spc-platemark">
              <div className="spc-plate">
                <svg
                  className="spc-svg"
                  viewBox="0 0 900 340"
                  role="img"
                  aria-label="Daily close for NVDA over six months: 124.40 in mid-May, a low of 118.60 in late May, a long rise to 189.40 in early November, and 184.92 at the last close."
                >
                  <g stroke="var(--rule)" strokeWidth="1" fill="none">
                    <line x1="40" y1="67" x2="880" y2="67" />
                    <line x1="40" y1="170.5" x2="880" y2="170.5" />
                    <line x1="40" y1="274" x2="880" y2="274" />
                  </g>
                  <g stroke="var(--ink-soft)" strokeWidth="1" fill="none">
                    <line x1="40" y1="320" x2="880" y2="320" />
                    <line x1="60" y1="320" x2="60" y2="327" />
                    <line x1="193" y1="320" x2="193" y2="327" />
                    <line x1="326" y1="320" x2="326" y2="327" />
                    <line x1="460" y1="320" x2="460" y2="327" />
                    <line x1="593" y1="320" x2="593" y2="327" />
                    <line x1="726" y1="320" x2="726" y2="327" />
                    <line x1="860" y1="320" x2="860" y2="327" />
                  </g>
                  <path
                    className="spc-curve"
                    d={CLOSE_6M}
                    fill="none"
                    stroke="var(--ink)"
                    strokeWidth="1.6"
                    strokeLinejoin="miter"
                    strokeLinecap="butt"
                  />
                  <g fill="var(--plate)" stroke="var(--ink)" strokeWidth="1.4">
                    <circle cx="140" cy="278" r="4.5" />
                    <circle cx="860" cy="106" r="4.5" />
                  </g>
                </svg>
              </div>
            </div>

            <figcaption className="spc-legend">
              <span className="spc-fignum">Fig. 1</span>
              <span>
                NVDA, daily close, 18 May – 18 November 2026. Rules at $200, $160 and $120;
                ticks on the baseline mark month boundaries. Open circles mark the period low,
                $118.60, and the last close.{" "}
                <em>Consolidated tape, 15 minutes delayed · adjusted for splits.</em>
              </span>
            </figcaption>
          </figure>

          {/* ── catalogue label: taxonomy, accession, measurements ───────── */}
          <aside className="spc-card spc-label" aria-labelledby="spc-label-h">
            <p className="spc-card-h spc-double" id="spc-label-h">
              Catalogue label
              <span className="spc-acc">1045810</span>
            </p>

            <dl className="spc-cat">
              <div className="spc-field">
                <dt className="spc-fname">Taxonomy</dt>
                <dd>
                  <p className="spc-fval-s">Semiconductors &amp; Related Devices</p>
                  <p className="spc-fcite">Standard Industrial Classification · listed Nasdaq</p>
                </dd>
              </div>

              <div className="spc-field">
                <dt className="spc-fname">Accession</dt>
                <dd>
                  <p className="spc-acc-big">CIK 1045810</p>
                  <p className="spc-fcite">Fiscal year end 01/26 · EDGAR, filer of record</p>
                </dd>
              </div>
            </dl>

            <p className="spc-sub">Measurements · how it trades</p>

            <dl className="spc-cat">
              <div className="spc-field">
                <dt className="spc-fname">52-week range</dt>
                <dd>
                  <svg
                    className="spc-rangebar"
                    viewBox="0 0 260 26"
                    role="img"
                    aria-label="The last price sits at 78 percent of the 52-week range, between 86.62 and 212.19."
                  >
                    <line x1="8" y1="14" x2="252" y2="14" stroke="var(--ink-soft)" strokeWidth="1" />
                    <line x1="8" y1="6" x2="8" y2="22" stroke="var(--ink-soft)" strokeWidth="1" />
                    <line x1="252" y1="6" x2="252" y2="22" stroke="var(--ink-soft)" strokeWidth="1" />
                    <line x1="198" y1="2" x2="198" y2="26" stroke="var(--ink)" strokeWidth="1" />
                    <circle cx="198" cy="14" r="3.6" fill="var(--ink)" />
                  </svg>
                  <p className="spc-fval-s">
                    low $86.62 · <strong>last at 78%</strong> · high $212.19
                  </p>
                  <p className="spc-fcite">Det. computed from daily bars · avg volume 214.3M</p>
                </dd>
              </div>
            </dl>

            <p className="spc-sub">Measurements · scale, and my stake</p>

            <dl className="spc-cat">
              <div className="spc-field">
                <dt className="spc-fname">Market capitalisation</dt>
                <dd>
                  <p className="spc-fval">$4.49T</p>
                  <p className="spc-fcite">
                    <span className="spc-acc">24.30bn shares</span> · 10-Q · 2026-10-26
                  </p>
                </dd>
              </div>

              <div className="spc-field spc-uncertain">
                <dt className="spc-fname">
                  Held, this collection <span className="spc-tag">Det. uncertain · sample</span>
                </dt>
                <dd>
                  <p className="spc-fval">12.4% of book</p>
                  <p className="spc-fval-s">$48,210 · +186.3%</p>
                  <p className="spc-fcite spc-fcite-warn">
                    Sample. No brokerage account is connected to this sheet; the book, the value
                    and the return are invented for the prototype. This is the only figure here
                    that claims anything about your own money, and it is not a measurement.
                  </p>
                </dd>
              </div>
            </dl>

            <p className="spc-fcite spc-conventions">
              <strong>Conventions.</strong> <em>Det.</em> names the source that fixes a figure.
              <em> Det. uncertain</em> means the figure is sample, and the word <em>sample</em> is
              always printed beside it.
            </p>
          </aside>

          {/* ── field description: how this company earns ────────────────── */}
          <section className="spc-prose" aria-labelledby="spc-earn-h">
            <p className="spc-over">Field description</p>
            <h2 className="spc-h2" id="spc-earn-h">
              How this company earns
            </h2>
            <p className="spc-body">
              NVIDIA sells the accelerators that train and run large models, and increasingly the
              whole rack around them: networking, interconnect, and the software layer that makes
              a cluster behave like one machine. Data-center revenue is the business now; gaming,
              visualization and automotive are rounding errors beside it. The pricing power is
              CUDA — fifteen years of libraries and tooling that a competitor cannot ship at any
              price.
            </p>
          </section>

          {/* ── literature cited: the filings, set as a bibliography ─────── */}
          <section className="spc-cited" aria-labelledby="spc-cited-h">
            <div className="spc-cited-aside">
              <nav className="spc-examined" aria-label="Research sections">
                <p className="spc-over">Sources examined</p>
                <ul>
                  {EXAMINED.map((e) => (
                    <li key={e.label}>
                      <a
                        href={e.live ? "#spc-cited-h" : "?section=" + e.label.toLowerCase()}
                        aria-current={e.live ? "page" : undefined}
                        className={e.live ? "spc-exam spc-exam-on" : "spc-exam"}
                      >
                        {e.label}
                        {e.live ? null : (
                          <>
                            <span aria-hidden="true" className="spc-dag">
                              †
                            </span>
                            <span className="spc-vh"> (sample)</span>
                          </>
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="spc-fcite">
                  † Not yet determined: these four sections hold <em>sample</em> content only.
                  Filings, below, is the one section drawn from a source.
                </p>
              </nav>

              <div className="spc-notice">
                <p className="spc-over">Notice received</p>
                <p className="spc-notice-h">
                  Microsoft lifts capex guidance again and names accelerator supply as the
                  constraint
                </p>
                <p className="spc-fcite">
                  Bears on <em>Compute buildout</em> · 2h ago
                </p>
              </div>
            </div>

            <div className="spc-cited-list">
              <h2 className="spc-h2 spc-double" id="spc-cited-h">
                Literature cited
              </h2>
              <p className="spc-fcite spc-cited-note">
                Three filings, newest first, as lodged with EDGAR. Examining one returns a reading
                that did not exist before you asked for it; the estimated cost is printed with
                each entry.
              </p>

              <ol className="spc-biblio">
                {CITED.map((f) => (
                  <li key={f.acc} className="spc-entry">
                    <span className="spc-formtype" aria-hidden="true">
                      {f.form}
                    </span>
                    <div className="spc-entry-body">
                      <h3 className="spc-h3">
                        <span className="spc-vh">{f.form} — </span>“{f.title}”
                      </h3>
                      <p className="spc-fcite spc-entry-cite">{f.filed}</p>
                      <p className="spc-acc">{f.acc}</p>
                      <p className="spc-actions">
                        <button type="button" className="spc-btn-1">
                          Biggest takeaways
                        </button>
                        <button type="button" className="spc-btn-2">
                          Open on EDGAR
                        </button>
                        <span className="spc-cost">
                          Estimated cost of examination <strong>{f.cost}</strong>
                        </span>
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </main>

        <footer className="spc-colophon">
          <p>
            Sheet set for one reader, at a desk, at night. Nothing is executed here and nothing is
            shared; every figure names the source that fixes it, and anything invented is printed
            with the word <em>sample</em>.
          </p>
          <p className="spc-acc">Specimen 4 · design lab · set in EB Garamond</p>
        </footer>
      </div>
    </div>
  );
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&display=swap');

.spc-root{
  position:fixed; inset:0; overflow:auto; z-index:50;
  /* The app sets color-scheme:dark on :root, which gives a bare <input> the
     browser's dark UA background — a black box on this paper ground. */
  color-scheme:light;

  /* colour roles — museum mount board, one deep ink, one oxide */
  --ground:#E8E6DA;
  --plate:#F4F2EA;
  --ink:#1E2321;
  --ink-soft:#4A514C;   /* 6.5:1 on ground, 7.3:1 on plate */
  --label:#5C635C;      /* 4.9:1 on ground, 5.5:1 on plate */
  --rule:#C9C6B8;       /* hairlines between label fields, decorative */
  --rule-strong:#6E736A;/* control borders, 3.5:1 on plate */
  --oxide:#9A3A16;      /* the curator's stamp: primary action, uncertainty, focus */

  --serif:'EB Garamond','Iowan Old Style',Georgia,ui-serif,serif;
  --mono:var(--font-dm-mono),ui-monospace,'SFMono-Regular',Menlo,monospace;

  background-color:var(--ground);
  background-image:
    repeating-linear-gradient(0deg, rgba(30,35,33,.017) 0 1px, rgba(0,0,0,0) 1px 3px),
    repeating-linear-gradient(90deg, rgba(30,35,33,.012) 0 1px, rgba(0,0,0,0) 1px 4px),
    radial-gradient(130% 70% at 50% -10%, rgba(255,255,255,.55), rgba(255,255,255,0) 72%);
  color:var(--ink);
  font-family:var(--serif);
  font-size:17px; line-height:1.5;
  font-variant-numeric:lining-nums tabular-nums;
  -webkit-font-smoothing:antialiased;
}
.spc-root *{ box-sizing:border-box; }
.spc-root p, .spc-root h1, .spc-root h2, .spc-root h3, .spc-root ul, .spc-root ol,
.spc-root dl, .spc-root dt, .spc-root dd, .spc-root figure{ margin:0; }
.spc-root ul, .spc-root ol{ list-style:none; padding:0; }

.spc-vh{
  position:absolute; width:1px; height:1px; margin:-1px; padding:0;
  overflow:hidden; clip-path:inset(50%); white-space:nowrap; border:0;
}

.spc-root a, .spc-root button{ font-family:inherit; }
/* square corners survive the app's global focus ring, which rounds them */
.spc-root a:focus-visible, .spc-root button:focus-visible, .spc-root input:focus-visible{
  outline:2px solid var(--oxide); outline-offset:3px; border-radius:0;
}

.spc-sheet{ max-width:1320px; margin:0 auto; padding:0 clamp(18px,3.6vw,56px) 72px; }

/* ── micro-labels: the letterpress register ───────────────────────────── */
.spc-over, .spc-fname, .spc-find-lab, .spc-strip-sub{
  font-size:11px; line-height:1.4; text-transform:uppercase;
  letter-spacing:.19em; color:var(--label); font-weight:500;
}
.spc-over-mt{ margin-top:22px !important; }
.spc-sub{
  font-size:11.5px; text-transform:uppercase; letter-spacing:.19em;
  color:var(--ink); font-weight:600; margin-top:24px !important; padding-bottom:7px !important;
  border-bottom:1px solid var(--ink);
}
.spc-double{ border-bottom:3px double var(--ink); }
.spc-hair{ border:0; border-top:1px solid var(--rule-strong); margin:22px 0 18px; }
.spc-acc{ font-family:var(--mono); font-size:12px; letter-spacing:.01em; color:var(--ink-soft); }
.spc-acc-big{ font-family:var(--mono); font-size:16px; color:var(--ink); }
.spc-fcite{ font-size:13px; line-height:1.45; font-style:italic; color:var(--ink-soft); max-width:38em; }

/* ── accession strip ─────────────────────────────────────────────────── */
.spc-strip{
  display:flex; flex-wrap:wrap; gap:14px 34px; align-items:flex-end;
  padding:26px 0 12px; border-bottom:1px solid var(--ink);
}
.spc-strip-id{ margin-right:auto; }
.spc-collection{
  display:block; font-size:19px; font-weight:600; letter-spacing:.05em; text-transform:uppercase;
}
.spc-drawers ul{ display:flex; flex-wrap:wrap; gap:0 2px; }
.spc-drawer{
  display:inline-flex; align-items:center; gap:7px; min-height:44px; padding:0 11px;
  font-size:15px; color:var(--ink-soft); text-decoration:none;
  border-bottom:2px solid transparent; transition:color 140ms ease-out, border-color 140ms ease-out;
}
.spc-drawer:hover{ color:var(--ink); border-bottom-color:var(--rule-strong); }
.spc-drawer-on{ color:var(--ink); font-weight:600; border-bottom-color:var(--ink); }
.spc-sq{ width:7px; height:7px; background:var(--ink); display:inline-block; }

.spc-find{ display:flex; align-items:baseline; gap:10px; min-height:44px; }
.spc-find-in{
  /* The UA field appearance survives a transparent background and paints a
     dark, rounded control, because the app declares color-scheme:dark at the
     document root. Turning appearance off is what actually removes it. */
  appearance:none; -webkit-appearance:none; border-radius:0;
  width:116px; background-color:transparent; border:0; border-bottom:1px solid var(--rule-strong);
  font-family:var(--serif); font-size:20px; letter-spacing:.09em; color:var(--ink);
  padding:6px 2px; text-transform:uppercase;
  transition:border-color 140ms ease-out;
}
.spc-find-in:hover{ border-bottom-color:var(--ink); }

/* ── the sheet grid: one wide quiet plate, one narrow dense label ─────── */
.spc-grid{ display:grid; grid-template-columns:minmax(0,1fr); gap:34px; padding-top:34px; }
@media (min-width:1020px){
  .spc-grid{
    grid-template-columns:minmax(0,1.76fr) minmax(0,1fr);
    grid-template-areas:
      "det   conv"
      "plate label"
      "prose label"
      "cited cited";
    column-gap:clamp(28px,4vw,64px); row-gap:44px; align-items:start;
  }
  .spc-det{ grid-area:det; }
  .spc-conv{ grid-area:conv; }
  .spc-plate-wrap{ grid-area:plate; }
  .spc-label{ grid-area:label; }
  .spc-prose{ grid-area:prose; }
  .spc-cited{ grid-area:cited; }
}

/* ── determination group: first, largest, top-left ───────────────────── */
.spc-h1{
  font-size:clamp(54px,7.4vw,86px); line-height:.86; font-weight:500;
  letter-spacing:-.012em; margin-top:6px !important;
}
.spc-binom{ font-size:clamp(21px,2.3vw,29px); font-style:italic; margin-top:8px !important; }
.spc-taxon{ font-size:14.5px; color:var(--ink-soft); margin-top:4px !important; }
.spc-price{
  font-size:clamp(38px,4.8vw,58px); line-height:1; font-weight:500; margin-top:6px !important;
}
.spc-cite{ font-size:13.5px; color:var(--ink-soft); max-width:34em; margin-top:8px !important; }
.spc-cite-q{ color:var(--label); font-style:italic; margin-top:3px !important; }

/* ── label cards: a printed, tipped-in label ─────────────────────────── */
.spc-card{ background:var(--plate); border:1px solid var(--ink); padding:16px 18px 18px; }
.spc-card-h{
  display:flex; align-items:baseline; justify-content:space-between; gap:12px;
  font-size:11.5px; text-transform:uppercase; letter-spacing:.19em; font-weight:600;
  padding-bottom:8px;
}
.spc-field{ padding:13px 0; border-top:1px solid var(--rule); }
.spc-cat > .spc-field:first-child{ border-top:0; }
.spc-field dd{ margin:0; }
.spc-fval{ font-size:27px; line-height:1.15; font-weight:500; }
.spc-fval-s{ font-size:16.5px; line-height:1.4; }
.spc-field .spc-fval, .spc-field .spc-fval-s, .spc-field .spc-acc-big{ margin-top:4px !important; }
.spc-field .spc-fcite{ margin-top:5px !important; }
.spc-rangebar{ display:block; width:100%; max-width:280px; height:auto; margin:8px 0 7px; }

/* a sample figure is hatched and tagged and says the word. never colour alone. */
.spc-uncertain{
  padding-left:15px;
  background-image:repeating-linear-gradient(135deg, rgba(154,58,22,.5) 0 1px, rgba(0,0,0,0) 1px 5px);
  background-size:5px 100%; background-repeat:repeat-y; background-position:left top;
}
.spc-tag{
  display:inline-block; margin-left:7px; padding:2px 6px;
  border:1px solid var(--oxide); color:var(--oxide);
  font-size:10px; letter-spacing:.14em; text-transform:uppercase; white-space:nowrap;
}
.spc-fcite-warn{ color:var(--ink); font-style:normal; font-size:13px; margin-top:7px !important; }
.spc-uncertain .spc-fval-s{ margin-top:4px !important; }
.spc-conventions{ margin-top:20px !important; padding-top:12px; border-top:1px solid var(--rule); }

/* ── the determination label, unfilled: the signature object ─────────── */
.spc-indet{ font-size:23px; margin-top:16px !important; }
.spc-body-s{ font-size:15px !important; margin-top:7px !important; }
.spc-conv > .spc-fcite{ margin-top:16px !important; }
dl.spc-blankform{ margin-top:10px !important; }
dl.spc-blankform dt{
  font-size:10.5px; text-transform:uppercase; letter-spacing:.17em; color:var(--label);
  margin-top:16px;
}
dl.spc-blankform dd{
  display:flex; align-items:flex-end; gap:9px; min-height:22px; margin-top:4px !important;
}
dl.spc-blankform dd.spc-dd-stack{
  flex-direction:column; align-items:stretch; gap:20px; padding-top:9px;
}
.spc-dot-open{
  flex:0 0 auto; width:12px; height:12px; border:1.5px solid var(--rule-strong);
  border-radius:50%; background:transparent;
}
.spc-blank{ flex:1 1 auto; height:1px; background:var(--rule-strong); display:block; }
.spc-blank-s{ flex:0 0 58px; }
.spc-unit{ font-size:14px; color:var(--label); font-style:italic; }

/* ── the plate: range table, platemark, illustration, legend ─────────── */
.spc-ranges{
  display:grid; grid-template-columns:repeat(4,minmax(0,1fr));
  gap:1px; background:var(--rule-strong); border:1px solid var(--rule-strong);
  margin-bottom:18px;
}
@media (min-width:640px){ .spc-ranges{ grid-template-columns:repeat(7,minmax(0,1fr)); } }
.spc-range{
  min-height:44px; border:0; background:var(--plate); color:var(--ink-soft);
  font-size:14px; letter-spacing:.1em; text-transform:uppercase; cursor:pointer;
  transition:background-color 140ms ease-out, color 140ms ease-out;
}
.spc-range:hover{ background:#EDEADF; color:var(--ink); }
.spc-range:active{ background:#E2DFD2; }
.spc-range-on{ background:var(--ink); color:var(--plate); font-weight:600; }
.spc-range-on:hover{ background:var(--ink); color:var(--plate); }
.spc-range:disabled{ color:var(--rule); cursor:not-allowed; }

.spc-platemark{ border:1px solid var(--rule); padding:10px; background:var(--plate); }
.spc-plate{ border:1px solid var(--rule-strong); padding:14px 8px; }
.spc-svg{ display:block; width:100%; height:auto; }
/* hairlines stay hairlines at every width: the plate is engraved, not drawn */
.spc-svg line, .spc-svg circle, .spc-curve{ vector-effect:non-scaling-stroke; }
.spc-legend{
  display:flex; gap:12px; margin-top:14px; font-size:13px; line-height:1.5;
  color:var(--ink-soft); max-width:62em;
}
.spc-fignum{
  flex:0 0 auto; font-size:11px; text-transform:uppercase; letter-spacing:.17em;
  color:var(--ink); font-weight:600; padding-top:2px;
}

/* ── prose at a reading measure, never full pane width ───────────────── */
.spc-h2{ font-size:clamp(25px,2.6vw,33px); font-weight:500; margin-top:7px !important; }
.spc-prose .spc-h2{ letter-spacing:-.005em; }
.spc-body{ font-size:17.5px; line-height:1.64; max-width:30em; margin-top:14px !important; }

/* ── literature cited: a bibliography with hanging indents ───────────── */
.spc-cited{ border-top:1px solid var(--ink); padding-top:30px; }
.spc-cited-list .spc-h2{ font-size:clamp(23px,2.3vw,29px); padding-bottom:9px; }
.spc-cited-note{ margin-top:12px !important; }
@media (min-width:1020px){
  .spc-cited{
    display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.76fr);
    column-gap:clamp(28px,4vw,64px);
  }
}
.spc-cited-aside{ margin-bottom:30px; }
@media (min-width:1020px){ .spc-cited-aside{ margin-bottom:0; } }
.spc-examined ul{ margin:8px 0 10px; border-top:1px solid var(--rule); }
.spc-examined li{ border-bottom:1px solid var(--rule); }
.spc-exam{
  display:flex; align-items:center; justify-content:space-between; gap:10px;
  min-height:44px; padding:0 2px; font-size:16px; text-decoration:none; color:var(--ink-soft);
  transition:color 140ms ease-out;
}
.spc-exam:hover{ color:var(--ink); text-decoration:underline; text-underline-offset:4px; }
.spc-exam-on{
  color:var(--ink); font-weight:600;
  box-shadow:inset 3px 0 0 0 var(--ink); padding-left:11px;
}
.spc-dag{ color:var(--label); font-size:14px; }
.spc-examined .spc-fcite{ margin-top:4px !important; }

.spc-notice{ margin-top:26px; padding-top:14px; border-top:1px solid var(--rule-strong); }
.spc-notice-h{ font-size:17px; line-height:1.45; max-width:30em; margin-top:8px !important; }
.spc-notice .spc-fcite{ margin-top:7px !important; }

.spc-biblio{ margin-top:22px !important; }
.spc-entry{ position:relative; padding:20px 0; border-top:1px solid var(--rule); }
.spc-entry:first-child{ border-top:1px solid var(--rule-strong); }
.spc-entry:last-child{ border-bottom:1px solid var(--rule); }
.spc-formtype{
  display:inline-block; font-size:12px; letter-spacing:.17em; text-transform:uppercase;
  font-weight:600; color:var(--ink); padding-bottom:8px;
}
.spc-h3{ font-size:19px; line-height:1.4; font-weight:500; max-width:30em; }
.spc-entry-cite{ margin-top:7px !important; }
.spc-entry .spc-acc{ display:block; margin-top:5px; }
@media (min-width:720px){
  .spc-entry{ padding-left:5.6em; }
  .spc-formtype{ position:absolute; left:0; top:21px; padding:0; }
}

/* ── controls ────────────────────────────────────────────────────────── */
.spc-actions{ display:flex; flex-wrap:wrap; align-items:center; gap:10px 14px; margin-top:14px !important; }
.spc-btn-1, .spc-btn-2{
  min-height:44px; padding:0 18px; border-radius:0; cursor:pointer;
  font-size:13px; letter-spacing:.15em; text-transform:uppercase; font-weight:600;
  transition:background-color 140ms ease-out, color 140ms ease-out, border-color 140ms ease-out;
}
/* the one loud control: the curator's request slip, stamped in oxide */
.spc-btn-1{
  background:var(--oxide); color:#F7F4EC; border:1px solid var(--oxide);
  box-shadow:inset 0 0 0 1px rgba(247,244,236,.45);
}
.spc-btn-1:hover{ background:#7E2F12; border-color:#7E2F12; }
.spc-btn-1:active{ background:#6B2810; border-color:#6B2810; box-shadow:none; }
.spc-btn-1:disabled{ background:var(--rule); border-color:var(--rule-strong); color:var(--ink-soft); box-shadow:none; cursor:not-allowed; }
.spc-btn-2{ background:transparent; color:var(--ink); border:1px solid var(--rule-strong); }
.spc-btn-2:hover{ border-color:var(--ink); background:rgba(30,35,33,.045); }
.spc-btn-2:active{ background:rgba(30,35,33,.09); }
.spc-btn-2:disabled{ color:var(--label); border-color:var(--rule); cursor:not-allowed; }
.spc-cost{ font-size:13px; font-style:italic; color:var(--ink-soft); }
.spc-cost strong{ font-style:normal; font-weight:600; color:var(--ink); }

/* ── colophon ────────────────────────────────────────────────────────── */
.spc-colophon{
  margin-top:48px; padding-top:16px; border-top:3px double var(--ink);
  display:flex; flex-wrap:wrap; gap:10px 32px; justify-content:space-between; align-items:baseline;
}
.spc-colophon p:first-child{ font-size:13.5px; font-style:italic; color:var(--ink-soft); max-width:46em; }

@media (prefers-reduced-motion:reduce){
  .spc-root *{ transition:none !important; }
}
`;
