/* Design lab · concept 10 · BLUEPRINT
 *
 * Direction: an architectural working drawing sheet. Mood: exacting, cool, surveyed.
 * The conventions of a drafting sheet are doing structural work, not decoration:
 *
 *   - the 52-week range is a real dimension line (witness lines, arrowheads whose
 *     tips touch the extension lines, the value set in a break in the line) with the
 *     last price as a running sub-dimension at 78% of the span;
 *   - every pinned figure is a numbered callout tag on the drawing whose authority is
 *     resolved in a FIGURE SCHEDULE — a drawing already solves per-figure provenance;
 *   - the title block, bottom right as convention demands, holds the sources, the
 *     as-of stamps and a real revision register naming every provisional figure;
 *   - the empty conviction slot is a RESERVED VOID: dashed boundary, diagonal void
 *     lines, sub-slots dimensioned so the shape of the filled version is visible
 *     without a single invented number;
 *   - three line weights, each meaning something. No fills except one: the poché of
 *     the primary action, declared in the legend.
 *
 * Colour: cyanotype inversion — deep blue-black ground, pale drafting lines. The one
 * accent (amber) is reserved for provisional values and is always paired with the
 * word SAMPLE, never carried by hue alone. Direction of change is carried by the sign.
 * Motion is linear easing only: a pen plotter moves at a constant speed.
 */

export const metadata = { title: "Blueprint · Design lab" };

const COLS = ["A", "B", "C", "D", "E", "F"];
const ROWS = ["1", "2", "3", "4", "5", "6", "7", "8"];

/* price gridlines: [y in the viewBox, the price it stands for] */
const GRID: Array<[number, string]> = [
  [180, "120"],
  [140, "140"],
  [100, "160"],
  [60, "180"],
];

/* 6M daily close, plotted. y = 220 - (price - 100) * 2 */
const PATH_6M =
  "60,184 91,178 122,186 152,172 183,162 214,154 245,160 276,144 306,136 337,142 " +
  "368,126 399,116 430,122 460,134 491,148 522,138 553,120 584,104 614,94 645,102 " +
  "676,84 707,70 738,78 768,62 799,56 830,50";

const VOL_X = [
  60, 91, 122, 152, 183, 214, 245, 276, 306, 337, 368, 399, 430, 460, 491, 522, 553, 584, 614,
  645, 676, 707, 738, 768, 799, 830,
];
const VOL_H = [
  18, 22, 14, 26, 30, 20, 16, 24, 34, 19, 21, 28, 17, 23, 31, 15, 25, 29, 20, 18, 27, 33, 22,
  26, 30, 36,
];

/* 45° poché hatch, clipped to the measured span below the last price */
const HATCH_WIDE = Array.from({ length: 56 }, (_, i) => 62 + i * 14)
  .map((x) => `M${x} 76 L${x + 24} 52`)
  .join(" ");
const HATCH_NARROW = Array.from({ length: 28 }, (_, i) => 4 + i * 10)
  .map((x) => `M${x} 42 L${x + 16} 26`)
  .join(" ");

/* Flat-top hexagon callout tag */
function hex(cx: number, cy: number, r: number) {
  const h = r * 0.866;
  return [
    `${cx - r},${cy}`,
    `${cx - r / 2},${cy - h}`,
    `${cx + r / 2},${cy - h}`,
    `${cx + r},${cy}`,
    `${cx + r / 2},${cy + h}`,
    `${cx - r / 2},${cy + h}`,
  ].join(" ");
}

function Tag({ n, provisional = false }: { n: string; provisional?: boolean }) {
  return (
    <svg
      className={provisional ? "bpr-tagsvg bpr-tagsvg-prov" : "bpr-tagsvg"}
      viewBox="0 0 28 26"
      width="28"
      height="26"
      aria-hidden="true"
      focusable="false"
    >
      <polygon className="bpr-tagline" points={hex(14, 13, 12)} />
      <text className="bpr-tagnum" x="14" y="17" textAnchor="middle">
        {n}
      </text>
    </svg>
  );
}

const SHEETS = [
  { n: "01", label: "Securities", href: "/securities", current: true },
  { n: "02", label: "Portfolio", href: "/", current: false },
  { n: "03", label: "Convictions", href: "/convictions", current: false },
  { n: "04", label: "News", href: "/news", current: false },
  { n: "05", label: "Emerging tech", href: "/emerging", current: false },
];

const RANGES = ["1D", "5D", "1M", "6M", "YTD", "5Y", "Total"];

const TABS = [
  { label: "Valuation", live: false },
  { label: "Comps", live: false },
  { label: "Targets", live: false },
  { label: "Filings", live: true },
  { label: "Debates", live: false },
];

const FILINGS = [
  {
    form: "10-Q",
    date: "2026-10-26",
    title: "Quarterly report for the period ended September 28, 2026",
    cost: "~$0.10",
    latest: true,
  },
  {
    form: "8-K",
    date: "2026-10-26",
    title: "Results of Operations and Financial Condition (Item 2.02)",
    cost: "~$0.05",
    latest: false,
  },
  {
    form: "10-K",
    date: "2026-02-21",
    title: "Annual report for the fiscal year ended January 26, 2026",
    cost: "~$0.32",
    latest: false,
  },
];

export default function BlueprintConcept() {
  return (
    <div className="bpr-root">
      <style>{`
.bpr-root{
  position:fixed; inset:0; overflow:auto; z-index:50;
  --bg:#050d15;          /* drafting table */
  --sheet:#0a1620;       /* the sheet */
  --o:#dbe9f3;           /* object line, 1.3px — the figure itself */
  --d:#8fb0c4;           /* dimension line, 0.9px — a measured span */
  --c:rgba(143,176,196,.30); /* construction line, 0.6px — scale and grid */
  --edge:#5f8296;        /* control + block borders, 4.4:1 on the sheet */
  --txt:#c9dde8;         /* body, 13.1:1 */
  --mut:#8fb0c4;         /* provenance, 8.1:1 */
  --faint:#7593a6;       /* sheet furniture, 5.6:1 */
  --amber:#f0a830;       /* provisional only, 9.0:1 — always with the word */
  --ink:#071018;         /* on poché */
  --mono:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace;
  background:var(--bg); color:var(--txt); color-scheme:dark;
  font-family:var(--mono); font-variant-numeric:tabular-nums;
  font-size:13px; line-height:1.55; letter-spacing:.01em;
  padding:18px; -webkit-font-smoothing:antialiased;
}
.bpr-root *{box-sizing:border-box}
.bpr-root p,.bpr-root h1,.bpr-root h2,.bpr-root h3,.bpr-root ul,.bpr-root ol,.bpr-root dl,
.bpr-root dd,.bpr-root figure,.bpr-root figcaption{margin:0;padding:0;max-width:none}
.bpr-root ul,.bpr-root ol{list-style:none}
.bpr-root a{color:var(--txt);text-decoration:none}
.bpr-root a:hover{color:var(--o);text-decoration:none}
.bpr-root button{font-family:inherit;font-size:inherit;border-radius:0;cursor:pointer}
.bpr-root table{width:100%;min-width:0;border-collapse:collapse}
.bpr-root th,.bpr-root td{text-align:left;padding:0;white-space:normal;border:0}
.bpr-root a:focus-visible,.bpr-root button:focus-visible,.bpr-root input:focus-visible{
  outline:2px solid var(--o); outline-offset:3px; border-radius:0;
}
.bpr-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}

/* ---------------------------------------------------------------- the sheet */
.bpr-sheet{background:var(--sheet);border:1.3px solid var(--o);max-width:1600px;margin:0 auto}
.bpr-mid{display:flex;align-items:stretch}

/* grid reference frame — every element on the sheet is addressable */
.bpr-rulerh{display:flex;border-bottom:.6px solid var(--c);height:18px}
.bpr-rulerh.bpr-bot{border-bottom:0;border-top:.6px solid var(--c)}
.bpr-rulerh span{flex:1;display:flex;align-items:center;justify-content:center;
  font-size:9px;letter-spacing:.3em;color:var(--faint);border-right:.6px solid var(--c)}
.bpr-rulerh span:last-child{border-right:0}
.bpr-rulerv{width:20px;flex:none;display:flex;flex-direction:column;border-right:.6px solid var(--c)}
.bpr-rulerv.bpr-rt{border-right:0;border-left:.6px solid var(--c)}
.bpr-rulerv span{flex:1;display:flex;align-items:center;justify-content:center;
  font-size:9px;color:var(--faint);border-bottom:.6px solid var(--c)}
.bpr-rulerv span:last-child{border-bottom:0}

.bpr-field{flex:1;min-width:0;padding:14px}

/* sheet index strip: the five sheets, and the find box */
.bpr-strip{display:flex;flex-wrap:wrap;align-items:flex-end;gap:18px 26px;
  padding-bottom:12px;border-bottom:.9px solid var(--d)}
.bpr-index{display:flex;flex-wrap:wrap;gap:0;flex:1 1 420px;min-width:0}
.bpr-index a{display:flex;align-items:baseline;gap:7px;padding:9px 11px;min-height:44px;
  border:.6px solid transparent;transition:border-color 120ms linear,color 120ms linear}
.bpr-index a span.bpr-sn{font-size:10px;letter-spacing:.14em;color:var(--faint)}
.bpr-index a span.bpr-sl{font-size:11.5px;letter-spacing:.22em;text-transform:uppercase;color:var(--mut)}
.bpr-index a:hover{border-color:var(--edge)}
.bpr-index a:hover span.bpr-sl{color:var(--o)}
.bpr-index a[aria-current="page"]{border:1.3px solid var(--o)}
.bpr-index a[aria-current="page"] span.bpr-sl{color:var(--o)}
.bpr-index a[aria-current="page"] span.bpr-sn{color:var(--o)}

.bpr-find{display:flex;align-items:center;gap:10px;flex:0 1 300px}
.bpr-find label{font-size:9.5px;letter-spacing:.26em;text-transform:uppercase;color:var(--faint);
  white-space:nowrap}
.bpr-find input{flex:1;min-width:0;width:auto;height:44px;background:transparent;color:var(--o);
  border:.9px solid var(--edge);border-radius:0;font-family:var(--mono);font-size:15px;
  letter-spacing:.18em;padding:0 12px;transition:border-color 120ms linear}
.bpr-find input:hover{border-color:var(--d)}

/* ------------------------------------------------------------- block system */
.bpr-grid{display:grid;grid-template-columns:repeat(12,1fr);gap:26px 22px;padding-top:22px}
.bpr-b{border:.6px solid var(--edge);padding:0;min-width:0}
.bpr-b.bpr-heavy{border-color:var(--d)}
.bpr-bh{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 14px;
  padding:8px 13px;border-bottom:.9px solid var(--d)}
.bpr-bl{font-size:9.5px;letter-spacing:.3em;text-transform:uppercase;color:var(--faint)}
.bpr-ref{font-size:9.5px;letter-spacing:.2em;color:var(--faint);border:.6px solid var(--c);padding:1px 5px}
.bpr-bb{padding:14px 13px}

.bpr-h2{font-size:14px;font-weight:400;letter-spacing:.24em;text-transform:uppercase;color:var(--o)}
.bpr-h2 em{font-style:normal;color:var(--faint);letter-spacing:.2em}

/* ------------------------------------------------------------- title zone A2 */
.bpr-t1{grid-column:span 7}
.bpr-id h1{font-size:46px;line-height:1;letter-spacing:.14em;font-weight:400;color:var(--o)}
.bpr-idline{font-size:11px;letter-spacing:.11em;color:var(--mut);margin-top:12px}
.bpr-idline b{font-weight:400;color:var(--txt)}
.bpr-prule{border:0;border-top:1.3px solid var(--o);margin:16px 0 14px}
.bpr-price{display:flex;align-items:flex-start;gap:14px}
.bpr-price .bpr-tagsvg{margin-top:12px;flex:none}
.bpr-pnum{font-size:44px;line-height:1;letter-spacing:-.01em;color:var(--o)}
.bpr-pv{font-size:11.5px;color:var(--mut);margin-top:11px;letter-spacing:.04em}
.bpr-pv2{font-size:11px;color:var(--faint);margin-top:4px;letter-spacing:.04em}
.bpr-live{color:var(--txt);letter-spacing:.2em;font-size:9.5px}

/* --------------------------------------------------- reserved void (D2) */
.bpr-t2{grid-column:span 5}
.bpr-void{border:.9px dashed var(--edge);padding:13px}
.bpr-voidt{font-size:9.5px;letter-spacing:.3em;text-transform:uppercase;color:var(--amber)}
.bpr-voidsay{font-size:15px;letter-spacing:.06em;color:var(--o);margin-top:10px}
.bpr-slots{margin-top:14px;display:flex;flex-direction:column;gap:9px}
.bpr-slot{display:flex;align-items:stretch;gap:11px}
.bpr-slotk{flex:none;width:18px;font-size:10px;letter-spacing:.1em;color:var(--faint);
  border:.6px solid var(--c);display:flex;align-items:center;justify-content:center}
.bpr-slotbox{flex:none;width:104px}
.bpr-slotbox svg{display:block;width:100%;height:auto}
.bpr-slotl{flex:1;min-width:0;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;
  color:var(--mut);align-self:center}
.bpr-voidnote{font-size:10.5px;color:var(--faint);margin-top:13px;letter-spacing:.04em}

/* ------------------------------------------------------------- plan A3 */
.bpr-t3{grid-column:span 8}
.bpr-scale{display:flex;flex-wrap:wrap;gap:0}
.bpr-scale button{min-width:52px;min-height:44px;padding:0 12px;background:transparent;
  color:var(--mut);border:0;border-right:.6px solid var(--c);border-bottom:.6px solid var(--c);
  font-size:11px;letter-spacing:.16em;text-transform:uppercase;position:relative;
  transition:color 120ms linear,background-color 120ms linear}
.bpr-scale button:hover{color:var(--o);background:rgba(219,233,243,.05)}
.bpr-scale button:active{background:rgba(219,233,243,.1)}
.bpr-scale button[aria-pressed="true"]{color:var(--o);border:1.3px solid var(--o)}
.bpr-scale button[aria-pressed="true"]::after{content:"";position:absolute;left:9px;right:9px;
  bottom:6px;height:2px;background:var(--o)}
.bpr-scale button[disabled]{color:var(--faint);opacity:.5;cursor:not-allowed}
.bpr-plotwrap{overflow:hidden;margin-top:14px}
.bpr-plot{display:block;width:100%;height:auto}
.bpr-cap{font-size:10.5px;line-height:1.65;color:var(--mut);letter-spacing:.05em;padding-top:11px;
  border-top:.6px solid var(--c);margin-top:12px;max-width:78ch}
.bpr-cap b{font-weight:400;color:var(--txt);letter-spacing:.2em;font-size:9.5px}
.bpr-cap strong{font-weight:400;color:var(--o)}

/* svg line weights — the whole hierarchy of the sheet */
.bpr-root svg *{vector-effect:non-scaling-stroke}
.bpr-o{stroke:var(--o);stroke-width:1.3;fill:none;stroke-linejoin:round}
.bpr-d{stroke:var(--d);stroke-width:.9;fill:none}
.bpr-c2{stroke:var(--c);stroke-width:.6;fill:none}
.bpr-dash{stroke-dasharray:4 5}
.bpr-fo{fill:var(--o)}
.bpr-fd{fill:var(--d)}
.bpr-vol{stroke:var(--d);stroke-width:7;opacity:.5}
.bpr-st{fill:var(--txt);font-size:12.5px;letter-spacing:.06em}
.bpr-sm{fill:var(--mut);font-size:10.5px;letter-spacing:.2em}
.bpr-sb{fill:var(--o);font-size:16px;letter-spacing:.02em}
.bpr-shex{fill:var(--o);font-size:13px;letter-spacing:.08em}
.bpr-tagsvg{flex:none}
.bpr-tagline{stroke:var(--d);stroke-width:.9;fill:none}
.bpr-tagnum{fill:var(--txt);font-size:10.5px;letter-spacing:.06em;font-family:var(--mono)}
.bpr-tagsvg-prov .bpr-tagline{stroke:var(--amber);stroke-dasharray:3 3}
.bpr-tagsvg-prov .bpr-tagnum{fill:var(--amber)}

/* --------------------------------------------------- figure schedule E3 */
.bpr-t4{grid-column:span 4}
.bpr-sch th,.bpr-sch td{vertical-align:top;padding:9px 8px;border-bottom:.6px solid var(--c)}
.bpr-sch thead th{font-size:9px;letter-spacing:.24em;text-transform:uppercase;color:var(--faint);
  font-weight:400;border-bottom:.9px solid var(--d);padding-bottom:6px}
.bpr-sch .bpr-cg{font-size:9.5px;letter-spacing:.26em;text-transform:uppercase;color:var(--o);
  font-weight:400;padding:14px 8px 5px;border-bottom:.6px solid var(--d)}
.bpr-sch tbody:first-of-type .bpr-cg{padding-top:8px}
.bpr-ctag{width:40px}
.bpr-cval{text-align:right;white-space:nowrap}
.bpr-fname{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--txt)}
.bpr-fauth{font-size:10.5px;color:var(--mut);letter-spacing:.03em;margin-top:5px;max-width:34em}
.bpr-vnum{font-size:16px;color:var(--o)}
.bpr-vsub{font-size:10.5px;color:var(--mut);margin-top:4px}
.bpr-prov{color:var(--amber)}
.bpr-provw{color:var(--amber);letter-spacing:.2em;font-size:9.5px}

/* ------------------------------------------------------------- dim view A5 */
.bpr-t5{grid-column:span 12}
.bpr-dimwide{display:block;width:100%;height:auto}
.bpr-dimnarrow{display:none;width:100%;height:auto}

/* ------------------------------------------------------- general notes A6 */
.bpr-t6{grid-column:span 5}
.bpr-notes{display:flex;flex-direction:column;gap:14px;margin-top:16px}
.bpr-note{display:flex;gap:12px}
.bpr-nk{flex:none;font-size:10px;letter-spacing:.14em;color:var(--faint);padding-top:4px}
.bpr-np{font-size:14px;line-height:1.72;letter-spacing:.005em;color:var(--txt);max-width:62ch}

/* ------------------------------------------------------- research D6 */
.bpr-t7{grid-column:span 7}
.bpr-cloud{position:relative;padding:17px 22px;margin-bottom:20px}
.bpr-cloudsvg{position:absolute;inset:0;width:100%;height:100%}
.bpr-cloudin{position:relative}
.bpr-newsk{font-size:9.5px;letter-spacing:.26em;text-transform:uppercase;color:var(--faint)}
.bpr-newsh{font-size:14.5px;line-height:1.55;color:var(--o);margin-top:8px;max-width:62ch}
.bpr-newsb{font-size:10.5px;color:var(--mut);margin-top:8px;letter-spacing:.04em}
.bpr-newsb b{font-weight:400;color:var(--txt);letter-spacing:.14em;text-transform:uppercase;font-size:10px}
.bpr-tabs{display:flex;flex-wrap:wrap;gap:0;border-bottom:.9px solid var(--d);margin-bottom:16px}
.bpr-tabs a{display:flex;flex-direction:column;justify-content:center;gap:3px;padding:8px 12px;
  min-height:44px;border:.6px solid transparent;margin-bottom:-.9px;
  transition:border-color 120ms linear,color 120ms linear}
.bpr-tabs a span.bpr-tl{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--mut)}
.bpr-tabs a span.bpr-tf{font-size:9px;letter-spacing:.18em;color:var(--amber)}
.bpr-tabs a:hover{border-color:var(--edge)}
.bpr-tabs a:hover span.bpr-tl{color:var(--o)}
.bpr-tabs a[aria-current="page"]{border:1.3px solid var(--o);border-bottom-color:var(--sheet)}
.bpr-tabs a[aria-current="page"] span.bpr-tl{color:var(--o)}
.bpr-tabs a[aria-current="page"] span.bpr-tf{color:var(--txt);letter-spacing:.2em}
.bpr-flist{display:flex;flex-direction:column;gap:14px}
.bpr-fitem{border:.6px solid var(--c);padding:13px}
.bpr-fitem.bpr-fnew{border:1.3px solid var(--o)}
.bpr-fhead{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 14px;align-items:baseline}
.bpr-fform{font-size:11px;letter-spacing:.22em;color:var(--txt)}
.bpr-fcost{font-size:10px;letter-spacing:.14em;color:var(--mut);text-transform:uppercase}
.bpr-ftitle{font-size:14px;font-weight:400;line-height:1.5;color:var(--o);margin-top:9px;max-width:58ch}
.bpr-acts{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}
.bpr-btn{min-height:44px;padding:0 18px;display:inline-flex;align-items:center;
  font-size:11px;letter-spacing:.2em;text-transform:uppercase;
  transition:background-color 120ms linear,color 120ms linear,border-color 120ms linear}
.bpr-p{background:var(--o);color:var(--ink);border:1.3px solid var(--o)}
.bpr-p:hover{background:#fff;border-color:#fff}
.bpr-p:active{background:var(--d);border-color:var(--d)}
.bpr-p[disabled]{background:transparent;color:var(--faint);border:.9px dashed var(--edge);cursor:not-allowed}
.bpr-s{background:transparent;color:var(--txt);border:.9px solid var(--edge)}
.bpr-s:hover{border-color:var(--o);color:var(--o)}
.bpr-s:active{background:rgba(219,233,243,.1)}

/* ------------------------------------------------------- legend A8 */
.bpr-t8{grid-column:span 5}
.bpr-leg{display:flex;flex-direction:column;gap:10px}
.bpr-legr{display:flex;align-items:center;gap:13px}
.bpr-legsw{flex:none;width:54px}
.bpr-legr .bpr-tagsvg{margin-right:26px} /* so every legend text shares one left edge */
.bpr-legt{font-size:10.5px;letter-spacing:.11em;color:var(--mut)}
.bpr-legt b{font-weight:400;color:var(--txt);letter-spacing:.2em;text-transform:uppercase;font-size:10px}

/* ------------------------------------------------------- title block D8 */
.bpr-t9{grid-column:span 7}
.bpr-tb{display:grid;grid-template-columns:1fr 1fr;border-bottom:.9px solid var(--d)}
.bpr-tbc{padding:11px 13px;border-right:.6px solid var(--c);border-bottom:.6px solid var(--c)}
.bpr-tbc:nth-child(2n){border-right:0}
.bpr-tbk{font-size:9px;letter-spacing:.26em;text-transform:uppercase;color:var(--faint)}
.bpr-tbv{font-size:12px;color:var(--txt);margin-top:5px;letter-spacing:.05em}
.bpr-tbv.bpr-big{font-size:14px;letter-spacing:.14em;color:var(--o)}
.bpr-revwrap{padding:0 13px 13px}
.bpr-rev caption{text-align:left;font-size:9px;letter-spacing:.26em;text-transform:uppercase;
  color:var(--faint);padding:12px 0 8px}
.bpr-rev th,.bpr-rev td{padding:7px 10px 7px 0;border-bottom:.6px solid var(--c);vertical-align:top}
.bpr-rev thead th{font-size:9px;letter-spacing:.22em;text-transform:uppercase;color:var(--faint);
  font-weight:400;border-bottom:.9px solid var(--d)}
.bpr-rev td{font-size:10.5px;line-height:1.6;color:var(--mut);letter-spacing:.03em}
.bpr-rev td.bpr-rd{color:var(--txt);width:11%;white-space:nowrap}
.bpr-rev td.bpr-rs{white-space:nowrap;width:14%}

/* ------------------------------------------------------------- responsive */
@media (max-width:1179px){
  .bpr-t1,.bpr-t2,.bpr-t3,.bpr-t4,.bpr-t5,.bpr-t6,.bpr-t7,.bpr-t8,.bpr-t9{grid-column:span 12}
  .bpr-grid{gap:22px}
}
@media (max-width:859px){
  .bpr-root{padding:10px;font-size:13px}
  .bpr-field{padding:11px}
  .bpr-rulerv.bpr-rt{display:none}
  .bpr-rulerv{width:17px}
  .bpr-svgtext{display:none}
  .bpr-dimwide{display:none}
  .bpr-dimnarrow{display:block}
  /* the callout gutter is empty once the leaders are gone: crop it and
     give the plan back the height it loses at this width */
  .bpr-plot{width:118%}
  .bpr-vol{stroke-width:3}
  .bpr-id h1{font-size:38px}
  .bpr-pnum{font-size:38px}
  .bpr-tb{grid-template-columns:1fr}
  .bpr-tbc{border-right:0}
  .bpr-grid{gap:20px}

  /* callouts collapse to labelled rows: value and its source stay paired */
  .bpr-sch thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .bpr-sch tbody,.bpr-sch tr,.bpr-sch td,.bpr-sch th{display:block}
  .bpr-sch tr{border-bottom:.6px solid var(--c);padding:12px 0}
  .bpr-sch tr:last-child{border-bottom:0}
  .bpr-sch td,.bpr-sch th{border-bottom:0;padding:0}
  .bpr-sch .bpr-cg{padding:10px 0 4px;border-bottom:.6px solid var(--d)}
  .bpr-sch .bpr-ctag{width:auto;margin-bottom:8px}
  .bpr-sch .bpr-cval{text-align:left;margin-top:8px}
  .bpr-rev thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .bpr-rev tbody,.bpr-rev tr,.bpr-rev td{display:block}
  .bpr-rev tr{border-bottom:.6px solid var(--c);padding:10px 0}
  .bpr-rev td{border-bottom:0;padding:2px 0}
  .bpr-rev td.bpr-rd,.bpr-rev td.bpr-rs{width:auto}
  .bpr-slot{flex-wrap:wrap}
  .bpr-slotbox{width:100%;order:3}
  .bpr-slotl{flex:1 1 auto}
}
@media (max-width:420px){
  .bpr-id h1{font-size:33px;letter-spacing:.1em}
  .bpr-pnum{font-size:34px}
  .bpr-scale button{min-width:46px;padding:0 7px;font-size:10.5px}
  .bpr-index a{padding:9px 8px}
  .bpr-find{flex:1 1 100%}
  .bpr-btn{padding:0 13px;font-size:10.5px;letter-spacing:.16em}
}
@media (prefers-reduced-motion:reduce){
  .bpr-root *{transition:none!important}
}
      `}</style>

      <div className="bpr-sheet">
        {/* grid reference frame, top */}
        <div className="bpr-rulerh" aria-hidden="true">
          {COLS.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>

        <div className="bpr-mid">
          <div className="bpr-rulerv" aria-hidden="true">
            {ROWS.map((r) => (
              <span key={r}>{r}</span>
            ))}
          </div>

          <div className="bpr-field">
            {/* ------------------------------------------- sheet index + find */}
            <div className="bpr-strip">
              <nav className="bpr-index" aria-label="Sheets">
                {SHEETS.map((s) => (
                  <a key={s.n} href={s.href} aria-current={s.current ? "page" : undefined}>
                    <span className="bpr-sn">{s.n}</span>
                    <span className="bpr-sl">{s.label}</span>
                    {s.current ? <span className="bpr-sr">(current sheet)</span> : null}
                  </a>
                ))}
              </nav>
              <form className="bpr-find" action="#" role="search">
                <label htmlFor="bpr-q">Find symbol</label>
                <input id="bpr-q" type="search" name="q" defaultValue="NVDA" spellCheck={false} />
              </form>
            </div>

            <div className="bpr-grid">
              {/* ============================================ A2 · title zone */}
              <section className="bpr-b bpr-heavy bpr-t1" aria-labelledby="bpr-ident">
                <div className="bpr-bh">
                  <span className="bpr-bl">Subject of the sheet</span>
                  <span className="bpr-ref">A2</span>
                </div>
                <div className="bpr-bb bpr-id">
                  <h1 id="bpr-ident">NVDA</h1>
                  <p className="bpr-idline">
                    <b>NVIDIA Corporation</b> · Semiconductors &amp; Related Devices · Nasdaq · CIK
                    1045810 · fiscal year end 01/26
                  </p>

                  <hr className="bpr-prule" />

                  <div className="bpr-price">
                    <Tag n="01" />
                    <div>
                      <p className="bpr-pnum">$184.92</p>
                      <p className="bpr-pv">
                        <span className="bpr-live">Live —</span> +1.34% · 3:58pm ET · consolidated
                        tape, 15 min delayed
                      </p>
                      <p className="bpr-pv2">after hours $186.10 +0.64%</p>
                    </div>
                  </div>
                </div>
              </section>

              {/* ====================================== D2 · reserved void */}
              <section className="bpr-b bpr-t2" aria-labelledby="bpr-conv">
                <div className="bpr-bh">
                  <h2 className="bpr-h2" id="bpr-conv">
                    Conviction <em>· reserved</em>
                  </h2>
                  <span className="bpr-ref">D2</span>
                </div>
                <div className="bpr-bb">
                  <div className="bpr-void">
                    <p className="bpr-voidt">Void — nothing drawn here yet</p>
                    <p className="bpr-voidsay">No conviction attached.</p>

                    <div className="bpr-slots">
                      <div className="bpr-slot">
                        <span className="bpr-slotk" aria-hidden="true">
                          A
                        </span>
                        <span className="bpr-slotbox" aria-hidden="true">
                          <svg viewBox="0 0 104 30" width="104" height="30" focusable="false">
                            <rect
                              className="bpr-c2 bpr-dash"
                              x="0.5"
                              y="0.5"
                              width="103"
                              height="29"
                            />
                            <path className="bpr-c2" d="M0.5 29.5 L103.5 0.5" />
                            <circle className="bpr-c2" cx="16" cy="15" r="4.5" />
                          </svg>
                        </span>
                        <span className="bpr-slotl">Slot A — conviction dot and name</span>
                      </div>
                      <div className="bpr-slot">
                        <span className="bpr-slotk" aria-hidden="true">
                          B
                        </span>
                        <span className="bpr-slotbox" aria-hidden="true">
                          <svg viewBox="0 0 104 30" width="104" height="30" focusable="false">
                            <rect
                              className="bpr-c2 bpr-dash"
                              x="0.5"
                              y="0.5"
                              width="103"
                              height="29"
                            />
                            <path className="bpr-c2" d="M0.5 29.5 L103.5 0.5" />
                            <path className="bpr-c2" d="M12 15 H40" />
                          </svg>
                        </span>
                        <span className="bpr-slotl">Slot B — exposure, % of book</span>
                      </div>
                      <div className="bpr-slot">
                        <span className="bpr-slotk" aria-hidden="true">
                          C
                        </span>
                        <span className="bpr-slotbox" aria-hidden="true">
                          <svg viewBox="0 0 104 30" width="104" height="30" focusable="false">
                            <rect
                              className="bpr-c2 bpr-dash"
                              x="0.5"
                              y="0.5"
                              width="103"
                              height="29"
                            />
                            <path className="bpr-c2" d="M0.5 29.5 L103.5 0.5" />
                            <path className="bpr-c2" d="M12 12 H60 M12 19 H44" />
                          </svg>
                        </span>
                        <span className="bpr-slotl">
                          Slot C — what would change my mind, one line
                        </span>
                      </div>
                    </div>

                    <div className="bpr-acts">
                      <button type="button" className="bpr-btn bpr-s">
                        Attach a thesis
                      </button>
                    </div>

                    <p className="bpr-voidnote">
                      Reserved until the Convictions sheet ships. Left empty on purpose: no sample
                      thesis is drawn in a slot that will later hold a real one.
                    </p>
                  </div>
                </div>
              </section>

              {/* ============================================ A3 · plan, price */}
              <section className="bpr-b bpr-t3" aria-labelledby="bpr-plan">
                <div className="bpr-bh">
                  <h2 className="bpr-h2" id="bpr-plan">
                    Plan <em>· price, six months</em>
                  </h2>
                  <span className="bpr-ref">A3</span>
                </div>

                <div className="bpr-scale" role="group" aria-label="Scale — chart range">
                  {RANGES.map((r) => (
                    <button key={r} type="button" aria-pressed={r === "6M"}>
                      {r}
                      {r === "6M" ? <span className="bpr-sr"> (current scale)</span> : null}
                    </button>
                  ))}
                </div>

                <div className="bpr-bb">
                  <figure>
                    <div className="bpr-plotwrap">
                    <svg
                      className="bpr-plot"
                      viewBox="0 0 1000 330"
                      aria-hidden="true"
                      focusable="false"
                    >
                      {/* construction grid */}
                      {GRID.map(([y, lbl]) => (
                        <g key={lbl}>
                          <path className="bpr-c2 bpr-dash" d={`M60 ${y} H830`} />
                          <text className="bpr-sm bpr-svgtext" x="52" y={y + 4} textAnchor="end">
                            {lbl}
                          </text>
                        </g>
                      ))}

                      {/* axes */}
                      <path className="bpr-d" d="M60 220 H830" />
                      <path className="bpr-c2" d="M60 20 V220" />
                      {[60, 191, 322, 450, 578, 706, 830].map((x) => (
                        <path key={x} className="bpr-c2" d={`M${x} 220 V227`} />
                      ))}
                      <g className="bpr-svgtext">
                        <text className="bpr-sm" x="60" y="240" textAnchor="start">
                          MAY
                        </text>
                        <text className="bpr-sm" x="191" y="240" textAnchor="middle">
                          JUN
                        </text>
                        <text className="bpr-sm" x="322" y="240" textAnchor="middle">
                          JUL
                        </text>
                        <text className="bpr-sm" x="450" y="240" textAnchor="middle">
                          AUG
                        </text>
                        <text className="bpr-sm" x="578" y="240" textAnchor="middle">
                          SEP
                        </text>
                        <text className="bpr-sm" x="706" y="240" textAnchor="middle">
                          OCT
                        </text>
                        <text className="bpr-sm" x="830" y="240" textAnchor="end">
                          NOV
                        </text>
                      </g>

                      {/* the object: the plotted close */}
                      <polyline className="bpr-o" points={PATH_6M} />

                      {/* volume, drawn as a section below the plan */}
                      {VOL_X.map((x, i) => (
                        <path key={x} className="bpr-vol" d={`M${x} 300 V${300 - VOL_H[i]}`} />
                      ))}
                      <path className="bpr-d" d="M60 300 H830" />
                      <path className="bpr-d bpr-dash" d="M60 272 H830" />
                      <text className="bpr-sm bpr-svgtext" x="60" y="264">
                        AVG DAILY VOLUME
                      </text>

                      {/* callout 01 — last close */}
                      <circle className="bpr-fo" cx="830" cy="50" r="4" />
                      <g className="bpr-svgtext">
                        <path className="bpr-d" d="M836 48 L872 34 H892" />
                        <polygon className="bpr-d" points={hex(910, 34, 15)} />
                        <text className="bpr-shex" x="910" y="39" textAnchor="middle">
                          01
                        </text>

                        {/* callout 02 — market cap, fanned from the same point */}
                        <path className="bpr-d" d="M836 54 L872 96 H892" />
                        <polygon className="bpr-d" points={hex(910, 96, 15)} />
                        <text className="bpr-shex" x="910" y="101" textAnchor="middle">
                          02
                        </text>

                        {/* callout 03 — average volume */}
                        <circle className="bpr-fd" cx="760" cy="272" r="3.4" />
                        <path className="bpr-d" d="M764 270 L860 250 H892" />
                        <polygon className="bpr-d" points={hex(910, 250, 15)} />
                        <text className="bpr-shex" x="910" y="255" textAnchor="middle">
                          03
                        </text>
                      </g>
                    </svg>
                    </div>
                    <figcaption className="bpr-cap">
                      <b>Live —</b> consolidated tape, 15 minutes delayed · adjusted for splits.
                      Scale 6M, 20 May 2026 to 18 Nov 2026, daily closes plotted above daily
                      volume. The shape: a rising trend, broken by one drawdown in mid-August and a
                      shallower one in late September, with the last close{" "}
                      <strong>$184.92</strong> at the high end of the window. Callouts 01, 02 and
                      03 are resolved in the figure schedule at E3.
                    </figcaption>
                  </figure>
                </div>
              </section>

              {/* ================================== E3 · figure schedule */}
              <section className="bpr-b bpr-t4" aria-labelledby="bpr-sch">
                <div className="bpr-bh">
                  <h2 className="bpr-h2" id="bpr-sch">
                    Figure schedule
                  </h2>
                  <span className="bpr-ref">E3</span>
                </div>
                <div className="bpr-bb">
                  <table className="bpr-sch" role="table">
                    <caption className="bpr-sr">
                      Pinned figures 02 to 05, grouped by the question they answer. Figure 01, the
                      last price, is set out at A2.
                    </caption>
                    <thead role="rowgroup">
                      <tr role="row">
                        <th role="columnheader" scope="col" className="bpr-ctag">
                          Tag
                        </th>
                        <th role="columnheader" scope="col">
                          Figure and authority
                        </th>
                        <th role="columnheader" scope="col" className="bpr-cval">
                          Value
                        </th>
                      </tr>
                    </thead>

                    <tbody role="rowgroup">
                      <tr role="row">
                        <th role="columnheader" scope="colgroup" colSpan={3} className="bpr-cg">
                          How big is this business
                        </th>
                      </tr>
                      <tr role="row">
                        <td role="cell" className="bpr-ctag">
                          <Tag n="02" />
                        </td>
                        <td role="cell">
                          <p className="bpr-fname">Market cap</p>
                          <p className="bpr-fauth">
                            Live — 24.30bn shares · 10-Q · 2026-10-26, times the last price.
                          </p>
                        </td>
                        <td role="cell" className="bpr-cval">
                          <p className="bpr-vnum">$4.49T</p>
                        </td>
                      </tr>
                    </tbody>

                    <tbody role="rowgroup">
                      <tr role="row">
                        <th role="columnheader" scope="colgroup" colSpan={3} className="bpr-cg">
                          How does it trade
                        </th>
                      </tr>
                      <tr role="row">
                        <td role="cell" className="bpr-ctag">
                          <Tag n="03" />
                        </td>
                        <td role="cell">
                          <p className="bpr-fname">Avg volume</p>
                          <p className="bpr-fauth">
                            Live — computed from daily bars, consolidated tape.
                          </p>
                        </td>
                        <td role="cell" className="bpr-cval">
                          <p className="bpr-vnum">214.3M</p>
                        </td>
                      </tr>
                      <tr role="row">
                        <td role="cell" className="bpr-ctag">
                          <Tag n="04" />
                        </td>
                        <td role="cell">
                          <p className="bpr-fname">52-week range</p>
                          <p className="bpr-fauth">
                            Live — computed from daily bars. Low $86.62, high $212.19. Dimensioned
                            in full at A5.
                          </p>
                        </td>
                        <td role="cell" className="bpr-cval">
                          <p className="bpr-vnum">78%</p>
                          <p className="bpr-vsub">of range</p>
                        </td>
                      </tr>
                    </tbody>

                    <tbody role="rowgroup">
                      <tr role="row">
                        <th role="columnheader" scope="colgroup" colSpan={3} className="bpr-cg">
                          What is my stake
                        </th>
                      </tr>
                      <tr role="row">
                        <td role="cell" className="bpr-ctag">
                          <Tag n="05" provisional />
                        </td>
                        <td role="cell">
                          <p className="bpr-fname bpr-prov">Held</p>
                          <p className="bpr-fauth">
                            <span className="bpr-provw">Sample —</span> no brokerage connection, so
                            this figure is invented. Tag 05 is deliberately not placed on the
                            drawing: there is nothing to point at. Listed as revision Δ1 in the
                            title block at D8.
                          </p>
                        </td>
                        <td role="cell" className="bpr-cval">
                          <p className="bpr-vnum bpr-prov">12.4%</p>
                          <p className="bpr-vsub bpr-prov">
                            of book
                            <br />
                            $48,210 · +186.3%
                            <br />
                            sample
                          </p>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              {/* ========================================== A5 · dimension view */}
              <section className="bpr-b bpr-heavy bpr-t5" aria-labelledby="bpr-dim">
                <div className="bpr-bh">
                  <h2 className="bpr-h2" id="bpr-dim">
                    Dim 04 <em>· 52-week range</em>
                  </h2>
                  <span className="bpr-ref">A5</span>
                </div>
                <div className="bpr-bb">
                  <figure>
                    {/* wide: a full dimension assembly — overall span plus a running
                        sub-dimension to the last price */}
                    <svg
                      className="bpr-dimwide"
                      viewBox="0 0 1000 200"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <clipPath id="bprHatch">
                        <rect x="90" y="52" width="640" height="24" />
                      </clipPath>

                      {/* the measured object: the range itself */}
                      <path className="bpr-c2" d={HATCH_WIDE} clipPath="url(#bprHatch)" />
                      <path className="bpr-o" d="M90 52 H910 M90 76 H910 M90 52 V76 M910 52 V76" />

                      {/* station: the last price inside the span */}
                      <path className="bpr-o" d="M730 44 V84" />
                      <polygon className="bpr-fo" points="722,28 738,28 730,41" />
                      <text className="bpr-sb" x="730" y="20" textAnchor="middle">
                        LAST $184.92
                      </text>

                      {/* decimal scale ticks along the span */}
                      {Array.from({ length: 11 }, (_, i) => 90 + i * 82).map((x) => (
                        <path key={x} className="bpr-c2" d={`M${x} 80 V86`} />
                      ))}

                      {/* witness (extension) lines */}
                      <path className="bpr-d" d="M90 80 V174 M910 80 V174 M730 80 V132" />

                      {/* running dimension: low to last */}
                      <path className="bpr-d" d="M90 118 H345 M475 118 H730" />
                      <polygon className="bpr-fd" points="90,118 102,114.4 102,121.6" />
                      <polygon className="bpr-fd" points="730,118 718,114.4 718,121.6" />
                      <text className="bpr-st" x="410" y="122" textAnchor="middle">
                        $98.30 · 78%
                      </text>

                      {/* overall dimension: low to high */}
                      <path className="bpr-d" d="M90 160 H440 M560 160 H910" />
                      <polygon className="bpr-fd" points="90,160 102,156.4 102,163.6" />
                      <polygon className="bpr-fd" points="910,160 898,156.4 898,163.6" />
                      <text className="bpr-sm" x="500" y="148" textAnchor="middle">
                        SPAN
                      </text>
                      <text className="bpr-sb" x="500" y="166" textAnchor="middle">
                        $125.57
                      </text>

                      {/* terminal levels */}
                      <text className="bpr-st" x="90" y="192" textAnchor="start">
                        52W LOW $86.62
                      </text>
                      <text className="bpr-st" x="910" y="192" textAnchor="end">
                        52W HIGH $212.19
                      </text>

                      {/* callout 04 */}
                      <circle className="bpr-fd" cx="300" cy="52" r="3.4" />
                      <path className="bpr-d" d="M300 48 L268 28 H246" />
                      <polygon className="bpr-d" points={hex(228, 28, 15)} />
                      <text className="bpr-shex" x="228" y="33" textAnchor="middle">
                        04
                      </text>
                    </svg>

                    {/* narrow: the same dimension, surviving as a horizontal scale */}
                    <svg
                      className="bpr-dimnarrow"
                      viewBox="0 -8 330 122"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <clipPath id="bprHatchN">
                        <rect x="24" y="26" width="220" height="16" />
                      </clipPath>
                      <path className="bpr-c2" d={HATCH_NARROW} clipPath="url(#bprHatchN)" />
                      <path className="bpr-o" d="M24 26 H306 M24 42 H306 M24 26 V42 M306 26 V42" />
                      <path className="bpr-o" d="M244 20 V48" />
                      <polygon className="bpr-fo" points="238,8 250,8 244,18" />
                      <text className="bpr-st" x="244" y="6" textAnchor="middle">
                        $184.92
                      </text>
                      <path className="bpr-d" d="M24 46 V96 M306 46 V96 M244 46 V68" />
                      <path className="bpr-d" d="M24 60 H112 M158 60 H244" />
                      <polygon className="bpr-fd" points="24,60 33,57.2 33,62.8" />
                      <polygon className="bpr-fd" points="244,60 235,57.2 235,62.8" />
                      <text className="bpr-st" x="135" y="64" textAnchor="middle">
                        78%
                      </text>
                      <path className="bpr-d" d="M24 86 H126 M204 86 H306" />
                      <polygon className="bpr-fd" points="24,86 33,83.2 33,88.8" />
                      <polygon className="bpr-fd" points="306,86 297,83.2 297,88.8" />
                      <text className="bpr-st" x="165" y="90" textAnchor="middle">
                        $125.57
                      </text>
                      <text className="bpr-sm" x="24" y="108" textAnchor="start">
                        $86.62
                      </text>
                      <text className="bpr-sm" x="306" y="108" textAnchor="end">
                        $212.19
                      </text>
                    </svg>

                    <figcaption className="bpr-cap">
                      <b>Live —</b> 52-week low <strong>$86.62</strong>, 52-week high{" "}
                      <strong>$212.19</strong>, span <strong>$125.57</strong>. Last{" "}
                      <strong>$184.92</strong> stands <strong>78% of the span</strong> above the
                      low, an offset of <strong>$98.30</strong>. Average volume over the window{" "}
                      <strong>214.3M</strong>. Computed from daily bars on the consolidated tape;
                      the 45° hatch marks the part of the span below the last price.
                    </figcaption>
                  </figure>
                </div>
              </section>

              {/* ========================================== A6 · general notes */}
              <section className="bpr-b bpr-t6" aria-labelledby="bpr-earn">
                <div className="bpr-bh">
                  <span className="bpr-bl">General notes</span>
                  <span className="bpr-ref">A6</span>
                </div>
                <div className="bpr-bb">
                  <h2 className="bpr-h2" id="bpr-earn">
                    How this company earns
                  </h2>
                  <div className="bpr-notes">
                    <div className="bpr-note">
                      <span className="bpr-nk" aria-hidden="true">
                        N1
                      </span>
                      <p className="bpr-np">
                        NVIDIA sells the accelerators that train and run large models, and
                        increasingly the whole rack around them: networking, interconnect, and the
                        software layer that makes a cluster behave like one machine.
                      </p>
                    </div>
                    <div className="bpr-note">
                      <span className="bpr-nk" aria-hidden="true">
                        N2
                      </span>
                      <p className="bpr-np">
                        Data-center revenue is the business now; gaming, visualization and
                        automotive are rounding errors beside it.
                      </p>
                    </div>
                    <div className="bpr-note">
                      <span className="bpr-nk" aria-hidden="true">
                        N3
                      </span>
                      <p className="bpr-np">
                        The pricing power is CUDA — fifteen years of libraries and tooling that a
                        competitor cannot ship at any price.
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* ============================================ D6 · research */}
              <section className="bpr-b bpr-t7" aria-labelledby="bpr-res">
                <div className="bpr-bh">
                  <h2 className="bpr-h2" id="bpr-res">
                    Research <em>· filings</em>
                  </h2>
                  <span className="bpr-ref">D6</span>
                </div>
                <div className="bpr-bb">
                  {/* a revision cloud: the drafting mark for what changed since the
                      last issue of the sheet */}
                  <div className="bpr-cloud">
                    <svg
                      className="bpr-cloudsvg"
                      viewBox="0 0 400 120"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path
                        className="bpr-d"
                        d="M8 12 Q26 2 46 12 Q66 2 86 12 Q106 2 126 12 Q146 2 166 12 Q186 2 206 12
                           Q226 2 246 12 Q266 2 286 12 Q306 2 326 12 Q346 2 366 12 Q388 4 392 24
                           Q400 42 390 56 Q400 74 392 94 Q396 112 372 110 Q352 120 332 110
                           Q312 120 292 110 Q272 120 252 110 Q232 120 212 110 Q192 120 172 110
                           Q152 120 132 110 Q112 120 92 110 Q72 120 52 110 Q32 120 12 108
                           Q0 92 8 76 Q0 58 8 42 Q0 26 8 12 Z"
                      />
                    </svg>
                    <div className="bpr-cloudin">
                      <p className="bpr-newsk">Clouded — new since this sheet was last opened</p>
                      <p className="bpr-newsh">
                        Microsoft lifts capex guidance again and names accelerator supply as the
                        constraint
                      </p>
                      <p className="bpr-newsb">
                        <b>Bears on</b> Compute buildout · 2h ago
                      </p>
                    </div>
                  </div>

                  <nav className="bpr-tabs" aria-label="Research sections">
                    {TABS.map((t) => (
                      <a
                        key={t.label}
                        href="#bpr-res"
                        aria-current={t.live ? "page" : undefined}
                      >
                        <span className="bpr-tl">{t.label}</span>
                        <span className="bpr-tf">{t.live ? "Live · EDGAR" : "Sample"}</span>
                      </a>
                    ))}
                  </nav>

                  <ul className="bpr-flist">
                    {FILINGS.map((f) => (
                      <li
                        key={f.form + f.date}
                        className={f.latest ? "bpr-fitem bpr-fnew" : "bpr-fitem"}
                      >
                        <div className="bpr-fhead">
                          <span className="bpr-fform">
                            {f.form} · {f.date}
                            {f.latest ? " · latest" : ""}
                          </span>
                          <span className="bpr-fcost">Est. cost {f.cost}</span>
                        </div>
                        <h3 className="bpr-ftitle">{f.title}</h3>
                        <div className="bpr-acts">
                          <button type="button" className="bpr-btn bpr-p">
                            Biggest takeaways
                          </button>
                          <button type="button" className="bpr-btn bpr-s">
                            Open on EDGAR
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              {/* ============================================== A8 · legend */}
              <section className="bpr-b bpr-t8" aria-labelledby="bpr-leg">
                <div className="bpr-bh">
                  <h2 className="bpr-h2" id="bpr-leg">
                    Legend
                  </h2>
                  <span className="bpr-ref">A8</span>
                </div>
                <div className="bpr-bb">
                  <ul className="bpr-leg">
                    <li className="bpr-legr">
                      <svg
                        className="bpr-legsw"
                        viewBox="0 0 54 14"
                        width="54"
                        height="14"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <path className="bpr-o" d="M1 7 H53" />
                      </svg>
                      <span className="bpr-legt">
                        <b>Object 1.3</b> — the figure itself: the plotted close, the measured range
                      </span>
                    </li>
                    <li className="bpr-legr">
                      <svg
                        className="bpr-legsw"
                        viewBox="0 0 54 14"
                        width="54"
                        height="14"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <path className="bpr-d" d="M1 7 H53" />
                        <polygon className="bpr-fd" points="1,7 10,4.4 10,9.6" />
                      </svg>
                      <span className="bpr-legt">
                        <b>Dimension 0.9</b> — a measured span, and the leader lines that carry a
                        callout
                      </span>
                    </li>
                    <li className="bpr-legr">
                      <svg
                        className="bpr-legsw"
                        viewBox="0 0 54 14"
                        width="54"
                        height="14"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <path className="bpr-c2 bpr-dash" d="M1 7 H53" />
                      </svg>
                      <span className="bpr-legt">
                        <b>Construction 0.6</b> — scale, grid and the sheet frame; never a value
                      </span>
                    </li>
                    <li className="bpr-legr">
                      <svg
                        className="bpr-legsw"
                        viewBox="0 0 54 14"
                        width="54"
                        height="14"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <rect className="bpr-fo" x="1" y="1" width="52" height="12" />
                      </svg>
                      <span className="bpr-legt">
                        <b>Poché</b> — the one solid on this sheet: the action that makes something
                        that did not exist
                      </span>
                    </li>
                    <li className="bpr-legr">
                      <Tag n="04" />
                      <span className="bpr-legt">
                        <b>Tag</b> — a figure number, resolved with its authority in the schedule at
                        E3
                      </span>
                    </li>
                    <li className="bpr-legr">
                      <Tag n="05" provisional />
                      <span className="bpr-legt">
                        <b>Provisional</b> — dashed and amber, and always carrying the word{" "}
                        <span className="bpr-prov">sample</span>; registered as a revision at D8
                      </span>
                    </li>
                  </ul>
                </div>
              </section>

              {/* ============================================ D8 · title block */}
              <section className="bpr-b bpr-heavy bpr-t9" aria-labelledby="bpr-tb">
                <div className="bpr-bh">
                  <h2 className="bpr-h2" id="bpr-tb">
                    Title block <em>· sources and revisions</em>
                  </h2>
                  <span className="bpr-ref">D8</span>
                </div>

                <div className="bpr-tb">
                  <div className="bpr-tbc">
                    <p className="bpr-tbk">Project</p>
                    <p className="bpr-tbv bpr-big">Conviction — securities research</p>
                  </div>
                  <div className="bpr-tbc">
                    <p className="bpr-tbk">Sheet · scale · revision</p>
                    <p className="bpr-tbv bpr-big">01 of 05 · 6M · Rev Δ3</p>
                  </div>
                  <div className="bpr-tbc">
                    <p className="bpr-tbk">Subject</p>
                    <p className="bpr-tbv">
                      NVDA · NVIDIA Corporation · Nasdaq · CIK 1045810 · fiscal year end 01/26
                    </p>
                  </div>
                  <div className="bpr-tbc">
                    <p className="bpr-tbk">Issued</p>
                    <p className="bpr-tbv">2026-11-18 · 3:58pm ET · read-only sheet, nothing is traded here</p>
                  </div>
                  <div className="bpr-tbc">
                    <p className="bpr-tbk">Drawn from — figures 01, 03, 04</p>
                    <p className="bpr-tbv">
                      Consolidated tape, 15 minutes delayed; ranges and average volume computed from
                      daily bars
                    </p>
                  </div>
                  <div className="bpr-tbc">
                    <p className="bpr-tbk">Drawn from — figure 02, identity, filings</p>
                    <p className="bpr-tbv">
                      SEC EDGAR, CIK 1045810 · share count from the 10-Q of 2026-10-26
                    </p>
                  </div>
                  <div className="bpr-tbc">
                    <p className="bpr-tbk">Checked by</p>
                    <p className="bpr-tbv">One reader. No second opinion is drawn on this sheet.</p>
                  </div>
                  <div className="bpr-tbc">
                    <p className="bpr-tbk">Not drawn from any source — figure 05</p>
                    <p className="bpr-tbv">
                      <span className="bpr-provw">Sample.</span> No brokerage is connected, so the
                      book is invented.
                    </p>
                  </div>
                </div>

                <div className="bpr-revwrap">
                  <table className="bpr-rev" role="table">
                    <caption>Revision register — every provisional figure on this sheet</caption>
                    <thead role="rowgroup">
                      <tr role="row">
                        <th role="columnheader" scope="col">
                          Rev
                        </th>
                        <th role="columnheader" scope="col">
                          Item
                        </th>
                        <th role="columnheader" scope="col">
                          Description
                        </th>
                        <th role="columnheader" scope="col">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup">
                      <tr role="row">
                        <td role="cell" className="bpr-rd">
                          Δ1
                        </td>
                        <td role="cell" className="bpr-rd">
                          Tag 05
                        </td>
                        <td role="cell">
                          Held — 12.4% of book, $48,210, +186.3%. The only figure on this sheet
                          asserting anything about the reader&rsquo;s own money, and it is invented.
                        </td>
                        <td role="cell" className="bpr-rs bpr-provw">
                          Sample
                        </td>
                      </tr>
                      <tr role="row">
                        <td role="cell" className="bpr-rd">
                          Δ2
                        </td>
                        <td role="cell" className="bpr-rd">
                          D2
                        </td>
                        <td role="cell">
                          Conviction slot left as a reserved void. No thesis, exposure or falsifier
                          is drawn, because none exists yet.
                        </td>
                        <td role="cell" className="bpr-rs">
                          Reserved
                        </td>
                      </tr>
                      <tr role="row">
                        <td role="cell" className="bpr-rd">
                          Δ3
                        </td>
                        <td role="cell" className="bpr-rd">
                          D6
                        </td>
                        <td role="cell">
                          Research sections Valuation, Comps, Targets and Debates hold invented
                          content. Filings is the only live section.
                        </td>
                        <td role="cell" className="bpr-rs bpr-provw">
                          Sample
                        </td>
                      </tr>
                      <tr role="row">
                        <td role="cell" className="bpr-rd">
                          —
                        </td>
                        <td role="cell" className="bpr-rd">
                          Tags 01–04
                        </td>
                        <td role="cell">
                          Price, market cap, average volume and the 52-week range, each drawn from
                          the sources named above.
                        </td>
                        <td role="cell" className="bpr-rs">
                          Live
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>

          <div className="bpr-rulerv bpr-rt" aria-hidden="true">
            {ROWS.map((r) => (
              <span key={r}>{r}</span>
            ))}
          </div>
        </div>

        {/* grid reference frame, bottom */}
        <div className="bpr-rulerh bpr-bot" aria-hidden="true">
          {COLS.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
