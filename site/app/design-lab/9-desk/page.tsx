export const metadata = { title: "Desk · Design lab" };

/* ─────────────────────────────────────────────────────────────────────────────
   CONCEPT 9 — "DESK"

   Mood: warm, close, considered. A pool of lamplight on a felt desk at 11pm.
   References, all from outside interface design: the 5×3 ruled index card; the
   library catalogue card, typed, with its source written along the bottom rule;
   dark baize on a reading-room table; manila folder stock.

   Layout model: space and depth, not a grid. Cards take considered positions,
   rotate 0.5–2°, lap each other's edges, and are lit by one source above-left.
   The most recently laid-down card is on top — so the cascade's z-order grows
   downward, the way a real pile does.

   SIGNATURE: PROVENANCE IS DEPTH. The one live research card is cream stock,
   square to the viewer, with the deepest shadow. The four sample cards are
   manila, red-edged, and fanned *behind* it. Verified and unverified are
   different distances from your eye — and each still says the word.

   System. Colour roles: desk #1b211c, card stock #f5eee3 (live) / #e7dabf
   (sample), ink #2b2620, muted #5f5444, and one accent — oxide red #9e2b1f,
   spent on exactly one job: unverified. The loudest control on the page is a
   solid block of ink, because on cream card stock nothing is louder.
   Type roles: two faces. A typewriter (labels, figures, provenance) and Georgia
   (names, titles, prose at a 66ch measure). Corners 2px. No decorative
   shadows — only the honest one each card casts. Motion: 150–190ms, one easing.
   No paperclips, no coffee rings, no handwriting. The physical cues are stock
   colour, ruling, slight rotation and shadow. Everything else is typography.
   ───────────────────────────────────────────────────────────────────────────── */

const RANGES: { label: string; on?: boolean; off?: boolean }[] = [
  { label: "1D", off: true },
  { label: "5D" },
  { label: "1M" },
  { label: "6M", on: true },
  { label: "YTD" },
  { label: "5Y" },
  { label: "Total" },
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

/** The four cards filed behind the live one. Each shows everything it holds —
 *  nothing is hidden behind the card in front of it. */
const FILED_BEHIND = [
  {
    id: "dsk-valuation",
    name: "Valuation",
    line: "Multiples typed from memory. No fundamentals source attached.",
  },
  {
    id: "dsk-comps",
    name: "Comps",
    line: "Peer rows invented, this company's own row included.",
  },
  {
    id: "dsk-targets",
    name: "Targets",
    line: "Sell-side targets are licensed. Nothing here is real.",
  },
  {
    id: "dsk-debates",
    name: "Debates",
    line: "Three written arguments, none of them sourced yet.",
  },
];

/* Six months of daily closes: $129 in May, a $212.19 peak, back to $184.92.
   viewBox 0 0 760 200 — price 120 maps to y 184, price 215 to y 16. */
const LINE =
  "M0 168.1 L19.5 161 L39 164.6 L58.5 152.2 L78 145.1 L97.4 150.4 L116.9 136.3 " +
  "L136.4 129.2 L155.9 134.5 L175.4 120.3 L194.9 111.5 L214.4 116.8 L233.8 102.7 " +
  "L253.3 108 L272.8 93.9 L292.3 85 L311.8 90.3 L331.3 76.2 L350.8 67.3 L370.3 72.6 " +
  "L389.7 58.4 L409.2 49.6 L428.7 54.9 L448.2 40.8 L467.7 31.9 L487.2 37.2 " +
  "L506.7 23.1 L526.2 21.3 L545.6 31.9 L565.1 44.3 L584.6 37.2 L604.1 49.6 " +
  "L623.6 60.2 L643.1 53.1 L662.6 65.5 L682.1 76.2 L701.5 69.1 L721 62 " +
  "L740.5 72.6 L760 69.2";
const AREA = `${LINE} L760 200 L0 200 Z`;

export default function DeskConcept() {
  return (
    <div className="dsk-root">
      <style>{`
/* ── tokens ─────────────────────────────────────────────────────────────── */
.dsk-root{
  --desk:#1b211c;
  --cream:#f5eee3;
  --manila:#e7dabf;
  --ink:#2b2620;
  --muted:#5f5444;
  --red:#9e2b1f;
  --warm:#c3b8a2;
  --warm-dim:#9c9183;
  --rule:rgba(43,38,32,.16);
  --edge:rgba(43,38,32,.55);
  --mono:ui-monospace,"SF Mono",SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;
  --serif:Georgia,"Iowan Old Style",ui-serif,"Times New Roman",serif;
  /* one light source, above and to the left: every offset falls down-right */
  --lift-1:1px 1px 1px rgba(10,14,10,.26), 2px 7px 12px -4px rgba(10,14,10,.30),
           5px 20px 34px -14px rgba(10,14,10,.42);
  --lift-2:1px 1px 1px rgba(10,14,10,.30), 3px 11px 18px -6px rgba(10,14,10,.36),
           8px 32px 54px -18px rgba(10,14,10,.56);
  --ease:cubic-bezier(.2,.7,.3,1);

  position:fixed; inset:0; overflow:auto; z-index:50;
  background-color:var(--desk);
  background-image:
    radial-gradient(1150px 780px at 22% -10%, rgba(255,223,168,.17), rgba(255,223,168,0) 62%),
    radial-gradient(820px 640px at 84% 8%, rgba(255,214,150,.07), rgba(255,214,150,0) 58%);
  background-repeat:no-repeat;
  font-family:var(--serif);
  color:var(--warm);
  -webkit-font-smoothing:antialiased;
  text-rendering:optimizeLegibility;
}
.dsk-root *,.dsk-root *::before,.dsk-root *::after{box-sizing:border-box}
/* :where() keeps the reset at zero specificity, so every class rule below it
   wins without a single !important. */
.dsk-root :where(h1,h2,h3,h4,p,ul,li,form){margin:0;padding:0}
.dsk-root :where(ul){list-style:none}
.dsk-root :focus-visible{outline:2px solid var(--cream);outline-offset:3px;border-radius:2px}
.dsk-card :focus-visible,.dsk-find :focus-visible{outline:2px solid var(--ink);outline-offset:3px}

.dsk-sheet{max-width:1352px;margin:0 auto;padding:18px 16px 72px}

/* ── the card index: five sections as divider tabs in a box of cards ────── */
.dsk-head{display:flex;flex-direction:column;gap:18px;margin-bottom:26px}
.dsk-deskmark{
  font-family:var(--mono);font-size:10px;letter-spacing:.2em;text-transform:uppercase;
  color:var(--warm-dim);margin-bottom:10px
}
.dsk-tabs{display:flex;flex-wrap:wrap;gap:6px}
.dsk-tab{
  display:inline-flex;align-items:center;min-height:44px;padding:0 15px;
  font-family:var(--mono);font-size:11.5px;letter-spacing:.13em;text-transform:uppercase;
  color:var(--warm);text-decoration:none;
  background:rgba(245,238,227,.07);
  border:1px solid rgba(245,238,227,.22);border-top-width:3px;
  border-radius:3px 3px 1px 1px;
  transition:background 160ms var(--ease),transform 160ms var(--ease)
}
.dsk-tab:hover{background:rgba(245,238,227,.15);color:#efe6d8}
.dsk-tab:active{transform:translateY(1px)}
.dsk-tab--on{
  background:var(--cream);color:var(--ink);font-weight:600;
  border-color:var(--cream);border-top-color:var(--ink);
  box-shadow:var(--lift-1)
}
.dsk-tab--on:hover{background:#fdf7ee;color:var(--ink)}

/* the search slip */
.dsk-find{
  align-self:flex-start;background:var(--cream);color:var(--ink);
  padding:9px 14px 10px;border-radius:2px;border-top:3px solid var(--ink);
  box-shadow:var(--lift-1);transform:rotate(-.8deg)
}
.dsk-find label{
  display:block;font-family:var(--mono);font-size:9.5px;letter-spacing:.2em;
  text-transform:uppercase;color:var(--muted);margin-bottom:3px
}
.dsk-find input{
  font-family:var(--mono);font-size:17px;letter-spacing:.06em;color:var(--ink);
  background:transparent;border:0;border-bottom:1px solid var(--edge);
  width:132px;min-height:31px;padding:0 2px 2px;appearance:none;border-radius:0
}

/* ── the desk. At 390 this is an honest, square, unrotated single column. ── */
.dsk-desk{display:flex;flex-direction:column;gap:16px}
.dsk-col{display:contents}

/* reading order at 390 = priority order, independent of column grouping */
.dsk-id{order:1}
.dsk-conv{order:2}
.dsk-chart{order:3}
.dsk-range52{order:4}
.dsk-cap{order:5}
.dsk-held{order:6}
.dsk-earns{order:7}
.dsk-slip{order:8}
.dsk-research{order:9}

/* ── card stock ─────────────────────────────────────────────────────────── */
.dsk-card{
  position:relative;min-width:0;
  background-color:var(--cream);color:var(--ink);
  border-radius:2px;border-top:3px solid var(--ink);
  padding:17px 20px 15px;
  box-shadow:var(--lift-1), inset 1px 0 0 rgba(255,255,255,.45);
  transition:transform 190ms var(--ease),box-shadow 190ms var(--ease)
}
.dsk-card:focus-within{box-shadow:var(--lift-2), inset 1px 0 0 rgba(255,255,255,.45)}
/* manila stock and an oxide-red rule: everything on it is unverified */
.dsk-card--sample{background-color:var(--manila);border-top-color:var(--red)}

/* the typed label at the head of every card */
.dsk-lab{
  font-family:var(--mono);font-size:10px;letter-spacing:.19em;text-transform:uppercase;
  color:var(--muted);font-weight:400
}
.dsk-lab--red{color:var(--red)}
/* the printed title */
.dsk-title{
  font-family:var(--serif);font-size:20px;line-height:1.2;font-weight:400;
  letter-spacing:-.01em;margin-top:7px
}
/* provenance along the bottom rule, where you would write the source */
.dsk-src{
  margin-top:14px;padding-top:8px;border-top:1px solid var(--rule);
  font-family:var(--mono);font-size:10px;line-height:1.65;letter-spacing:.05em;
  color:var(--muted);overflow-wrap:anywhere
}
.dsk-src--red{color:var(--red)}

.dsk-fig{
  font-family:var(--mono);font-size:27px;line-height:1;letter-spacing:-.02em;
  font-weight:500;margin-top:11px
}
.dsk-fig small{
  font-family:var(--serif);font-size:14px;letter-spacing:0;color:var(--muted);font-weight:400
}
.dsk-sub{
  font-family:var(--mono);font-size:12.5px;line-height:1.5;letter-spacing:.02em;
  color:var(--muted);margin-top:7px
}

/* ── 1 · identity and last price ────────────────────────────────────────── */
.dsk-id h1{
  font-family:var(--mono);font-weight:500;font-size:clamp(46px,13vw,72px);
  line-height:.92;letter-spacing:-.025em;margin:9px 0 6px
}
.dsk-name{font-family:var(--serif);font-size:clamp(19px,4.6vw,23px);line-height:1.25}
.dsk-meta{
  font-family:var(--mono);font-size:10.5px;line-height:1.75;letter-spacing:.05em;
  color:var(--muted);margin-top:8px
}
.dsk-hr{height:1px;background:var(--rule);margin:17px 0 15px;border:0}
.dsk-price{
  font-family:var(--mono);font-weight:500;font-size:clamp(34px,8.4vw,44px);
  line-height:1;letter-spacing:-.03em
}
.dsk-prov{
  font-family:var(--mono);font-size:11.5px;line-height:1.6;letter-spacing:.03em;
  color:var(--muted);margin-top:9px
}
.dsk-prov b{color:var(--ink);font-weight:500}
.dsk-prov--quiet{font-size:10.5px;margin-top:4px}

/* ── 2 · the blank conviction card: ruled, margin-ruled, waiting ────────── */
.dsk-blank{padding-left:40px}
.dsk-blank::before{
  content:"";position:absolute;left:26px;top:0;bottom:0;width:1px;
  background:rgba(43,38,32,.3)
}
.dsk-ruled{
  background-image:repeating-linear-gradient(to bottom,
    rgba(43,38,32,0) 0 25px, rgba(43,38,32,.1) 25px 26px);
  background-position:0 58px
}
.dsk-slots{margin-top:15px;display:flex;flex-direction:column;gap:11px}
.dsk-slot{display:flex;align-items:baseline;gap:9px}
.dsk-slot-dot{
  flex:0 0 auto;width:10px;height:10px;border-radius:50%;
  border:1px solid var(--edge);transform:translateY(-1px)
}
.dsk-slot-lab{
  flex:0 0 auto;font-family:var(--mono);font-size:10px;letter-spacing:.14em;
  text-transform:uppercase;color:var(--muted)
}
.dsk-slot-lead{flex:1 1 auto;min-width:20px;border-bottom:1px dotted rgba(43,38,32,.42)}
.dsk-attach{margin-top:17px}

/* ── 3 · the chart, fine-lined and modest ───────────────────────────────── */
.dsk-ranges{display:flex;flex-wrap:wrap;gap:2px;margin:12px 0 4px}
.dsk-range{
  min-height:44px;min-width:44px;padding:0 10px;
  font-family:var(--mono);font-size:12px;letter-spacing:.06em;
  color:var(--muted);background:transparent;border:0;
  border-bottom:2px solid transparent;border-radius:2px 2px 0 0;cursor:pointer;
  transition:color 150ms var(--ease),background 150ms var(--ease)
}
.dsk-range:hover{color:var(--ink);background:rgba(43,38,32,.06)}
.dsk-range:active{background:rgba(43,38,32,.13)}
.dsk-range[aria-pressed="true"]{color:var(--ink);font-weight:600;border-bottom-color:var(--ink)}
.dsk-root button:disabled,.dsk-root [aria-disabled="true"]{
  color:var(--muted);opacity:.75;cursor:not-allowed;text-decoration:line-through
}
.dsk-root button:disabled:hover{background:transparent;color:var(--muted)}
.dsk-plot{display:block;width:100%;height:clamp(152px,34vw,212px)}
.dsk-plotrow{
  display:flex;justify-content:space-between;align-items:baseline;gap:12px;
  font-family:var(--mono);font-size:10.5px;letter-spacing:.05em;color:var(--muted);
  margin-top:7px
}
.dsk-plotrow b{color:var(--ink);font-weight:500;font-size:12px}

/* ── 4 · the 52-week range ──────────────────────────────────────────────── */
.dsk-track{
  position:relative;height:9px;margin:17px 0 11px;
  border-bottom:1px solid rgba(43,38,32,.35)
}
.dsk-track-fill{position:absolute;left:0;bottom:-1px;width:78%;height:2px;background:var(--ink)}
.dsk-track-mark{position:absolute;left:78%;bottom:-4px;width:2px;height:13px;background:var(--ink)}
.dsk-ends{
  display:flex;justify-content:space-between;gap:12px;
  font-family:var(--mono);font-size:12.5px;letter-spacing:.03em;color:var(--ink)
}
.dsk-ends-hi{text-align:right}
.dsk-ends span{
  display:block;color:var(--muted);letter-spacing:.15em;font-size:9.5px;
  text-transform:uppercase;margin-bottom:2px
}

/* ── 5 · the stamp on the Held card ─────────────────────────────────────── */
.dsk-stamp{
  display:inline-block;margin-top:14px;padding:5px 8px 4px;
  border:1px solid var(--red);border-radius:1px;
  font-family:var(--mono);font-size:10px;letter-spacing:.17em;text-transform:uppercase;
  color:var(--red)
}

/* ── 6 · prose. Its card is as wide as the measure, and no wider. ───────── */
.dsk-prose{
  font-family:var(--serif);font-size:16.5px;line-height:26px;color:var(--ink);
  max-width:66ch;margin-top:12px
}

/* ── 7 · research: one live card forward, four sample cards fanned behind ─ */
.dsk-research{min-width:0}
/* at 390 the stack is just a list, spaced like the rest of the desk */
.dsk-research > * + *{margin-top:16px}
.dsk-rnav{display:flex;flex-wrap:wrap;gap:2px}
.dsk-rlink{
  display:inline-flex;align-items:center;min-height:44px;padding:0 11px;
  font-family:var(--mono);font-size:11.5px;letter-spacing:.11em;text-transform:uppercase;
  color:var(--warm-dim);text-decoration:none;
  border-bottom:2px solid transparent;border-radius:2px 2px 0 0;
  transition:color 150ms var(--ease),background 150ms var(--ease)
}
.dsk-rlink:hover{color:var(--cream);background:rgba(245,238,227,.09)}
.dsk-rlink:active{background:rgba(245,238,227,.16)}
.dsk-rlink[aria-current="page"]{color:var(--cream);font-weight:600;border-bottom-color:var(--cream)}
.dsk-front{border-top-width:4px;box-shadow:var(--lift-2), inset 1px 0 0 rgba(255,255,255,.5)}
.dsk-filing{border-top:1px solid var(--rule);padding-top:16px;margin-top:16px}
.dsk-filing:first-of-type{border-top:0;padding-top:0;margin-top:14px}
.dsk-fhead{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;justify-content:space-between}
.dsk-fcost{font-family:var(--mono);font-size:11px;letter-spacing:.05em;color:var(--muted)}
.dsk-fname{
  font-family:var(--serif);font-size:16px;line-height:1.35;font-weight:400;
  margin-top:6px;max-width:58ch
}
.dsk-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.dsk-btn{
  display:inline-flex;align-items:center;justify-content:center;
  min-height:44px;padding:0 17px;border-radius:2px;cursor:pointer;text-decoration:none;
  font-family:var(--mono);font-size:11.5px;letter-spacing:.11em;text-transform:uppercase;
  transition:transform 150ms var(--ease),box-shadow 150ms var(--ease),background 150ms var(--ease)
}
/* the one loud control on the desk: a solid block of ink */
.dsk-btn--pri{
  background:var(--ink);color:var(--cream);border:1px solid var(--ink);font-weight:600;
  box-shadow:1px 2px 0 rgba(10,14,10,.22)
}
.dsk-btn--pri:hover{background:#3a332a;transform:translateY(-1px);box-shadow:1px 4px 0 rgba(10,14,10,.22)}
.dsk-btn--pri:active{background:#191610;transform:translateY(1px);box-shadow:0 0 0 rgba(10,14,10,.22)}
.dsk-btn--sec{background:transparent;color:var(--ink);border:1px solid var(--edge);font-weight:500}
.dsk-btn--sec:hover{background:rgba(43,38,32,.07);transform:translateY(-1px)}
.dsk-btn--sec:active{background:rgba(43,38,32,.14);transform:translateY(1px)}

/* a fanned card. Its content sits at the bottom, so the part tucked behind
   the card in front is blank stock and nothing readable is ever covered. */
.dsk-fan{padding:15px 20px 14px;border-left:3px solid var(--red)}
.dsk-fan-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:5px 14px}
.dsk-fan-name{font-family:var(--serif);font-size:16px;font-weight:400;line-height:1.2}
.dsk-fan-mark{
  font-family:var(--mono);font-size:10px;letter-spacing:.17em;text-transform:uppercase;
  color:var(--red)
}
.dsk-fan-line{
  font-family:var(--mono);font-size:10.5px;line-height:1.6;letter-spacing:.04em;
  color:var(--muted);flex:1 1 230px
}

/* ── 8 · the news slip ─────────────────────────────────────────────────── */
.dsk-slip{padding:14px 18px 13px}
.dsk-slip-line{font-family:var(--serif);font-size:16px;line-height:1.4;margin-top:9px;max-width:60ch}

.dsk-close{
  margin-top:34px;font-family:var(--mono);font-size:10px;line-height:1.9;
  letter-spacing:.11em;text-transform:uppercase;color:var(--warm-dim);max-width:66ch
}

/* ─────────────────────────────────────────────────────────────────────────
   ≥1080px: the desk proper. Cards rotate and lap each other.
   Two rules make every overlap safe: no lap exceeds 22px, and every card
   carries ≥28px of side padding and ≥30px of foot padding. So a lap always
   lands in another card's margin of blank stock, never on its text.
   z-order grows downward through each cascade — the last card put down is
   the one on top.
   ───────────────────────────────────────────────────────────────────────── */
@media (min-width:1080px){
  .dsk-sheet{padding:30px 48px 120px}
  .dsk-head{flex-direction:row;align-items:flex-end;justify-content:space-between;gap:40px;margin-bottom:46px}
  .dsk-find{align-self:flex-end}
  .dsk-tabs{gap:4px;border-bottom:1px solid rgba(245,238,227,.2)}
  .dsk-tab{margin-bottom:-1px}
  .dsk-tab--on{transform:translateY(-5px)}
  .dsk-tab--on:active{transform:translateY(-4px)}

  .dsk-desk{
    display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.03fr);
    column-gap:46px;row-gap:0;align-items:start
  }
  .dsk-col{display:flex;flex-direction:column;min-width:0}
  .dsk-card{padding:22px 28px 30px}

  /* left cascade: identity, then the figures stepping down and right.
     Each card's foot padding is deeper than the lap above it, so the slant a
     rotation introduces still cannot reach the provenance line underneath. */
  .dsk-id{transform:rotate(-.7deg);padding-bottom:40px;z-index:5}
  .dsk-range52{transform:rotate(1.15deg);margin:-18px 0 0;padding-bottom:38px;z-index:6}
  .dsk-cap{transform:rotate(-1deg);margin:-18px 0 0 38px;padding-bottom:36px;z-index:7}
  .dsk-held{transform:rotate(-1.6deg);margin:-16px 0 0 76px;z-index:8}
  .dsk-earns{transform:rotate(.55deg);margin:34px 0 0;z-index:9}

  /* right: the blank card slid over the identity card's edge, the chart
     beneath it, the slip tucked in, then the stack square to the viewer */
  .dsk-conv{transform:rotate(1.1deg);margin-left:-68px;z-index:12}
  .dsk-chart{transform:rotate(-.6deg);margin:-14px -14px 0 0;padding-bottom:34px;z-index:13}
  .dsk-slip{transform:rotate(1.45deg);margin:-16px 56px 0 70px;z-index:14}
  .dsk-research{margin-top:34px}
  .dsk-front{transform:rotate(0deg);z-index:40}
  .dsk-front:focus-within{transform:translateY(-4px)}

  .dsk-fan{padding:58px 28px 16px;width:calc(100% - 26px);margin-top:-42px}
  .dsk-fan1{transform:rotate(-1.4deg);margin-left:4px;z-index:24}
  .dsk-fan2{transform:rotate(-.5deg);margin-left:20px;z-index:23}
  .dsk-fan3{transform:rotate(.7deg);margin-left:8px;z-index:22}
  .dsk-fan4{transform:rotate(1.5deg);margin-left:24px;z-index:21}

  .dsk-blank{padding-left:50px}
  .dsk-blank::before{left:34px}
  .dsk-fig{font-size:31px}
  .dsk-prose{font-size:17px;line-height:27px}
}

@media (prefers-reduced-motion:reduce){
  .dsk-root *{transition:none !important}
}
`}</style>

      <div className="dsk-sheet">
        <header className="dsk-head">
          <div>
            <p className="dsk-deskmark">Conviction · card index</p>
            <nav className="dsk-tabs" aria-label="Sections">
              <a className="dsk-tab dsk-tab--on" href="/securities" aria-current="page">
                Securities
              </a>
              <a className="dsk-tab" href="/convictions">
                Convictions
              </a>
              <a className="dsk-tab" href="/news">
                News
              </a>
              <a className="dsk-tab" href="/">
                Portfolio
              </a>
              <a className="dsk-tab" href="/emerging">
                Emerging tech
              </a>
            </nav>
          </div>

          <form className="dsk-find" role="search">
            <label htmlFor="dsk-q">Pull a card</label>
            <input
              id="dsk-q"
              name="q"
              type="search"
              defaultValue="NVDA"
              autoComplete="off"
              spellCheck={false}
            />
          </form>
        </header>

        <div className="dsk-desk">
          {/* ── LEFT CASCADE ──────────────────────────────────────────────── */}
          <div className="dsk-col">
            {/* 1 · identity and last price — the largest type on the desk */}
            <section className="dsk-card dsk-id" aria-labelledby="dsk-h1">
              <p className="dsk-lab">Security · live</p>
              <h1 id="dsk-h1">NVDA</h1>
              <p className="dsk-name">NVIDIA Corporation</p>
              <p className="dsk-meta">
                Semiconductors &amp; Related Devices · Nasdaq
                <br />
                CIK 1045810 · fiscal year end 01/26
              </p>

              <hr className="dsk-hr" />

              <p className="dsk-price">$184.92</p>
              <p className="dsk-prov">
                <b>+1.34%</b> · 3:58pm ET · consolidated tape, 15 min delayed
              </p>
              <p className="dsk-prov dsk-prov--quiet">after hours $186.10 +0.64%</p>

              <p className="dsk-src">
                live · consolidated tape · identity from EDGAR filer data
              </p>
            </section>

            {/* 4 · the 52-week range */}
            <section className="dsk-card dsk-range52">
              <h2 className="dsk-lab">52-week range</h2>
              <div className="dsk-track" aria-hidden="true">
                <span className="dsk-track-fill" />
                <span className="dsk-track-mark" />
              </div>
              <div className="dsk-ends">
                <p>
                  <span>low</span>$86.62
                </p>
                <p className="dsk-ends-hi">
                  <span>high</span>$212.19
                </p>
              </div>
              <p className="dsk-sub">Last $184.92 sits at 78% of the range.</p>
              <p className="dsk-sub">Average volume 214.3M</p>
              <p className="dsk-src">live · computed from daily bars</p>
            </section>

            {/* 5 · market capitalisation */}
            <section className="dsk-card dsk-cap">
              <h2 className="dsk-lab">Market capitalisation</h2>
              <p className="dsk-fig">$4.49T</p>
              <p className="dsk-src">live · 24.30bn shares · 10-Q · 2026-10-26</p>
            </section>

            {/* 6 · the only figure here about the reader's own money — sample */}
            <section className="dsk-card dsk-card--sample dsk-held">
              <h2 className="dsk-lab dsk-lab--red">Held · sample</h2>
              <p className="dsk-fig">
                12.4% <small>of book</small>
              </p>
              <p className="dsk-sub">$48,210 · +186.3%</p>
              <p className="dsk-stamp">Sample — not your money</p>
              <p className="dsk-src dsk-src--red">
                sample · no brokerage connected; the book behind this figure is invented
              </p>
            </section>

            {/* 7 · how this company earns */}
            <section className="dsk-card dsk-earns">
              <p className="dsk-lab">The argument</p>
              <h2 className="dsk-title">How this company earns</h2>
              <p className="dsk-prose">
                NVIDIA sells the accelerators that train and run large models, and
                increasingly the whole rack around them: networking, interconnect, and the
                software layer that makes a cluster behave like one machine. Data-center
                revenue is the business now; gaming, visualization and automotive are
                rounding errors beside it. The pricing power is CUDA — fifteen years of
                libraries and tooling that a competitor cannot ship at any price.
              </p>
              <p className="dsk-src">your own note · not from a source</p>
            </section>
          </div>

          {/* ── RIGHT: the blank card, the chart, the slip, the stack ──────── */}
          <div className="dsk-col">
            {/* 2 · the vacant slot. A blank ruled card is the whole argument. */}
            <section className="dsk-card dsk-conv dsk-blank dsk-ruled">
              <p className="dsk-lab">Conviction · nothing typed yet</p>
              <h2 className="dsk-title">No conviction attached.</h2>

              <ul className="dsk-slots">
                <li className="dsk-slot">
                  <span className="dsk-slot-dot" aria-hidden="true" />
                  <span className="dsk-slot-lab">Conviction</span>
                  <span className="dsk-slot-lead" aria-hidden="true" />
                </li>
                <li className="dsk-slot">
                  <span className="dsk-slot-lab">Exposure, % of book</span>
                  <span className="dsk-slot-lead" aria-hidden="true" />
                </li>
                <li className="dsk-slot">
                  <span className="dsk-slot-lab">What would change my mind</span>
                  <span className="dsk-slot-lead" aria-hidden="true" />
                </li>
              </ul>

              <p className="dsk-attach">
                <button type="button" className="dsk-btn dsk-btn--sec">
                  Attach a thesis
                </button>
              </p>

              <p className="dsk-src">
                no source · this card is yours to type; nothing fills it but you
              </p>
            </section>

            {/* 3 · the chart */}
            <section className="dsk-card dsk-chart">
              <h2 className="dsk-lab">Price history · 6 months</h2>

              <div className="dsk-ranges" role="group" aria-label="Chart range">
                {RANGES.map((r) => (
                  <button
                    key={r.label}
                    type="button"
                    className="dsk-range"
                    aria-pressed={r.on === true}
                    disabled={r.off}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <svg
                className="dsk-plot"
                viewBox="0 0 760 200"
                preserveAspectRatio="none"
                role="img"
                aria-label="Six months of daily closes: about $129 in May, a peak of $212.19 in September, then back to $184.92."
              >
                <path d={AREA} fill="#2b2620" fillOpacity="0.055" />
                <line
                  x1="0"
                  y1="69.2"
                  x2="760"
                  y2="69.2"
                  stroke="#2b2620"
                  strokeOpacity="0.3"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
                <path
                  d={LINE}
                  fill="none"
                  stroke="#2b2620"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              <div className="dsk-plotrow">
                <p>19 May 2026</p>
                <p>
                  <b>$184.92</b> · 18 Nov 2026
                </p>
              </div>

              <p className="dsk-src">
                Consolidated tape, 15 minutes delayed · adjusted for splits
                <br />
                1D is struck through: it needs intraday bars, and this source returns daily.
              </p>
            </section>

            {/* 8 · one news line, on a slip */}
            <section className="dsk-card dsk-slip">
              <h2 className="dsk-lab">Latest · one line</h2>
              <p className="dsk-slip-line">
                Microsoft lifts capex guidance again and names accelerator supply as the
                constraint
              </p>
              <p className="dsk-src">bears on Compute buildout · 2h ago</p>
            </section>

            {/* 9 · research. One card pulled forward; four filed behind it. */}
            <section className="dsk-research" aria-labelledby="dsk-research-h">
              <h2 className="dsk-deskmark" id="dsk-research-h">
                Research · five cards, one of them live
              </h2>

              <nav className="dsk-rnav" aria-label="Research sections">
                <a className="dsk-rlink" href="#dsk-valuation">
                  Valuation
                </a>
                <a className="dsk-rlink" href="#dsk-comps">
                  Comps
                </a>
                <a className="dsk-rlink" href="#dsk-targets">
                  Targets
                </a>
                <a className="dsk-rlink" href="#dsk-filings" aria-current="page">
                  Filings
                </a>
                <a className="dsk-rlink" href="#dsk-debates">
                  Debates
                </a>
              </nav>

              <div className="dsk-card dsk-front" id="dsk-filings">
                <p className="dsk-lab">Filings · live · pulled forward</p>
                <h3 className="dsk-title">Filings, newest first</h3>

                {FILINGS.map((f) => (
                  <article className="dsk-filing" key={`${f.form}-${f.date}-${f.cost}`}>
                    <div className="dsk-fhead">
                      <p className="dsk-lab">
                        {f.form} · {f.date}
                      </p>
                      <p className="dsk-fcost">est. {f.cost}</p>
                    </div>
                    <h4 className="dsk-fname">{f.title}</h4>
                    <div className="dsk-acts">
                      <button type="button" className="dsk-btn dsk-btn--pri">
                        Biggest takeaways
                      </button>
                      <a
                        className="dsk-btn dsk-btn--sec"
                        href="https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=1045810"
                      >
                        Open on EDGAR
                      </a>
                    </div>
                  </article>
                ))}

                <p className="dsk-src">
                  live · EDGAR submissions, CIK 1045810 · takeaways are written on request
                  and name the accession they read
                </p>
              </div>

              {FILED_BEHIND.map((c, i) => (
                <div
                  className={`dsk-card dsk-card--sample dsk-fan dsk-fan${i + 1}`}
                  id={c.id}
                  key={c.id}
                >
                  <div className="dsk-fan-row">
                    <h3 className="dsk-fan-name">{c.name}</h3>
                    <p className="dsk-fan-mark">sample</p>
                    <p className="dsk-fan-line">{c.line}</p>
                  </div>
                </div>
              ))}
            </section>
          </div>
        </div>

        <p className="dsk-close">
          Design lab · concept 9 · Desk. Live cards are cream stock, square to you.
          Sample cards are manila, red-edged, filed behind. Every card names its source
          along its bottom rule.
        </p>
      </div>
    </div>
  );
}
