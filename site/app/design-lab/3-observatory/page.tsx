export const metadata = { title: "Observatory · Design lab" };

/* ============================================================
   OBSERVATORY — dial geometry
   The 52-week range is a 270 degree graduated arc. Low at the
   lower-left terminus, high at the lower-right, and the last
   price as a machined indicator 78% around. The 90 degrees the
   arc leaves open at the bottom is the conviction's berth.
   ============================================================ */

const CX = 520;
const CY = 268;
const R = 190;
const A0 = -135;
const SPAN = 270;
const POS = 0.78;

type P = { x: number; y: number };
const polar = (phi: number, rad: number): P => {
  const a = (phi * Math.PI) / 180;
  return { x: CX + rad * Math.sin(a), y: CY - rad * Math.cos(a) };
};
const r1 = (v: number) => Math.round(v * 10) / 10;
const ln = (p1: P, p2: P) => ({ x1: r1(p1.x), y1: r1(p1.y), x2: r1(p2.x), y2: r1(p2.y) });
const pl = (...pts: P[]) => pts.map((p) => `${r1(p.x)},${r1(p.y)}`).join(" ");

/* 100 graduations: 1% minor, 5% medium, 10% major */
const TICKS = Array.from({ length: 101 }, (_, i) => {
  const phi = A0 + (SPAN * i) / 100;
  const major = i % 10 === 0;
  const medium = !major && i % 5 === 0;
  return {
    i,
    kind: major ? "maj" : medium ? "med" : "min",
    ...ln(polar(phi, R), polar(phi, major ? 208 : medium ? 200 : 196)),
  };
});

const ARC_S = polar(A0, R);
const ARC_E = polar(A0 + SPAN, R);
const ARC_D = `M ${r1(ARC_S.x)} ${r1(ARC_S.y)} A ${R} ${R} 0 1 1 ${r1(ARC_E.x)} ${r1(ARC_E.y)}`;

const N_PHI = A0 + SPAN * POS; /* 75.6 degrees */
const NEEDLE = ln(polar(N_PHI, 168), polar(N_PHI, 210));
const SIGHT = ln(polar(N_PHI, 96), polar(N_PHI, 166));
const SHOE = ln(polar(N_PHI - 2.4, 213), polar(N_PHI + 2.4, 213));
const CAP_L = ln(polar(A0, 182), polar(A0, 214));
const CAP_R = ln(polar(A0 + SPAN, 182), polar(A0 + SPAN, 214));

/* dog-leg leaders: radial stub, then horizontal to the station's edge */
const LEAD_MCAP = pl(polar(-80, 206), polar(-80, 258), { x: 244, y: polar(-80, 258).y });
const LEAD_HELD = pl(polar(-109, 206), polar(-109, 258), { x: 244, y: polar(-109, 258).y });
const LEAD_RANGE = pl(polar(77, 206), polar(77, 258), { x: 795.6, y: polar(77, 258).y });
const LEAD_VOL = pl(polar(96, 206), polar(96, 258), { x: 795.6, y: polar(96, 258).y });
const NODE_MCAP = polar(-80, 258);
const NODE_HELD = polar(-109, 258);
const NODE_RANGE = polar(77, 258);
const NODE_VOL = polar(96, 258);

const GRAD = [25, 50, 75].map((p) => {
  const q = polar(A0 + SPAN * (p / 100), 226);
  return { p, x: r1(q.x), y: r1(q.y) };
});

/* six-month trace, weekly closes, hand-plotted */
const TRACE =
  "M20 123.3 L56.9 118.2 L93.8 111.8 L130.8 115.6 L167.7 106.7 L204.6 100.4 " +
  "L241.5 104.2 L278.5 94 L315.4 85.1 L352.3 88.9 L389.2 96.5 L426.2 90.2 " +
  "L463.1 80 L500 73.6 L536.9 81.3 L573.8 87.6 L610.8 76.2 L647.7 66 " +
  "L684.6 58.4 L721.5 68.6 L758.5 62.2 L795.4 52 L832.3 43.1 L869.2 30.4 " +
  "L906.2 40.5 L943.1 49.5 L980 38.1";

const RANGES = ["1D", "5D", "1M", "6M", "YTD", "5Y", "Total"];
const MONTHS = ["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];

const FILINGS = [
  {
    form: "10-Q",
    filed: "2026-10-26",
    covers: "Quarterly report for the period ended September 28, 2026",
    cost: "~$0.10",
    lead: true,
  },
  {
    form: "8-K",
    filed: "2026-10-26",
    covers: "Results of Operations and Financial Condition (Item 2.02)",
    cost: "~$0.05",
    lead: false,
  },
  {
    form: "10-K",
    filed: "2026-02-21",
    covers: "Annual report for the fiscal year ended January 26, 2026",
    cost: "~$0.32",
    lead: false,
  },
];

export default function ObservatoryConcept() {
  return (
    <div className="obs-root">
      <style>{`
/* ============================================================
   OBSERVATORY
   nocturnal · machined · calm
   A sextant's graduated arc and a telescope's setting circles,
   with an observer's log book set beneath the eyepiece.
   Corners: none. Shadow: none, a line instead.
   Motion: 110ms linear detents. Nothing glows.
   ============================================================ */
.obs-root{
  --ground:#060a12;        /* night ground */
  --plate:#0a1019;         /* instrument plate */
  --sunk:#0d1521;          /* machined recess */
  --ink:#e6eff8;           /* figures, 15.9:1 */
  --body:#cfdcea;          /* prose, 14.2:1 */
  --mut:#8fa3b8;           /* labels, 7.6:1 */
  --dim:#7a8ea6;           /* provenance, 5.9:1 */
  --amber:#f0b457;         /* unverified / sample lamp, 10.7:1 */
  --accent:#49bccb;        /* the one action, 8.8:1 */
  --accent-hi:#74d8e4;
  --accent-sunk:#0d2730;
  --instr:#8fb0cb;         /* indicator, 8.7:1 */
  --instr-2:#6f8caa;       /* arc + major graduations, 5.7:1 */
  --instr-3:#4a6886;       /* minor graduations, 3.4:1 */
  --edge:#54718f;          /* control borders, 3.9:1 */
  --hair:#223348;          /* structural hairline */
  --mono:ui-monospace,"SF Mono",SFMono-Regular,Menlo,Consolas,monospace;
  --serif:Georgia,"Iowan Old Style","Times New Roman",ui-serif,serif;

  position:fixed; inset:0; overflow:auto; z-index:50;
  background:var(--ground); color:var(--ink);
  font-family:var(--mono); font-size:13px; line-height:1.45;
  -webkit-font-smoothing:antialiased;
}
.obs-root *{box-sizing:border-box;}
.obs-root :focus-visible{outline:2px solid var(--ink); outline-offset:2px;}
.obs-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;
  clip-path:inset(50%);white-space:nowrap;border:0;}

.obs-sheet{max-width:1088px;margin:0 auto;padding:0 24px;}

/* ---------- bezel: wordmark, section nav, search ---------- */
.obs-bezel{display:flex;flex-wrap:wrap;align-items:center;gap:14px 26px;
  padding:18px 0 14px;border-bottom:1px solid var(--hair);}
.obs-mark{font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:var(--ink);}
.obs-mark small{display:block;font-size:9.5px;letter-spacing:.24em;color:var(--dim);margin-top:3px;}
.obs-sections{flex:1 1 320px;min-width:0;}
.obs-sections ul{display:flex;flex-wrap:wrap;gap:2px 0;list-style:none;margin:0;padding:0;}
.obs-sections a{display:flex;align-items:center;gap:7px;min-height:44px;padding:0 13px;
  font-size:11px;letter-spacing:.17em;text-transform:uppercase;color:var(--mut);
  text-decoration:none;border-bottom:1px solid transparent;
  transition:color 110ms linear,border-color 110ms linear,background-color 110ms linear;}
.obs-sections a:hover{color:var(--ink);background:var(--plate);}
.obs-sections a[aria-current="page"]{color:var(--ink);border-bottom-color:var(--instr);}
.obs-sections a[aria-current="page"]::before{content:"";width:5px;height:5px;background:var(--instr);}
.obs-find{display:flex;align-items:stretch;border:1px solid var(--edge);background:var(--sunk);}
.obs-find label{display:flex;align-items:center;padding:0 10px;font-size:9.5px;letter-spacing:.22em;
  text-transform:uppercase;color:var(--dim);border-right:1px solid var(--hair);}
.obs-find input{width:118px;min-height:44px;padding:0 12px;border:0;background:transparent;
  color:var(--ink);font-family:var(--mono);font-size:14px;letter-spacing:.14em;}
.obs-find input:focus{outline:2px solid var(--ink);outline-offset:-2px;}

/* ---------- the instrument plate ---------- */
.obs-plate{position:relative;margin:26px 0 0;border:1px solid var(--hair);
  background:var(--plate);display:flex;flex-direction:column;gap:20px;padding:16px;}
.obs-dial{display:none;}
.obs-scale{display:block;width:100%;height:84px;}
/* reading order below 1000px: identity, price, berth, then the unrolled scale */
.obs-plate>.obs-nameplate{order:1;}
.obs-plate>.obs-core{order:2;}
.obs-plate>.obs-berth{order:3;}
.obs-plate>.obs-scale{order:4;}
.obs-plate>.obs-limits{order:5;}
.obs-plate>.obs-grp--range{order:6;}
.obs-plate>.obs-grp--scale{order:7;}
.obs-plate>.obs-grp--stake{order:8;}

.obs-nameplate{font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:var(--dim);}
.obs-nameplate span{display:block;}
.obs-nameplate span+span{margin-top:3px;color:var(--mut);}

.obs-core h1{margin:0;font-size:28px;font-weight:400;letter-spacing:.2em;color:var(--ink);}
.obs-co{margin:5px 0 0;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--mut);}
.obs-price{margin:12px 0 0;font-size:40px;line-height:1;letter-spacing:-.01em;
  font-variant-numeric:tabular-nums;color:var(--ink);}
.obs-prov{margin:9px 0 0;font-size:10.5px;letter-spacing:.04em;color:var(--dim);}
.obs-prov-2{margin:4px 0 0;font-size:10px;letter-spacing:.04em;color:var(--instr-3);}

/* groups of figures, one question each */
.obs-grp{border-left:1px solid var(--hair);padding-left:14px;}
.obs-grp-h{margin:0 0 10px;font-size:10px;font-weight:400;letter-spacing:.2em;
  text-transform:uppercase;color:var(--mut);}
.obs-s+.obs-s{margin-top:16px;}
.obs-s-lab{display:block;font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;color:var(--dim);}
.obs-s-fig{display:block;margin-top:4px;font-size:19px;line-height:1.1;
  font-variant-numeric:tabular-nums;color:var(--ink);}
.obs-s-sub{display:block;margin-top:3px;font-size:11.5px;font-variant-numeric:tabular-nums;color:var(--mut);}
.obs-s-prov{display:block;margin-top:5px;font-size:10px;letter-spacing:.03em;color:var(--dim);}
.obs-grp--stake{border-left-color:#5a4523;}
.obs-grp--stake .obs-s-fig,.obs-grp--stake .obs-s-sub{color:var(--amber);}
.obs-lamp{display:inline-flex;align-items:center;gap:6px;margin-top:6px;font-size:10px;
  letter-spacing:.18em;text-transform:uppercase;color:var(--amber);}
.obs-lamp::before{content:"";width:0;height:0;border-left:4.5px solid transparent;
  border-right:4.5px solid transparent;border-bottom:8px solid var(--amber);}
.obs-grp--stake .obs-s-prov{color:var(--amber);}

/* arc limits */
.obs-limits{display:flex;justify-content:space-between;gap:12px;}
.obs-limits b{font-weight:400;font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;
  color:var(--dim);margin-right:7px;}
.obs-limits span{font-size:14px;font-variant-numeric:tabular-nums;color:var(--ink);}

/* ---------- conviction berth: the dial's open quadrant ---------- */
.obs-berth{border:1px dashed var(--edge);padding:14px;}
.obs-berth-top{display:flex;align-items:baseline;justify-content:space-between;gap:12px;
  padding-bottom:10px;border-bottom:1px solid var(--hair);}
.obs-berth-tag{font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;color:var(--dim);}
.obs-berth-body{display:flex;flex-wrap:wrap;gap:18px 28px;padding-top:13px;}
.obs-say{flex:1 1 240px;min-width:0;}
.obs-state{margin:0;font-family:var(--serif);font-size:17px;line-height:1.3;color:var(--ink);}
.obs-slots{flex:1 1 300px;min-width:0;list-style:none;margin:0;padding:0;}
.obs-slots li{display:flex;align-items:center;gap:10px;min-height:21px;}
.obs-slots li+li{margin-top:4px;}
.obs-ring{flex:0 0 auto;width:9px;height:9px;border:1px solid var(--instr-3);border-radius:50%;}
.obs-ring--none{width:9px;height:1px;border:0;background:var(--hair);}
.obs-groove{flex:0 0 auto;height:1px;background:var(--instr-3);}
.obs-slot-lab{font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--dim);}

/* ---------- buttons ---------- */
.obs-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;
  min-height:44px;padding:0 17px;border-radius:0;font-family:var(--mono);font-size:11.5px;
  letter-spacing:.15em;text-transform:uppercase;cursor:pointer;
  transition:background-color 110ms linear,border-color 110ms linear,color 110ms linear;}
.obs-btn:active{transform:translateY(1px);}
.obs-btn:disabled{cursor:not-allowed;opacity:.45;}
.obs-btn--pri{border:1px solid var(--accent);background:var(--accent-sunk);color:var(--accent);}
.obs-btn--pri:hover{background:#133640;color:var(--accent-hi);border-color:var(--accent-hi);}
.obs-btn--lead{background:var(--accent);color:#04070d;border-color:var(--accent);}
.obs-btn--lead:hover{background:var(--accent-hi);border-color:var(--accent-hi);color:#04070d;}
.obs-btn--sec{border:1px solid var(--edge);background:transparent;color:var(--ink);}
.obs-btn--sec:hover{background:var(--sunk);border-color:var(--instr-2);}
@media (prefers-reduced-motion:reduce){.obs-root *{transition:none!important;}
  .obs-btn:active{transform:none;}}

/* ---------- strip chart: a recorder trace under the dial ---------- */
.obs-strip{margin:22px 0 0;}
.obs-keys{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px;padding:0;list-style:none;}
.obs-key{flex:1 1 auto;min-width:54px;min-height:44px;border:1px solid var(--hair);
  background:transparent;color:var(--mut);font-family:var(--mono);font-size:11.5px;
  letter-spacing:.14em;text-transform:uppercase;cursor:pointer;border-radius:0;
  display:inline-flex;align-items:center;justify-content:center;gap:7px;
  transition:background-color 110ms linear,border-color 110ms linear,color 110ms linear;}
.obs-key:hover{color:var(--ink);border-color:var(--edge);}
.obs-key:active{transform:translateY(1px);}
.obs-key[aria-pressed="true"]{background:var(--sunk);border-color:var(--instr-2);color:var(--ink);}
.obs-key[aria-pressed="true"]::before{content:"";width:5px;height:5px;background:var(--instr);}
.obs-trace{position:relative;height:178px;border:1px solid var(--hair);background:var(--plate);}
.obs-trace svg{display:block;width:100%;height:100%;}
.obs-last{position:absolute;top:8px;right:10px;font-size:10px;letter-spacing:.16em;
  text-transform:uppercase;color:var(--dim);}
.obs-last b{font-weight:400;font-variant-numeric:tabular-nums;letter-spacing:.02em;color:var(--ink);}
.obs-mon{display:flex;justify-content:space-between;padding:7px 2% 0;font-size:9.5px;
  letter-spacing:.18em;text-transform:uppercase;color:var(--dim);}
.obs-cap{margin:9px 0 0;font-size:10.5px;letter-spacing:.04em;color:var(--dim);}

/* ---------- horizon: the transition from instrument to log ---------- */
.obs-horizon{margin:40px 0 0;}
.obs-plumb{display:block;width:1px;height:38px;margin:0 auto;background:var(--hair);}
.obs-plumb-ring{display:block;width:7px;height:7px;margin:0 auto;border:1px solid var(--instr-3);
  border-radius:50%;}
.obs-horizon-rule{display:flex;align-items:center;gap:16px;margin-top:-4px;}
.obs-horizon-rule::before,.obs-horizon-rule::after{content:"";flex:1 1 auto;height:1px;
  background:var(--hair);}
.obs-horizon-lab{font-size:10px;letter-spacing:.3em;text-transform:uppercase;color:var(--mut);}

/* ---------- the log ---------- */
.obs-log{padding:30px 0 0;}
.obs-band{display:grid;gap:30px;}
.obs-band+.obs-band{margin-top:30px;padding-top:30px;border-top:1px solid var(--hair);}
.obs-h2{margin:0 0 14px;font-size:11px;font-weight:400;letter-spacing:.22em;
  text-transform:uppercase;color:var(--mut);}
.obs-earns{margin:0;max-width:62ch;font-family:var(--serif);font-size:16.5px;line-height:1.65;
  color:var(--body);}

.obs-news{margin:0;border-left:1px solid var(--hair);padding-left:14px;}
.obs-news-eyebrow{display:block;font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;
  color:var(--dim);}
.obs-news-head{display:block;margin-top:8px;font-family:var(--serif);font-size:15px;line-height:1.42;
  color:var(--body);}
.obs-news-bears{display:flex;align-items:center;gap:7px;margin-top:9px;font-size:10px;
  letter-spacing:.14em;text-transform:uppercase;color:var(--mut);}
.obs-dot{width:7px;height:7px;border-radius:50%;background:var(--instr);flex:0 0 auto;}

/* research tab index, leader-dotted like a log book's contents page */
.obs-tabs ul{list-style:none;margin:0;padding:0;border-top:1px solid var(--hair);}
.obs-tabs li{border-bottom:1px solid var(--hair);}
.obs-tabs a{display:flex;align-items:center;min-height:44px;padding:0 4px 0 0;
  text-decoration:none;color:var(--mut);font-size:11.5px;letter-spacing:.16em;
  text-transform:uppercase;transition:color 110ms linear,background-color 110ms linear;}
.obs-tabs a:hover{color:var(--ink);background:var(--plate);}
.obs-tabs a[aria-current="page"]{color:var(--ink);border-left:2px solid var(--instr);padding-left:11px;}
.obs-tab-lead{flex:1 1 auto;min-width:14px;height:0;margin:9px 10px 0;
  border-bottom:1px dotted var(--instr-3);}
.obs-tab-state{font-size:9.5px;letter-spacing:.16em;color:var(--instr);}
.obs-tab-state--smp{color:var(--amber);}
.obs-tabs-note{margin:12px 0 0;font-size:10.5px;line-height:1.5;color:var(--dim);}

/* filings register */
.obs-reg{width:100%;border-collapse:collapse;text-align:left;}
.obs-reg caption{caption-side:top;text-align:left;font-size:10.5px;line-height:1.5;
  color:var(--dim);padding-bottom:12px;}
.obs-reg th,.obs-reg td{padding:14px 14px 14px 0;vertical-align:top;border-bottom:1px solid var(--hair);}
.obs-reg thead th{padding-top:0;font-weight:400;font-size:9.5px;letter-spacing:.2em;
  text-transform:uppercase;color:var(--dim);border-bottom:1px solid var(--edge);}
.obs-reg tbody th{font-weight:400;white-space:nowrap;}
.obs-form{display:block;font-size:14px;letter-spacing:.1em;color:var(--ink);}
.obs-filed{display:block;margin-top:4px;font-size:10.5px;font-variant-numeric:tabular-nums;color:var(--dim);}
.obs-covers{font-family:var(--serif);font-size:14.5px;line-height:1.45;color:var(--body);}
.obs-cost{font-size:12.5px;font-variant-numeric:tabular-nums;color:var(--mut);white-space:nowrap;}
.obs-cost small{display:block;margin-top:4px;font-size:9.5px;letter-spacing:.16em;
  text-transform:uppercase;color:var(--dim);}
.obs-acts{display:flex;flex-wrap:wrap;gap:8px;}

.obs-foot{margin:34px 0 0;padding:16px 0 40px;border-top:1px solid var(--hair);
  font-size:10.5px;line-height:1.6;color:var(--dim);max-width:78ch;}
.obs-foot b{font-weight:400;color:var(--amber);}

/* ============================================================
   >= 1000px — the rings wrap up into the instrument face
   ============================================================ */
@media (min-width:1000px){
  .obs-plate{display:block;container-type:inline-size;aspect-ratio:1040/620;padding:0;
    overflow:visible;
    --t-lab:max(10px,1.03cqw);
    --t-cap:max(10px,1.04cqw);
    --t-fig:max(17px,2.02cqw);
    --t-price:max(36px,4.7cqw);
    --t-h1:max(21px,2.84cqw);
  }
  .obs-dial{display:block;position:absolute;inset:0;width:100%;height:100%;}
  .obs-scale{display:none;}

  .obs-plate>.obs-nameplate,
  .obs-plate>.obs-core,
  .obs-plate>.obs-grp,
  .obs-plate>.obs-limits,
  .obs-plate>.obs-berth{position:absolute;}

  .obs-nameplate{left:3.5%;top:1.6%;width:30%;font-size:var(--t-lab);}
  /* 32% keeps the plate's corners inside the dial's inner diameter */
  .obs-core{left:50%;top:43.23%;transform:translate(-50%,-50%);width:32%;text-align:center;}
  .obs-core h1{font-size:var(--t-h1);}
  .obs-co{font-size:var(--t-cap);padding-bottom:9px;border-bottom:1px solid var(--hair);}
  .obs-price{font-size:var(--t-price);margin-top:14px;}
  .obs-prov{font-size:var(--t-cap);}
  .obs-prov-2{font-size:var(--t-cap);}

  .obs-grp{width:20%;border-left:0;padding-left:0;}
  .obs-grp-h{font-size:var(--t-lab);padding-bottom:7px;}
  .obs-s-lab,.obs-slot-lab{font-size:var(--t-lab);}
  .obs-s-fig{font-size:var(--t-fig);}
  .obs-s-prov{font-size:var(--t-cap);}
  .obs-grp--range{right:3.5%;top:26%;text-align:left;border-left:1px solid var(--hair);padding-left:15px;}
  .obs-grp--scale{left:3.5%;top:24%;text-align:right;border-right:1px solid var(--hair);padding-right:15px;}
  /* Raised from 51% and narrowed from 20%: the berth is anchored at left:17%,
     so a 20%-wide station starting at 3.5% reaches 23.5% and its wrapped
     provenance line ran into the berth's dashed top edge. */
  .obs-grp--stake{left:3.5%;top:46.5%;width:17%;text-align:right;border-right:1px solid #5a4523;padding-right:15px;}
  .obs-grp--scale .obs-grp-h,.obs-grp--stake .obs-grp-h{border-bottom:1px solid var(--hair);}
  .obs-grp--range .obs-grp-h{border-bottom:1px solid var(--hair);}
  .obs-grp--stake .obs-lamp{justify-content:flex-end;}

  .obs-limits{left:35.45%;right:35.45%;top:68.4%;}
  .obs-limits b{font-size:var(--t-lab);}
  .obs-limits span{font-size:calc(var(--t-fig)*.78);}

  .obs-berth{left:17%;right:17%;bottom:2.2%;padding:13px 16px;}
  .obs-berth-body{gap:14px 30px;}
  .obs-say{flex:0 0 38%;}
  .obs-slots{flex:1 1 auto;}
  .obs-state{font-size:17px;margin-bottom:12px;}

  .obs-strip{margin-top:30px;}
  .obs-band--read{grid-template-columns:minmax(0,524px) minmax(240px,1fr);gap:56px;}
  .obs-band--rec{grid-template-columns:252px minmax(0,1fr);gap:48px;}
  .obs-band--rec>.obs-h2{grid-column:1/-1;margin-bottom:0;}
  .obs-log{padding-top:34px;}
}

/* 600–999px: the unwrapped rows pair up, the log stays one column */
@media (min-width:600px) and (max-width:999px){
  .obs-plate{display:grid;grid-template-columns:1fr 1fr;gap:22px 26px;}
  .obs-plate>.obs-nameplate,.obs-plate>.obs-core,.obs-plate>.obs-scale,
  .obs-plate>.obs-limits,.obs-plate>.obs-berth{grid-column:1/-1;}
}

/* ---------- <=699px: the register becomes stacked entries ---------- */
@media (max-width:699px){
  .obs-reg caption{display:block;padding-bottom:10px;}
  .obs-reg thead{display:none;}
  .obs-reg,.obs-reg tbody,.obs-reg tr,.obs-reg th,.obs-reg td{display:block;width:100%;}
  .obs-reg tr{border-bottom:1px solid var(--hair);padding:14px 0;}
  .obs-reg tr:first-child{border-top:1px solid var(--edge);}
  .obs-reg th,.obs-reg td{border-bottom:0;padding:0;}
  .obs-reg td{margin-top:10px;}
  .obs-reg td[data-lab]::before{content:attr(data-lab);display:block;margin-bottom:5px;
    font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;color:var(--dim);}
  .obs-acts .obs-btn{flex:1 1 150px;}
  .obs-trace{height:132px;}
  .obs-horizon{margin-top:30px;}
}

@media (max-width:420px){
  .obs-core h1{font-size:25px;}
  .obs-price{font-size:36px;}
  .obs-find{flex:1 1 100%;}
  .obs-find input{width:100%;}
  .obs-sheet{padding:0 16px;}
}
      `}</style>

      {/* ============ bezel ============ */}
      <div className="obs-sheet">
        <div className="obs-bezel">
          <p className="obs-mark">
            Conviction
            <small>Observatory</small>
          </p>

          <nav className="obs-sections" aria-label="Sections">
            <ul>
              <li>
                <a href="/securities" aria-current="page">
                  Securities
                </a>
              </li>
              <li>
                <a href="/convictions">Convictions</a>
              </li>
              <li>
                <a href="/">Portfolio</a>
              </li>
              <li>
                <a href="/news">News</a>
              </li>
              <li>
                <a href="/emerging">Emerging tech</a>
              </li>
            </ul>
          </nav>

          <form className="obs-find" role="search">
            <label htmlFor="obs-q">Sight</label>
            <input id="obs-q" name="q" type="search" defaultValue="NVDA" autoComplete="off" />
          </form>
        </div>

        {/* ============ the instrument plate ============ */}
        <section className="obs-plate" aria-label="Instrument cluster">
          {/* ---- the dial, drawn. Every figure in it is also text below. ---- */}
          <svg
            className="obs-dial"
            viewBox="0 0 1040 620"
            aria-hidden="true"
            focusable="false"
          >
            {/* registration marks */}
            {[
              [28, 28],
              [1012, 28],
              [28, 592],
              [1012, 592],
            ].map(([x, y]) => (
              <g key={`${x}-${y}`} stroke="#2e4660" strokeWidth="1">
                <line x1={x - 6} y1={y} x2={x + 6} y2={y} />
                <line x1={x} y1={y - 6} x2={x} y2={y + 6} />
              </g>
            ))}

            {/* graduations */}
            {TICKS.map((t) => (
              <line
                key={t.i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.kind === "min" ? "#4a6886" : "#6f8caa"}
                strokeWidth={t.kind === "maj" ? 1 : t.kind === "med" ? 0.85 : 0.6}
              />
            ))}

            {/* the arc itself and its machined terminations */}
            <path d={ARC_D} fill="none" stroke="#6f8caa" strokeWidth="1" />
            <line {...CAP_L} stroke="#8fb0cb" strokeWidth="1" />
            <line {...CAP_R} stroke="#8fb0cb" strokeWidth="1" />

            {/* graduation numerals, percent of range */}
            {GRAD.map((g) => (
              <text
                key={g.p}
                x={g.x}
                y={g.y}
                fill="#8fa3b8"
                fontSize="10.5"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                letterSpacing="1"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {g.p}
              </text>
            ))}

            {/* the indicator at 78% */}
            <line {...SIGHT} stroke="#4a6886" strokeWidth="0.6" />
            <line {...NEEDLE} stroke="#8fb0cb" strokeWidth="2" />
            <line {...SHOE} stroke="#e6eff8" strokeWidth="1.6" />

            {/* plumb: the berth hangs from the observed body, through the
                empty middle of the two range limits */}
            <line
              x1="520"
              y1="352"
              x2="520"
              y2="468"
              stroke="#2e4660"
              strokeWidth="0.75"
              strokeDasharray="2 5"
            />

            {/* sighting reticle, above the observed body */}
            <g stroke="#3d5876" strokeWidth="1" fill="none">
              <circle cx="520" cy="148" r="7" />
              <line x1="520" y1="130" x2="520" y2="137" />
              <line x1="520" y1="159" x2="520" y2="166" />
              <line x1="502" y1="148" x2="509" y2="148" />
              <line x1="531" y1="148" x2="538" y2="148" />
            </g>

            {/* dog-leg leaders out to the station blocks */}
            <g fill="none" stroke="#3d5876" strokeWidth="1">
              <polyline points={LEAD_MCAP} />
              <polyline points={LEAD_HELD} />
              <polyline points={LEAD_RANGE} />
              <polyline points={LEAD_VOL} />
            </g>
            <g fill="#060a12" stroke="#6f8caa" strokeWidth="1">
              <circle cx={r1(NODE_MCAP.x)} cy={r1(NODE_MCAP.y)} r="2.6" />
              <circle cx={r1(NODE_HELD.x)} cy={r1(NODE_HELD.y)} r="2.6" />
              <circle cx={r1(NODE_RANGE.x)} cy={r1(NODE_RANGE.y)} r="2.6" />
              <circle cx={r1(NODE_VOL.x)} cy={r1(NODE_VOL.y)} r="2.6" />
            </g>
          </svg>

          {/* ---- at 390 the dial unrolls into one graduated scale ---- */}
          <svg
            className="obs-scale"
            viewBox="0 0 600 92"
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <line
              x1="20"
              y1="62"
              x2="580"
              y2="62"
              stroke="#6f8caa"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            {Array.from({ length: 101 }, (_, i) => {
              const x = 20 + (560 * i) / 100;
              const maj = i % 10 === 0;
              const med = !maj && i % 5 === 0;
              return (
                <line
                  key={i}
                  x1={r1(x)}
                  y1="62"
                  x2={r1(x)}
                  y2={maj ? 46 : med ? 52 : 56}
                  stroke={maj || med ? "#6f8caa" : "#4a6886"}
                  strokeWidth={maj ? 1 : 0.8}
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
            <line
              x1="456.8"
              y1="30"
              x2="456.8"
              y2="72"
              stroke="#8fb0cb"
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1="446"
              y1="30"
              x2="467.6"
              y2="30"
              stroke="#e6eff8"
              strokeWidth="1.6"
              vectorEffect="non-scaling-stroke"
            />
            <text
              x="456.8"
              y="18"
              fill="#e6eff8"
              fontSize="11"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              textAnchor="middle"
            >
              78
            </text>
          </svg>

          <p className="obs-nameplate">
            <span>Nasdaq · CIK 1045810 · fiscal year end 01/26</span>
            <span>Semiconductors &amp; related devices</span>
          </p>

          {/* ---- the observed body, at the centre ---- */}
          <div className="obs-core">
            <h1>NVDA</h1>
            <p className="obs-co">NVIDIA Corporation</p>
            <p className="obs-price">$184.92</p>
            <p className="obs-prov">+1.34% · 3:58pm ET · consolidated tape, 15 min delayed</p>
            <p className="obs-prov-2">after hours $186.10 +0.64%</p>
          </div>

          {/* ---- the berth: the arc's open quadrant, and it is empty ---- */}
          <section className="obs-berth" aria-labelledby="obs-berth-h">
            <div className="obs-berth-top">
              <h2 className="obs-grp-h" id="obs-berth-h" style={{ margin: 0, paddingBottom: 0 }}>
                Conviction berth
              </h2>
              <span className="obs-berth-tag">unoccupied</span>
            </div>
            <div className="obs-berth-body">
              <div className="obs-say">
                <p className="obs-state">No conviction attached.</p>
                <button type="button" className="obs-btn obs-btn--sec">
                  Attach a thesis
                </button>
              </div>
              <ul className="obs-slots">
                <li>
                  <span className="obs-ring" aria-hidden="true" />
                  <span className="obs-groove" style={{ width: 54 }} aria-hidden="true" />
                  <span className="obs-slot-lab">Empty: conviction dot and name</span>
                </li>
                <li>
                  <span className="obs-ring obs-ring--none" aria-hidden="true" />
                  <span className="obs-groove" style={{ width: 34 }} aria-hidden="true" />
                  <span className="obs-slot-lab">Empty: exposure, % of book</span>
                </li>
                <li>
                  <span className="obs-ring obs-ring--none" aria-hidden="true" />
                  <span className="obs-groove" style={{ width: 58 }} aria-hidden="true" />
                  <span className="obs-slot-lab">Empty: what would change your mind</span>
                </li>
              </ul>
            </div>
          </section>

          {/* ---- the arc's two limits, printed in its open mouth ---- */}
          <div className="obs-limits">
            <p style={{ margin: 0 }}>
              <b>Low</b>
              <span>$86.62</span>
            </p>
            <p style={{ margin: 0 }}>
              <b>High</b>
              <span>$212.19</span>
            </p>
          </div>

          {/* ---- stations: one group per question ---- */}
          <section className="obs-grp obs-grp--range" aria-labelledby="obs-g1">
            <h2 className="obs-grp-h" id="obs-g1">
              In its own year
            </h2>
            <div className="obs-s">
              <span className="obs-s-lab">Position in range</span>
              <span className="obs-s-fig">78%</span>
              <span className="obs-s-prov">live · computed from daily bars · 252 sessions</span>
            </div>
            <div className="obs-s">
              <span className="obs-s-lab">Avg volume</span>
              <span className="obs-s-fig">214.3M</span>
              <span className="obs-s-prov">live · computed from daily bars</span>
            </div>
          </section>

          <section className="obs-grp obs-grp--scale" aria-labelledby="obs-g2">
            <h2 className="obs-grp-h" id="obs-g2">
              How big it is
            </h2>
            <div className="obs-s">
              <span className="obs-s-lab">Market cap</span>
              <span className="obs-s-fig">$4.49T</span>
              <span className="obs-s-prov">24.30bn shares · 10-Q · 2026-10-26</span>
            </div>
          </section>

          <section className="obs-grp obs-grp--stake" aria-labelledby="obs-g3">
            <h2 className="obs-grp-h" id="obs-g3">
              What I hold
            </h2>
            <div className="obs-s">
              <span className="obs-s-lab">Held</span>
              <span className="obs-s-fig">12.4% of book</span>
              <span className="obs-s-sub">$48,210 · +186.3%</span>
              <span className="obs-lamp">Sample</span>
              <span className="obs-s-prov">sample · no brokerage connected</span>
            </div>
          </section>
        </section>

        {/* ============ the trace ============ */}
        <section className="obs-strip" aria-label="Price trace">
          <ul className="obs-keys" aria-label="Chart range">
            {RANGES.map((r) => (
              <li key={r} style={{ display: "flex", flex: "1 1 auto", minWidth: 54 }}>
                <button
                  type="button"
                  className="obs-key"
                  style={{ width: "100%" }}
                  aria-pressed={r === "6M"}
                >
                  {r}
                </button>
              </li>
            ))}
          </ul>

          <div className="obs-trace">
            <svg viewBox="0 0 1000 160" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              {[20, 180, 340, 500, 660, 820, 980].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="16"
                  x2={x}
                  y2="142"
                  stroke="#223348"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              <line
                x1="20"
                y1="142"
                x2="980"
                y2="142"
                stroke="#4a6886"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1="20"
                y1="38.1"
                x2="980"
                y2="38.1"
                stroke="#4a6886"
                strokeWidth="1"
                strokeDasharray="3 4"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={TRACE}
                fill="none"
                stroke="#8fb0cb"
                strokeWidth="1.5"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1="980"
                y1="24"
                x2="980"
                y2="52"
                stroke="#e6eff8"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            <p className="obs-last" aria-hidden="true">
              last <b>184.92</b>
            </p>
          </div>

          <div className="obs-mon" aria-hidden="true">
            {MONTHS.map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>

          <p className="obs-cap">
            Range 6M, selected. Consolidated tape, 15 minutes delayed · adjusted for splits.
          </p>
        </section>
      </div>

      {/* ============ horizon ============ */}
      <div className="obs-horizon">
        <span className="obs-plumb" aria-hidden="true" />
        <span className="obs-plumb-ring" aria-hidden="true" />
        <div className="obs-horizon-rule">
          <span className="obs-horizon-lab">Observer&rsquo;s log</span>
        </div>
      </div>

      {/* ============ the log ============ */}
      <div className="obs-sheet">
        <div className="obs-log">
          <div className="obs-band obs-band--read">
            <section aria-labelledby="obs-earns-h">
              <h2 className="obs-h2" id="obs-earns-h">
                How this company earns
              </h2>
              <p className="obs-earns">
                NVIDIA sells the accelerators that train and run large models, and increasingly
                the whole rack around them: networking, interconnect, and the software layer that
                makes a cluster behave like one machine. Data-center revenue is the business now;
                gaming, visualization and automotive are rounding errors beside it. The pricing
                power is CUDA — fifteen years of libraries and tooling that a competitor cannot
                ship at any price.
              </p>
            </section>

            <p className="obs-news">
              <span className="obs-news-eyebrow">Latest · 2h ago</span>
              <span className="obs-news-head">
                Microsoft lifts capex guidance again and names accelerator supply as the
                constraint
              </span>
              <span className="obs-news-bears">
                <span className="obs-dot" aria-hidden="true" />
                Bears on Compute buildout
              </span>
            </p>
          </div>

          <div className="obs-band obs-band--rec">
            <h2 className="obs-h2">Research record</h2>

            <nav className="obs-tabs" aria-label="Research sections">
              <ul>
                <li>
                  <a href="?section=valuation">
                    Valuation
                    <span className="obs-tab-lead" aria-hidden="true" />
                    <span className="obs-tab-state obs-tab-state--smp">sample</span>
                  </a>
                </li>
                <li>
                  <a href="?section=comps">
                    Comps
                    <span className="obs-tab-lead" aria-hidden="true" />
                    <span className="obs-tab-state obs-tab-state--smp">sample</span>
                  </a>
                </li>
                <li>
                  <a href="?section=targets">
                    Targets
                    <span className="obs-tab-lead" aria-hidden="true" />
                    <span className="obs-tab-state obs-tab-state--smp">sample</span>
                  </a>
                </li>
                <li>
                  <a href="?section=filings" aria-current="page">
                    Filings
                    <span className="obs-tab-lead" aria-hidden="true" />
                    <span className="obs-tab-state">live</span>
                  </a>
                </li>
                <li>
                  <a href="?section=debates">
                    Debates
                    <span className="obs-tab-lead" aria-hidden="true" />
                    <span className="obs-tab-state obs-tab-state--smp">sample</span>
                  </a>
                </li>
              </ul>
              <p className="obs-tabs-note">
                Filings is the only live section. Valuation, Comps, Targets and Debates carry
                sample content throughout.
              </p>
            </nav>

            <table className="obs-reg" role="table">
              <caption>
                Filings, newest first, live from EDGAR. Cost is the estimated model spend for one
                takeaways pull.
              </caption>
              <thead role="rowgroup">
                <tr role="row">
                  <th role="columnheader" scope="col">
                    Form · filed
                  </th>
                  <th role="columnheader" scope="col">
                    What it covers
                  </th>
                  <th role="columnheader" scope="col">
                    Est. cost
                  </th>
                  <th role="columnheader" scope="col">
                    <span className="obs-sr">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {FILINGS.map((f) => (
                  <tr role="row" key={`${f.form}-${f.filed}`}>
                    <th role="rowheader" scope="row">
                      <span className="obs-form">{f.form}</span>
                      <span className="obs-filed">{f.filed}</span>
                    </th>
                    <td role="cell" className="obs-covers" data-lab="What it covers">
                      {f.covers}
                    </td>
                    <td role="cell" className="obs-cost" data-lab="Est. cost">
                      {f.cost}
                      <small>per pull</small>
                    </td>
                    <td role="cell">
                      <span className="obs-acts">
                        <button
                          type="button"
                          className={`obs-btn obs-btn--pri${f.lead ? " obs-btn--lead" : ""}`}
                        >
                          Biggest takeaways
                        </button>
                        <button type="button" className="obs-btn obs-btn--sec">
                          Open on EDGAR
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="obs-foot">
            Nothing is executed here; this instrument only reads. Every figure names its source
            under itself. <b>Amber</b> marks a figure that is sample or unverified, and every amber
            figure also says the word <b>sample</b> in its own line — the colour is never the only
            thing carrying it.
          </p>
        </div>
      </div>
    </div>
  );
}
