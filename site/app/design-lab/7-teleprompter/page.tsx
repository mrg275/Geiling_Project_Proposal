export const metadata = { title: "Teleprompter · Design lab" };

/* ─────────────────────────────────────────────────────────────────────────────
   Concept 7 — TELEPROMPTER
   One narrow column. No panes, no cards, no tables, no stat tiles.
   Every figure is set inline, in a sentence, and carries its source as a
   margin note — the apparatus of a scholarly text rather than a dashboard.

   The system, decided before any markup:
     feeling      literary · nocturnal · exacting
     references   the critical edition (sidenotes, running heads, plates,
                  colophon) · medieval rubrication, where red is the only
                  second colour and marks the reader's own hand · the blank
                  left in a manuscript for an initial that was never painted
     colour       paper, lamp-fall edge, ink, soft ink, muted ink, one rubric
                  red reserved for things the reader does
     type         two families only: Georgia for everything that is read,
                  system mono for everything that is a figure or a label
     corners      none, ever. Rules instead of shadows. Nothing floats.
     motion       120ms ease on ink and rules only; a passage hovered draws
                  its margin note up to full strength. No entrances.

   Provenance never depends on colour:
     live figure   upright mono, solid rule beneath
     sample figure italic serif, dotted rule beneath, the word "sample" in
                   the sentence and again in the margin
   ──────────────────────────────────────────────────────────────────────────── */

const CSS = `
.tlp-root {
  position: fixed; inset: 0; overflow: auto; z-index: 50;
  --paper: #efe9dd;
  --paper-edge: #e3dbc9;
  --ink: #201b15;
  --ink-soft: #463f35;
  --ink-mute: #5f5648;
  --rule: #cdc4ae;
  --rule-strong: #8c8270;
  --accent: #9a2b20;
  --accent-dark: #771d15;
  --accent-text: #f7f2e8;
  --measure: 38rem;
  --notes: 13rem;
  --gut: 2rem;
  --ease: cubic-bezier(.2,.6,.2,1);
  background-color: var(--paper);
  /* lamplight falling on laid paper: the margins darken toward the edges, so
     the empty desktop margins read as intentional rather than unused */
  background-image: radial-gradient(135% 85% at 50% 0%,
    #f5efe4 0%, #ece5d7 46%, var(--paper-edge) 100%);
  background-attachment: fixed;
  color: var(--ink);
  font-family: Georgia, "Iowan Old Style", "Palatino Linotype", ui-serif, serif;
  font-size: 19px;
  line-height: 1.75;
  scroll-behavior: smooth;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
@media (prefers-reduced-motion: reduce) {
  .tlp-root { scroll-behavior: auto; }
  .tlp-root * { transition: none !important; }
}

.tlp-doc { padding: 1.75rem 1.25rem 0; overflow-wrap: break-word; }
.tlp-root :focus-visible {
  outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 0;
}
/* globals.css owns p, a and input[type=search] at the element level; these
   three lines take them back inside this concept and nowhere else. */
.tlp-root p { max-width: none; }
.tlp-root a:hover, .tlp-root a:focus-visible { text-decoration: none; }

/* ── placement ────────────────────────────────────────────────────────────── */
.tlp-b, .tlp-p { max-width: var(--measure); margin: 0 auto; }
.tlp-p > .tlp-notes { margin-top: .5rem; }

@media (min-width: 900px) {
  .tlp-doc { padding: 2.5rem 0 0; }
  .tlp-b {
    width: var(--measure); max-width: none; margin-right: 0;
    margin-left: calc(50% - (var(--measure) + var(--gut) + var(--notes)) / 2);
  }
  .tlp-p {
    width: calc(var(--measure) + var(--gut) + var(--notes)); max-width: none;
    margin-right: 0;
    margin-left: calc(50% - (var(--measure) + var(--gut) + var(--notes)) / 2);
    display: grid; grid-template-columns: var(--measure) var(--notes);
    column-gap: var(--gut); align-items: start;
  }
  .tlp-p > .tlp-notes {
    margin-top: .6rem; border-top: 1px solid var(--rule); padding-top: .5rem;
    opacity: .78; transition: opacity 120ms var(--ease);
  }
  .tlp-p:hover > .tlp-notes, .tlp-p:focus-within > .tlp-notes { opacity: 1; }
}
/* above 1300 the measure itself is optically centred and the notes hang into
   the right margin, the contents into the left: a three-column spread */
@media (min-width: 1300px) {
  .tlp-b, .tlp-p { margin-left: calc(50% - var(--measure) / 2); }
}

/* ── slug line: the only input on the page ───────────────────────────────── */
.tlp-slug {
  display: flex; flex-wrap: wrap; align-items: baseline; gap: .5rem 1rem;
  border-bottom: 1px solid var(--rule); padding-bottom: .75rem;
  margin-bottom: 2.25rem;
}
.tlp-slug-field { display: flex; align-items: center; gap: .55rem; }
.tlp-lab {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .72rem; letter-spacing: .16em; text-transform: uppercase;
  color: var(--ink-mute);
}
.tlp-root .tlp-input {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 1rem; letter-spacing: .06em; color: var(--ink);
  background: transparent; border: 0; border-radius: 0;
  border-bottom: 1px solid var(--rule-strong);
  padding: .6rem .25rem; min-height: 44px; width: 7.5rem;
  transition: border-color 120ms var(--ease);
}
.tlp-root .tlp-input:hover { border-bottom-color: var(--ink-soft); }
.tlp-root .tlp-input::placeholder { color: var(--ink-mute); }
.tlp-hint { font-size: .9rem; font-style: italic; color: var(--ink-mute); }

/* ── title page ──────────────────────────────────────────────────────────── */
.tlp-title { margin: 0 0 .35rem; font-weight: 400; line-height: .92; }
.tlp-ticker {
  display: block; font-size: clamp(2.6rem, 8vw, 4.25rem);
  letter-spacing: -.025em;
}
.tlp-name {
  display: block; font-style: italic; font-size: clamp(1.1rem, 2.4vw, 1.4rem);
  letter-spacing: 0; line-height: 1.3; margin-top: .5rem; color: var(--ink-soft);
}
.tlp-imprint {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .72rem; letter-spacing: .1em; text-transform: uppercase;
  color: var(--ink-mute); line-height: 1.9; margin: 0 0 2rem;
  padding-bottom: 1.5rem; border-bottom: 1px solid var(--rule);
}

/* ── inline figures: the signature ───────────────────────────────────────── */
.tlp-f {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .95em; font-weight: 500; letter-spacing: -.01em;
  white-space: nowrap; color: var(--ink);
  border-bottom: 1px solid var(--ink-mute);
  padding-bottom: 1px;
}
/* the lead figure is the second-largest thing on the page and still sits
   inside its sentence; line-height is held under the paragraph's leading so a
   37px figure never disturbs the lines around it */
.tlp-f-lead {
  font-size: 1.7em; line-height: .85; letter-spacing: -.035em;
  border-bottom-width: 2px;
}
.tlp-s {
  font-style: italic; font-size: 1.02em; white-space: nowrap;
  color: var(--ink);
  border-bottom: 1px dotted var(--rule-strong); padding-bottom: 1px;
}
.tlp-cite {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .56em; letter-spacing: .04em; color: var(--ink-mute);
  vertical-align: super; line-height: 0; margin-left: .15em;
}
/* The sample stamp is ink in a hairline box, not red: the rubric is reserved
   for the one control that makes something new, so the accent never has to
   mean "act" in one place and "beware" in another. */
.tlp-flag {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .66em; letter-spacing: .15em; text-transform: uppercase;
  font-weight: 500; color: var(--ink); white-space: nowrap;
  border: 1px solid var(--ink); padding: .25em .45em .2em;
}

.tlp-lede { margin: 0 0 1.5rem; font-size: 1.05em; }
.tlp-prose p { margin: 0 0 1.1rem; }
.tlp-prose p:last-child { margin-bottom: 0; }
.tlp-pad { margin-bottom: 2.25rem; }

/* ── margin notes ────────────────────────────────────────────────────────── */
.tlp-note {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .8rem; line-height: 1.6; color: var(--ink-mute);
  margin: 0 0 .7rem; padding-left: 1.35rem; text-indent: -1.35rem;
}
.tlp-note:last-child { margin-bottom: 0; }
.tlp-nm { display: inline-block; width: 1.35rem; color: var(--ink-soft); }
.tlp-note b { font-weight: 500; color: var(--ink-soft); letter-spacing: .08em; }

/* ── the unpainted initial: conviction slot, empty ───────────────────────── */
.tlp-slot {
  border-top: 2px solid var(--ink-soft); border-bottom: 1px solid var(--rule);
  padding: 1.25rem 0 1.4rem;
  /* margin-bottom only: a margin shorthand here is declared after .tlp-b's
     margin 0 auto, and after the >=900px margin-left, so it would reset both
     and drop the slot flush against the viewport edge, out of the measure. */
  margin-bottom: 2.25rem;
}
.tlp-slot-head { margin: 0 0 .25rem; font-size: 1.22em; font-weight: 400; }
.tlp-slot-sub {
  margin: 0 0 1.1rem; font-size: .92rem; font-style: italic;
  color: var(--ink-mute); line-height: 1.6;
}
.tlp-blanks { list-style: none; margin: 0 0 1.25rem; padding: 0; }
.tlp-blanks li {
  display: grid; grid-template-columns: 1fr; gap: .15rem .9rem;
  padding: .45rem 0; border-top: 1px dotted var(--rule);
}
.tlp-blanks li:first-child { border-top: 0; }
.tlp-blank-rule {
  display: block; height: .95rem;
  border-bottom: 1px dashed var(--rule-strong);
}
.tlp-blank-rule.tlp-dot::before {
  content: ""; display: inline-block; width: .6rem; height: .6rem;
  border: 1px solid var(--rule-strong); border-radius: 50%;
  margin-right: .5rem; vertical-align: .05rem;
}
@media (min-width: 560px) {
  .tlp-blanks li { grid-template-columns: 11rem 1fr; align-items: baseline; }
}

/* ── controls ────────────────────────────────────────────────────────────── */
.tlp-btn, .tlp-sec {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .78rem; letter-spacing: .12em; text-transform: uppercase;
  min-height: 44px; padding: .5rem 1.1rem; border-radius: 0; cursor: pointer;
  transition: background-color 120ms var(--ease), color 120ms var(--ease),
              border-color 120ms var(--ease);
}
.tlp-btn {
  background: var(--accent); color: var(--accent-text);
  border: 1px solid var(--accent);
}
.tlp-btn:hover { background: var(--accent-dark); border-color: var(--accent-dark); }
.tlp-btn:active { background: #5f170f; border-color: #5f170f; }
.tlp-btn:focus-visible { outline-color: var(--ink); }
.tlp-sec {
  background: transparent; color: var(--ink-soft);
  border: 1px solid var(--rule-strong); text-decoration: none;
  display: inline-flex; align-items: center;
}
.tlp-sec:hover { color: var(--ink); border-color: var(--ink-soft); }
.tlp-sec:active { background: #e2d9c6; }
.tlp-btn[disabled], .tlp-sec[aria-disabled="true"] {
  background: transparent; color: var(--ink-mute);
  border-color: var(--rule); cursor: not-allowed;
}

/* ── the plate ───────────────────────────────────────────────────────────── */
.tlp-ranges {
  display: flex; flex-wrap: wrap; align-items: center; gap: .15rem;
  margin: 0 0 .9rem;
}
.tlp-ranges > .tlp-lab { width: 100%; margin: 0 0 .35rem; }
.tlp-range {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .82rem; letter-spacing: .06em;
  background: transparent; border: 0; border-bottom: 2px solid transparent;
  color: var(--ink-mute); min-height: 44px; padding: 0 .55rem; cursor: pointer;
  transition: color 120ms var(--ease), border-color 120ms var(--ease);
}
.tlp-range:hover { color: var(--ink); border-bottom-color: var(--rule-strong); }
.tlp-range[aria-pressed="true"] {
  color: var(--ink); font-weight: 500; border-bottom-color: var(--ink);
}
.tlp-plate { border-top: 1px solid var(--rule); padding-top: 1rem; }
.tlp-plate svg { display: block; width: 100%; height: auto; }
.tlp-caption {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .78rem; line-height: 1.6; color: var(--ink-mute);
  margin: .85rem 0 2.5rem; padding-top: .7rem;
  border-top: 1px solid var(--rule);
}
.tlp-caption b { font-weight: 500; color: var(--ink-soft); letter-spacing: .1em; }

/* ── sections ────────────────────────────────────────────────────────────── */
.tlp-h2 {
  font-weight: 400; font-size: clamp(1.4rem, 2.4vw, 1.8rem); line-height: 1.25;
  margin: 2.75rem 0 1rem; padding-top: 1.1rem;
  border-top: 2px solid var(--ink-soft); scroll-margin-top: 1.5rem;
}
.tlp-h2 .tlp-num {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .62em; letter-spacing: .1em; color: var(--ink-mute);
  margin-right: .7rem;
}
.tlp-h2 .tlp-state {
  display: block; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .5em; letter-spacing: .18em; text-transform: uppercase;
  color: var(--ink-mute); margin-top: .5rem;
}
.tlp-earns { font-size: 1.02em; }
/* a versal opening word, not a drop cap: a drop cap on an all-caps word would
   set a giant N against "VIDIA". The whole word is promoted instead, which
   also echoes how the inline figures are promoted. */
.tlp-versal {
  font-size: 1.5em; letter-spacing: .01em; line-height: .9;
  padding-right: .06em;
}
.tlp-stub {
  font-style: italic; color: var(--ink-soft); margin: 0 0 .5rem;
  padding-left: 1.1rem; border-left: 2px solid var(--rule-strong);
}

/* ── latest ──────────────────────────────────────────────────────────────── */
.tlp-latest { border-top: 1px solid var(--rule); padding-top: 1.1rem; margin-top: 2.5rem; }
.tlp-latest .tlp-lab { display: block; margin: 0 0 .4rem; }
.tlp-headline { margin: 0; font-size: 1.05em; }
.tlp-bears {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .78rem; letter-spacing: .06em; color: var(--ink-mute);
  margin: .55rem 0 0;
}
.tlp-bears .tlp-cdot {
  display: inline-block; width: .55rem; height: .55rem; border-radius: 50%;
  border: 1px solid var(--ink-soft); background: var(--ink-soft);
  margin-right: .4rem; vertical-align: .02rem;
}

/* ── filings ─────────────────────────────────────────────────────────────── */
.tlp-filings { list-style: none; margin: 0; padding: 0; }
.tlp-filing { padding: 1.3rem 0; border-top: 1px dotted var(--rule-strong); }
.tlp-filing:first-child { border-top: 0; padding-top: .2rem; }
.tlp-form {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .76rem; letter-spacing: .14em; text-transform: uppercase;
  color: var(--ink-mute); margin: 0 0 .3rem;
}
.tlp-filing h3 {
  font-weight: 400; font-size: 1.1em; line-height: 1.45; margin: 0 0 .9rem;
}
.tlp-acts { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem .75rem; }
.tlp-cost {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .78rem; color: var(--ink-mute);
}
@media (min-width: 640px) {
  .tlp-filing { display: grid; grid-template-columns: 8.5rem 1fr; column-gap: 1.5rem; }
  .tlp-form { grid-column: 1; margin: 0; line-height: 1.7; }
  .tlp-filing h3, .tlp-filing .tlp-acts { grid-column: 2; }
}

/* ── contents: the left margin at desktop ────────────────────────────────── */
.tlp-toc {
  margin: 0 auto 2.5rem; max-width: var(--measure);
  border-top: 1px solid var(--rule); border-bottom: 1px solid var(--rule);
  padding: 1rem 0;
}
.tlp-toc-head {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .72rem; letter-spacing: .16em; text-transform: uppercase;
  color: var(--ink-mute); margin: 0 0 .5rem;
}
.tlp-here {
  color: var(--ink); text-decoration: none; font-weight: 500;
  border-bottom: 2px solid var(--ink); padding-bottom: 2px;
}
.tlp-here:hover { color: var(--ink); border-bottom-color: var(--rule-strong); }
.tlp-toc ol { list-style: none; margin: 0; padding: 0; }
.tlp-toc li { border-top: 1px dotted var(--rule); }
.tlp-toc li:first-child { border-top: 0; }
.tlp-toc a {
  display: flex; align-items: baseline; justify-content: space-between;
  gap: .75rem; min-height: 44px; padding: .4rem 0;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .8rem; letter-spacing: .04em; color: var(--ink-soft);
  text-decoration: none; transition: color 120ms var(--ease);
}
.tlp-toc a:hover { color: var(--ink); }
.tlp-toc a:hover .tlp-toc-label { border-bottom-color: var(--ink); }
.tlp-toc-label { border-bottom: 1px solid transparent; padding-bottom: 1px; }
.tlp-toc a[aria-current="true"] { color: var(--ink); }
.tlp-toc a[aria-current="true"] .tlp-toc-label {
  font-weight: 500; border-bottom-color: var(--ink);
}
.tlp-toc-state {
  font-size: .72rem; letter-spacing: .14em; text-transform: uppercase;
  color: var(--ink-mute); flex: none;
}
.tlp-pace {
  font-family: Georgia, ui-serif, serif; font-style: italic;
  font-size: .85rem; line-height: 1.55; color: var(--ink-mute);
  margin: .9rem 0 0; padding-top: .7rem; border-top: 1px solid var(--rule);
}
@media (min-width: 1300px) {
  .tlp-toc {
    position: fixed; top: 2.5rem; width: 11rem; max-width: none; margin: 0;
    right: calc(50% + var(--measure) / 2 + var(--gut));
    max-height: calc(100vh - 5rem); overflow: auto;
    border-top: 2px solid var(--ink-soft); border-bottom: 0;
    padding: .9rem 0 0;
  }
  .tlp-toc a { min-height: 0; padding: .3rem 0; font-size: .76rem; }
  .tlp-toc li { border-top: 0; }
  .tlp-toc a { display: block; }
  .tlp-toc-state { display: block; margin-top: .1rem; }
}

/* ── colophon ────────────────────────────────────────────────────────────── */
.tlp-colophon {
  margin: 3.5rem auto 0; padding: 1.4rem 0 3.5rem;
  border-top: 2px solid var(--ink-soft);
}
.tlp-colophon p {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .8rem; line-height: 1.75; color: var(--ink-mute);
  margin: 0 0 .8rem;
}
.tlp-colophon p:last-child { margin-bottom: 0; }
.tlp-colophon b { font-weight: 500; color: var(--ink-soft); letter-spacing: .1em; }
`;

/* 6M daily closes, hand-plotted. Stroke is non-scaling so the plate keeps a
   hairline at 350px and at 608px alike. No type inside the plate: the axis
   lives in the caption, where it is readable at 390. */
const PATH_6M =
  "M0 208 L20 199 L40 214 L60 205 L80 191 L100 197 L120 184 L140 173 " +
  "L160 182 L180 170 L200 158 L220 166 L240 150 L260 158 L280 143 L300 152 " +
  "L320 164 L340 175 L360 189 L380 181 L400 169 L420 177 L440 160 L460 148 " +
  "L480 136 L500 124 L520 132 L540 117 L560 105 L580 110 L600 93 L620 81 " +
  "L640 87 L660 72 L680 63 L700 69 L720 79 L740 90 L760 82 L780 70 " +
  "L800 60 L820 66 L840 55 L860 58";

const RANGES = ["1D", "5D", "1M", "6M", "YTD", "5Y", "Total"];

const SECTIONS = [
  { id: "filings", num: "I", name: "Filings", state: "live" },
  { id: "valuation", num: "II", name: "Valuation", state: "sample" },
  { id: "comps", num: "III", name: "Comps", state: "sample" },
  { id: "targets", num: "IV", name: "Targets", state: "sample" },
  { id: "debates", num: "V", name: "Debates", state: "sample" },
];

const FILINGS = [
  {
    form: "10-Q",
    date: "2026-10-26",
    title: "Quarterly report for the period ended September 28, 2026",
    cost: "~$0.10",
  },
  {
    form: "8-K",
    date: "2026-10-26",
    title: "Results of Operations and Financial Condition (Item 2.02)",
    cost: "~$0.05",
  },
  {
    form: "10-K",
    date: "2026-02-21",
    title: "Annual report for the fiscal year ended January 26, 2026",
    cost: "~$0.32",
  },
];

export default function TeleprompterConcept() {
  return (
    <div className="tlp-root">
      <style>{CSS}</style>

      <div className="tlp-doc">
        {/* ── slug line ─────────────────────────────────────────────────── */}
        <div className="tlp-b tlp-slug">
          <form className="tlp-slug-field" role="search">
            <label className="tlp-lab" htmlFor="tlp-q">
              Reading
            </label>
            <input
              id="tlp-q"
              className="tlp-input"
              name="q"
              type="search"
              defaultValue="NVDA"
              placeholder="ticker"
              autoComplete="off"
              spellCheck={false}
            />
          </form>
          <p className="tlp-hint">Press / to read another name.</p>
        </div>

        {/* ── title page ────────────────────────────────────────────────── */}
        <header className="tlp-b">
          <h1 className="tlp-title">
            <span className="tlp-ticker">NVDA</span>
            <span className="tlp-name">NVIDIA Corporation</span>
          </h1>
          <p className="tlp-imprint">
            Semiconductors &amp; Related Devices · Nasdaq · CIK 1045810 · fiscal year end
            01/26
          </p>
        </header>

        {/* ── contents: fixed into the left margin above 1300 ───────────── */}
        <nav className="tlp-toc" aria-label="Contents">
          <p className="tlp-toc-head">
            <a className="tlp-here" href="/" aria-current="page">
              Securities
            </a>
          </p>
          <ol>
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  aria-current={s.state === "live" ? "true" : undefined}
                >
                  <span className="tlp-toc-label">
                    {s.num}. {s.name}
                  </span>
                  <span className="tlp-toc-state">{s.state}</span>
                </a>
              </li>
            ))}
          </ol>
          <p className="tlp-pace">
            A full pass, start to finish, runs about four minutes. Nothing here can be
            traded.
          </p>
        </nav>

        {/* ── price ─────────────────────────────────────────────────────── */}
        <div className="tlp-p tlp-pad">
          <div className="tlp-prose">
            <p className="tlp-lede">
              NVIDIA last changed hands at{" "}
              <span className="tlp-f tlp-f-lead">$184.92</span>
              <sup className="tlp-cite" aria-hidden="true">
                a
              </sup>{" "}
              a share, <span className="tlp-f">+1.34%</span> on the day. After the bell it
              is bid <span className="tlp-f">$186.10</span>,{" "}
              <span className="tlp-f">+0.64%</span>
              <sup className="tlp-cite" aria-hidden="true">
                b
              </sup>{" "}
              — a thin tape, and not a price anyone has to act on.
            </p>
          </div>
          <div className="tlp-notes">
            <p className="tlp-note">
              <span className="tlp-nm" aria-hidden="true">
                a
              </span>
              <b>Live.</b> 3:58pm ET · consolidated tape, 15 min delayed.
            </p>
            <p className="tlp-note">
              <span className="tlp-nm" aria-hidden="true">
                b
              </span>
              <b>Live.</b> After hours, same tape. Never promoted above the close.
            </p>
          </div>
        </div>

        {/* ── range, volume, market cap ─────────────────────────────────── */}
        <div className="tlp-p tlp-pad">
          <div className="tlp-prose">
            <p>
              Across the last fifty-two weeks the low was{" "}
              <span className="tlp-f">$86.62</span> and the high{" "}
              <span className="tlp-f">$212.19</span>; today&rsquo;s close sits{" "}
              <span className="tlp-f">78%</span>
              <sup className="tlp-cite" aria-hidden="true">
                c
              </sup>{" "}
              of the way up that span. Volume has run about{" "}
              <span className="tlp-f">214.3M</span> shares a day.
            </p>
            <p>
              At this price the company is worth{" "}
              <span className="tlp-f">$4.49T</span>
              <sup className="tlp-cite" aria-hidden="true">
                d
              </sup>{" "}
              — arithmetic, not opinion: the close multiplied by the{" "}
              <span className="tlp-f">24.30bn</span> shares the last quarterly report put
              on the register.
            </p>
          </div>
          <div className="tlp-notes">
            <p className="tlp-note">
              <span className="tlp-nm" aria-hidden="true">
                c
              </span>
              <b>Live.</b> Computed here from daily bars, not quoted from a vendor.
            </p>
            <p className="tlp-note">
              <span className="tlp-nm" aria-hidden="true">
                d
              </span>
              <b>Live.</b> Share count from EDGAR XBRL facts · 10-Q · 2026-10-26.
            </p>
          </div>
        </div>

        {/* ── held: the only figure about the reader's own money ────────── */}
        <div className="tlp-p tlp-pad">
          <div className="tlp-prose">
            <p>
              <span className="tlp-flag">Sample, not your money</span> — the book shows{" "}
              <span className="tlp-s">$48,210</span> in NVIDIA,{" "}
              <span className="tlp-s">12.4%</span> of it, up{" "}
              <span className="tlp-s">186.3%</span> since entry.
              <sup className="tlp-cite" aria-hidden="true">
                e
              </sup>{" "}
              Read that sentence as fiction until a brokerage is connected.
            </p>
          </div>
          <div className="tlp-notes">
            <p className="tlp-note">
              <span className="tlp-nm" aria-hidden="true">
                e
              </span>
              <b>Sample.</b> No brokerage connection exists, so the position, its value and
              its gain are all invented. Figures set in italic with a broken rule are sample
              everywhere on this page; upright figures with a solid rule are live.
            </p>
          </div>
        </div>

        {/* ── conviction slot: the unpainted initial ────────────────────── */}
        <section className="tlp-b tlp-slot" aria-labelledby="tlp-slot-h">
          <h2 className="tlp-slot-head" id="tlp-slot-h">
            No conviction attached.
          </h2>
          <p className="tlp-slot-sub">
            This space is left ruled and blank on purpose. It is where the reason you own
            this goes — and the only thing on the page that no price feed can supply.
          </p>
          <ul className="tlp-blanks">
            <li>
              <span className="tlp-lab">Conviction</span>
              <span className="tlp-blank-rule tlp-dot" aria-hidden="true" />
            </li>
            <li>
              <span className="tlp-lab">Exposure, % of book</span>
              <span className="tlp-blank-rule" aria-hidden="true" />
            </li>
            <li>
              <span className="tlp-lab">What would change your mind</span>
              <span className="tlp-blank-rule" aria-hidden="true" />
            </li>
          </ul>
          <button className="tlp-sec" type="button">
            Attach a thesis
          </button>
        </section>

        {/* ── plate ─────────────────────────────────────────────────────── */}
        <div className="tlp-b">
          <div className="tlp-ranges" role="group" aria-label="Plotted over">
            <p className="tlp-lab">Plotted over</p>
            {RANGES.map((r) => (
              <button
                key={r}
                className="tlp-range"
                type="button"
                aria-pressed={r === "6M"}
              >
                {r}
              </button>
            ))}
          </div>

          <figure className="tlp-plate" style={{ margin: 0 }}>
            <svg
              viewBox="0 0 860 300"
              role="img"
              aria-label="NVDA closing price over the last six months: a climb interrupted by one drawdown in late summer, ending at $184.92, near the top of the period."
            >
              <line
                x1="0"
                y1="58"
                x2="860"
                y2="58"
                stroke="#8c8270"
                strokeWidth="1"
                strokeDasharray="2 5"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1="0"
                y1="284"
                x2="860"
                y2="284"
                stroke="#201b15"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={PATH_6M}
                fill="none"
                stroke="#201b15"
                strokeWidth="1.5"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <circle cx="860" cy="58" r="4" fill="#201b15" />
            </svg>
            <figcaption className="tlp-caption">
              <b>Plate 1 —</b> NVDA, 6M to 18 November 2026, closing at $184.92; the dotted
              rule marks that close against the period. Consolidated tape, 15 minutes
              delayed · adjusted for splits.
            </figcaption>
          </figure>
        </div>

        {/* ── how this company earns ────────────────────────────────────── */}
        <section className="tlp-b" aria-labelledby="tlp-earns-h">
          <h2 className="tlp-h2" id="tlp-earns-h">
            How this company earns
          </h2>
          <p className="tlp-earns">
            <span className="tlp-versal">NVIDIA</span> sells the accelerators that train and
            run large models, and increasingly
            the whole rack around them: networking, interconnect, and the software layer
            that makes a cluster behave like one machine. Data-center revenue is the
            business now; gaming, visualization and automotive are rounding errors beside
            it. The pricing power is CUDA — fifteen years of libraries and tooling that a
            competitor cannot ship at any price.
          </p>
        </section>

        {/* ── latest ────────────────────────────────────────────────────── */}
        <div className="tlp-b tlp-latest">
          <p className="tlp-lab">Since you last looked</p>
          <p className="tlp-headline">
            Microsoft lifts capex guidance again and names accelerator supply as the
            constraint.
          </p>
          <p className="tlp-bears">
            <span className="tlp-cdot" aria-hidden="true" />
            Bears on Compute buildout · 2h ago
          </p>
        </div>

        {/* ── I. Filings — live ─────────────────────────────────────────── */}
        <section className="tlp-b" aria-labelledby="filings">
          <h2 className="tlp-h2" id="filings">
            <span className="tlp-num" aria-hidden="true">
              I
            </span>
            Filings
            <span className="tlp-state">Live from EDGAR · newest first</span>
          </h2>
          <ul className="tlp-filings">
            {FILINGS.map((f) => (
              <li className="tlp-filing" key={f.form + f.date}>
                <p className="tlp-form">
                  {f.form}
                  <br />
                  {f.date}
                </p>
                <h3>{f.title}</h3>
                <div className="tlp-acts">
                  <button className="tlp-btn" type="button">
                    Biggest takeaways
                  </button>
                  <a
                    className="tlp-sec"
                    href="https://www.sec.gov/edgar/browse/?CIK=1045810"
                    rel="noreferrer"
                  >
                    Open on EDGAR
                  </a>
                  <span className="tlp-cost">{f.cost} of model time</span>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* ── II–V. the sample sections ─────────────────────────────────── */}
        <section className="tlp-b" aria-labelledby="valuation">
          <h2 className="tlp-h2" id="valuation">
            <span className="tlp-num" aria-hidden="true">
              II
            </span>
            Valuation
            <span className="tlp-state">Sample — nothing computed yet</span>
          </h2>
          <p className="tlp-stub">
            Sample. It would hold a reverse-DCF: the growth and the margin that $184.92
            already assumes, and how long either has to hold. Until it is computed, there is
            nothing here to read.
          </p>
        </section>

        <section className="tlp-b" aria-labelledby="comps">
          <h2 className="tlp-h2" id="comps">
            <span className="tlp-num" aria-hidden="true">
              III
            </span>
            Comps
            <span className="tlp-state">Sample — every multiple invented</span>
          </h2>
          <p className="tlp-stub">
            Sample. Every multiple would be invented, NVIDIA&rsquo;s own row included, so its
            market cap here can disagree with the $4.49T above. The figure above is the real
            one.
          </p>
        </section>

        <section className="tlp-b" aria-labelledby="targets">
          <h2 className="tlp-h2" id="targets">
            <span className="tlp-num" aria-hidden="true">
              IV
            </span>
            Targets
            <span className="tlp-state">Sample — may never ship</span>
          </h2>
          <p className="tlp-stub">
            Sample. Sell-side price targets are licensed data and there is no licence here.
            This section ships real or it does not ship.
          </p>
        </section>

        <section className="tlp-b" aria-labelledby="debates">
          <h2 className="tlp-h2" id="debates">
            <span className="tlp-num" aria-hidden="true">
              V
            </span>
            Debates
            <span className="tlp-state">Sample — written, not sourced</span>
          </h2>
          <p className="tlp-stub">
            Sample. Three standing arguments — compute buildout, custom silicon, the memory
            bottleneck — each with where it stands, why it moves price, and what to watch.
          </p>
        </section>

        {/* ── colophon ──────────────────────────────────────────────────── */}
        <footer className="tlp-b tlp-colophon">
          <p>
            <b>On the figures —</b> live figures are set upright in mono with a solid rule
            beneath and a letter keyed to a note in the margin. Sample figures are set in
            italic with a broken rule and say so in the sentence. No figure appears on this
            page without its source, and no sample figure is ever dressed as a live one.
          </p>
          <p>
            <b>Colophon —</b> Securities · Conviction · read 18 November 2026. Set in
            Georgia at 19 on 33, one column, roughly 64 characters. It reads; it never
            trades.
          </p>
        </footer>
      </div>
    </div>
  );
}
