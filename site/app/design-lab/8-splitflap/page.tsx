/* Design lab · concept 8 · SPLIT-FLAP
 *
 * Direction: the Solari departure board at Milano Centrale, applied to one
 * security. Three fixed columns — FIGURE / READING / STATUS — that never vary
 * down the page, condensed caps on a wide pitch, warm characters on a matte
 * near-black carcass.
 *
 * Mood: kinetic, industrial, public. A near-empty concourse at 11pm with the
 * board holding the last departures.
 *
 * Signature: the conviction slot is a board row with nothing scheduled. The
 * three destinations the filled version would set are shown as BLANK FLAP
 * CELLS, labelled, so the shape of the missing answer is visible.
 *
 * Colour rule, held strictly: a real board has no colour, so warm white does
 * all the work — including marking the current location, which is "lit" (a
 * brighter tile and a 2px rule) rather than tinted. The one amber means
 * exactly one thing, "where you act or where the present moment is": the
 * primary takeaways button, the now-line on the chart, and the tick showing
 * where the last print sits in the 52-week range. Nowhere else.
 *
 * No animation. The mechanism is carried by form: a vertical fold gradient on
 * every character cell, a hinge hairline at its midline, and a slatted texture
 * across the board face.
 */

export const metadata = { title: "Split-flap · Design lab" };

/* A run of characters rendered as flap cells. Decorative: the real string is
 * repeated in a screen-reader-only span, so AT never spells the tiles out. */
function Flaps({ text, kind }: { text: string; kind: "board" | "cell" }) {
  return (
    <span className={`sfp-flaps sfp-flaps--${kind}`} aria-hidden="true">
      {text.split("").map((c, i) => (
        <span className={`sfp-flap sfp-flap--${kind}`} key={`${c}-${i}`}>
          {c === " " ? " " : c}
        </span>
      ))}
    </span>
  );
}

/* Cells with nothing set on them. The empty state, in the board's own terms. */
function Blanks({ n }: { n: number }) {
  return (
    <span className="sfp-blanks" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <span className="sfp-flap sfp-flap--blank" key={i}>
          {" "}
        </span>
      ))}
    </span>
  );
}

const SECTIONS = [
  { label: "Securities", href: "/securities", current: true },
  { label: "Convictions", href: "/convictions", current: false },
  { label: "News", href: "/news", current: false },
  { label: "Portfolio", href: "/", current: false },
  { label: "Emerging tech", href: "/emerging", current: false },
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
    newest: true,
  },
  {
    form: "8-K",
    date: "2026-10-26",
    title: "Results of Operations and Financial Condition (Item 2.02)",
    cost: "~$0.05",
    newest: false,
  },
  {
    form: "10-K",
    date: "2026-02-21",
    title: "Annual report for the fiscal year ended January 26, 2026",
    cost: "~$0.32",
    newest: false,
  },
];

export default function SplitFlapConcept() {
  return (
    <div className="sfp-root">
      <style>{`
@import url("https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@400;500;600;700&display=swap");

.sfp-root{
  /* ── palette: matte near-black, warm phosphor characters, one amber ── */
  --sfp-void:#08090a;          /* the hall */
  --sfp-board:#101317;         /* the board carcass */
  --sfp-panel:#0c0e11;         /* concourse signage, below the board */
  --sfp-ch:#efe6d4;            /* the characters — warm white */
  --sfp-dim:#cbc3b2;           /* reading prose */
  --sfp-mute:#938d7e;          /* labels, provenance, captions */
  --sfp-seam:rgba(239,230,212,.10);
  --sfp-edge:rgba(239,230,212,.45);
  --sfp-amber:#f2a51c;
  --sfp-slats:repeating-linear-gradient(0deg,rgba(239,230,212,.022) 0 1px,transparent 1px 5px);
  --sfp-hatch:repeating-linear-gradient(135deg,rgba(239,230,212,.11) 0 4px,transparent 4px 9px);

  /* the fixed columns, declared once: the table and the loose rows both read
     these, so every vertical edge on the page is shared */
  --sfp-c1:222px;
  --sfp-c3:234px;

  --sfp-board-face:"Saira Condensed","Arial Narrow","Helvetica Neue",system-ui,sans-serif;
  --sfp-cell-face:var(--font-dm-mono),ui-monospace,"SFMono-Regular",Menlo,monospace;

  position:fixed;
  inset:0;
  overflow:auto;
  z-index:50;
  background:var(--sfp-void);
  color:var(--sfp-ch);
  font-family:var(--sfp-cell-face);
  font-variant-numeric:tabular-nums;
  -webkit-font-smoothing:antialiased;
  -webkit-text-size-adjust:100%;
}
.sfp-root *,.sfp-root *::before,.sfp-root *::after{box-sizing:border-box}
.sfp-root h1,.sfp-root h2,.sfp-root h3,.sfp-root p,.sfp-root table,.sfp-root figure{margin:0}
.sfp-root table{border-collapse:collapse}
.sfp-root a{color:inherit}
.sfp-root :focus-visible{outline:2px solid var(--sfp-amber);outline-offset:3px}

.sfp-sr{
  position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;
  overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0;
}
.sfp-wrap{width:100%;max-width:1560px;margin:0 auto;padding:0 clamp(14px,2.6vw,40px)}

/* ───────────────────────────  mechanical type  ─────────────────────────── */

.sfp-lab{
  font-family:var(--sfp-board-face);font-weight:600;font-size:12px;line-height:1.2;
  letter-spacing:.24em;text-transform:uppercase;color:var(--sfp-ch);
}
.sfp-lab--quiet{color:var(--sfp-mute);font-size:10px;letter-spacing:.3em;font-weight:500}
.sfp-note{font-size:12px;line-height:1.6;color:var(--sfp-mute);letter-spacing:.01em}
.sfp-note--on{color:var(--sfp-dim)}
.sfp-h2{
  font-family:var(--sfp-board-face);font-weight:700;font-size:clamp(17px,2vw,22px);
  line-height:1.1;letter-spacing:.2em;text-transform:uppercase;color:var(--sfp-ch);
}

/* ───────────────────────────  the flap cell  ───────────────────────────── */

.sfp-flaps{display:inline-flex;gap:2px;flex-wrap:wrap}
.sfp-flap{
  display:inline-block;text-align:center;position:relative;
  padding:.1em .04em .13em;color:var(--sfp-ch);
  /* the fold: the upper flap catches the light, the lower one does not */
  background:linear-gradient(180deg,#23272f 0 50%,#141720 50% 100%);
  border-top:1px solid rgba(239,230,212,.14);
  border-bottom:1px solid rgba(0,0,0,.8);
}
.sfp-flap::after{
  content:"";position:absolute;left:0;right:0;top:50%;height:1px;
  background:rgba(0,0,0,.62);
}
.sfp-flap--board{font-family:var(--sfp-board-face);font-weight:700;min-width:.72em}
.sfp-flap--cell{font-family:var(--sfp-cell-face);font-weight:500;min-width:.94em}
.sfp-flap--blank{
  font-family:var(--sfp-cell-face);font-size:13px;min-width:.94em;
  background:linear-gradient(180deg,#1a1d23 0 50%,#101216 50% 100%);
  border-top-color:rgba(239,230,212,.07);
}
.sfp-blanks{display:inline-flex;gap:2px;flex-wrap:wrap;max-width:100%}
.sfp-flaps--board{font-size:clamp(54px,9.4vw,104px);line-height:.98;letter-spacing:0}
.sfp-flaps--cell{font-size:clamp(30px,5.1vw,52px);line-height:1}

/* ───────────────────────  the status vocabulary  ───────────────────────── */

.sfp-stat{
  display:inline-flex;align-items:center;gap:9px;
  font-family:var(--sfp-board-face);font-weight:600;font-size:11px;line-height:1;
  letter-spacing:.22em;text-transform:uppercase;color:var(--sfp-ch);
  border:1px solid transparent;padding:6px 0;
}
.sfp-stat--sample{background-image:var(--sfp-hatch);border-color:rgba(239,230,212,.32);padding:6px 9px}
.sfp-sq{width:8px;height:8px;flex:none;display:block}
.sfp-sq--live{background:var(--sfp-ch)}
.sfp-sq--sample{border:1px solid var(--sfp-ch);background-image:repeating-linear-gradient(45deg,var(--sfp-ch) 0 1px,transparent 1px 3px)}
.sfp-sq--none{border:1px solid var(--sfp-mute)}
.sfp-qual{margin-top:7px;font-size:11px;line-height:1.5;color:var(--sfp-mute);letter-spacing:.01em}

/* ───────────────────────────  header strip  ────────────────────────────── */

.sfp-head{border-bottom:1px solid var(--sfp-seam);background:#0a0c0e}
.sfp-headin{display:flex;flex-wrap:wrap;align-items:center;gap:10px 26px;padding:12px 0}
.sfp-mark{display:flex;align-items:baseline;gap:12px}
.sfp-mark b{
  font-family:var(--sfp-board-face);font-weight:700;font-size:15px;
  letter-spacing:.3em;text-transform:uppercase;
}
.sfp-mark span{font-size:10px;letter-spacing:.14em;color:var(--sfp-mute)}

.sfp-nav{display:flex;flex-wrap:wrap;gap:2px}
.sfp-navlink{
  display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 13px;
  font-family:var(--sfp-board-face);font-weight:600;font-size:12px;letter-spacing:.2em;
  text-transform:uppercase;color:var(--sfp-mute);text-decoration:none;
  border-bottom:2px solid transparent;
}
.sfp-navlink:hover{color:var(--sfp-ch);background:rgba(239,230,212,.06)}
.sfp-navlink[aria-current="page"]{
  color:var(--sfp-ch);border-bottom-color:var(--sfp-ch);
  background:linear-gradient(180deg,#23272f 0 50%,#141720 50% 100%);
}

.sfp-search{
  display:flex;align-items:stretch;margin-left:auto;flex:0 1 292px;min-width:216px;
  border:1px solid var(--sfp-edge);
  background:linear-gradient(180deg,#1a1d23 0 50%,#101216 50% 100%);
}
.sfp-search label{
  display:flex;align-items:center;padding:0 11px;border-right:1px solid var(--sfp-seam);
  font-family:var(--sfp-board-face);font-weight:600;font-size:10px;letter-spacing:.24em;
  text-transform:uppercase;color:var(--sfp-mute);white-space:nowrap;
}
.sfp-search input{
  flex:1 1 auto;min-width:0;min-height:42px;padding:0 12px;border:0;background:transparent;
  font-family:var(--sfp-cell-face);font-size:16px;font-weight:500;letter-spacing:.18em;
  color:var(--sfp-ch);-webkit-appearance:none;appearance:none;
}
.sfp-find{
  flex:none;min-width:60px;min-height:42px;border:0;border-left:1px solid var(--sfp-seam);
  background:transparent;color:var(--sfp-ch);cursor:pointer;
  font-family:var(--sfp-board-face);font-weight:600;font-size:11px;letter-spacing:.2em;
  text-transform:uppercase;
}
.sfp-find:hover{background:rgba(239,230,212,.09)}
.sfp-find:active{background:rgba(239,230,212,.16)}

/* ───────────────────────────  masthead  ────────────────────────────────── */

.sfp-mast{
  display:flex;flex-wrap:wrap;gap:30px 44px;align-items:flex-start;
  padding:34px 0 30px;border-bottom:1px solid var(--sfp-seam);
}
.sfp-mast-id{flex:1 1 300px;min-width:0}
.sfp-mast-px{flex:0 1 420px;min-width:0}
.sfp-ident{margin-top:15px;font-size:14px;line-height:1.65;color:var(--sfp-dim);max-width:36ch}
.sfp-ident b{font-weight:500;color:var(--sfp-ch)}
.sfp-ident span{color:var(--sfp-mute);font-size:12.5px}
.sfp-pxhead{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:11px}
.sfp-pxnotes{margin-top:14px;display:flex;flex-direction:column;gap:5px}

/* ───────────────────────────  the board  ───────────────────────────────── */

.sfp-sec{padding:40px 0 0}
.sfp-sechead{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 20px;padding-bottom:16px}

.sfp-board{
  width:100%;table-layout:fixed;background-color:var(--sfp-board);
  background-image:var(--sfp-slats);
  border-top:1px solid var(--sfp-edge);border-bottom:1px solid var(--sfp-edge);
}
/* globals.css sets white-space:nowrap on every th and td. Unreset, a cell's
   prose cannot wrap at all, so the Held row's sentence ran straight through
   the column rule and into the STATUS lane. */
.sfp-board th,.sfp-board td{padding:21px 18px;text-align:left;vertical-align:top;white-space:normal}
.sfp-board thead th{
  padding-top:11px;padding-bottom:11px;font-weight:500;
  border-bottom:1px solid var(--sfp-seam);box-shadow:inset 0 -2px 0 rgba(0,0,0,.6);
}
.sfp-board tbody tr+tr>*,.sfp-board tbody+tbody>tr>*{
  border-top:1px solid var(--sfp-seam);box-shadow:inset 0 1px 0 rgba(0,0,0,.55);
}
.sfp-c2,.sfp-c3,.sfp-g2,.sfp-g3{border-left:1px solid var(--sfp-seam)}

.sfp-rowlab{
  font-family:var(--sfp-board-face);font-weight:600;font-size:15px;line-height:1.25;
  letter-spacing:.17em;text-transform:uppercase;color:var(--sfp-ch);
}
.sfp-rowlab small{
  display:block;margin-top:7px;font-family:var(--sfp-cell-face);font-weight:400;
  font-size:11px;line-height:1.5;letter-spacing:.01em;text-transform:none;color:var(--sfp-mute);
}

.sfp-grouprow>th{
  padding-top:13px;padding-bottom:13px;background:rgba(239,230,212,.035);
  border-top:1px solid var(--sfp-seam);box-shadow:inset 0 1px 0 rgba(0,0,0,.55);
}
.sfp-group{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline}
.sfp-group b{
  font-family:var(--sfp-board-face);font-weight:600;font-size:12px;
  letter-spacing:.26em;text-transform:uppercase;color:var(--sfp-ch);
}
.sfp-group span{font-weight:400;font-size:11.5px;color:var(--sfp-mute)}

.sfp-fig{
  font-family:var(--sfp-cell-face);font-weight:500;font-size:clamp(23px,2.3vw,31px);
  line-height:1.08;color:var(--sfp-ch);letter-spacing:.01em;
}
.sfp-fig em{
  font-family:var(--sfp-board-face);font-style:normal;font-weight:600;font-size:11px;
  letter-spacing:.22em;text-transform:uppercase;color:var(--sfp-mute);
  margin-left:12px;vertical-align:middle;white-space:nowrap;
}
.sfp-sub{margin-top:9px;font-size:14px;line-height:1.5;color:var(--sfp-dim);letter-spacing:.01em}

/* 52-week range: one track, one tick. the words carry the meaning. */
.sfp-track{display:flex;align-items:center;gap:13px;margin:2px 0 12px}
.sfp-track-n{font-family:var(--sfp-cell-face);font-size:15px;color:var(--sfp-ch);flex:none}
.sfp-bar{position:relative;flex:1 1 auto;min-width:54px;height:22px}
.sfp-bar::before{content:"";position:absolute;left:0;right:0;top:10px;height:1px;background:var(--sfp-edge)}
.sfp-bar i{position:absolute;top:0;bottom:0;width:2px;background:var(--sfp-amber)}
.sfp-bar u{position:absolute;top:5px;bottom:5px;width:1px;background:var(--sfp-seam)}

/* conviction: the row with nothing scheduled */
.sfp-slots{display:flex;flex-wrap:wrap;gap:20px 36px;margin-top:18px}
.sfp-slot{min-width:0}
.sfp-slot .sfp-lab--quiet{display:block;margin-top:9px}
.sfp-act{margin-top:21px}

/* ───────────────────────────  buttons  ─────────────────────────────────── */

.sfp-btn{
  display:inline-flex;align-items:center;justify-content:center;gap:9px;
  min-height:44px;padding:0 17px;border:1px solid var(--sfp-edge);
  background:transparent;color:var(--sfp-ch);cursor:pointer;text-align:center;
  font-family:var(--sfp-board-face);font-weight:600;font-size:12px;letter-spacing:.17em;
  text-transform:uppercase;
}
.sfp-btn:hover{background:rgba(239,230,212,.09);border-color:var(--sfp-ch)}
.sfp-btn:active{transform:translateY(1px);background:rgba(239,230,212,.15)}
.sfp-btn--primary{
  border-color:#e49a12;color:#0a0b0c;font-weight:700;
  background:linear-gradient(180deg,#f7b237 0 50%,#e49a12 50% 100%);
}
.sfp-btn--primary:hover{background:#ffba3f;border-color:#ffba3f}
.sfp-btn--primary:active{background:#dd940d;transform:translateY(1px)}
.sfp-btn--primary:focus-visible{outline-color:var(--sfp-ch)}
.sfp-btn--quiet{border-color:var(--sfp-seam);color:var(--sfp-dim)}
.sfp-btn--quiet:hover{color:var(--sfp-ch);border-color:var(--sfp-edge)}
.sfp-btn[disabled]{
  cursor:not-allowed;color:var(--sfp-mute);border-color:var(--sfp-seam);
  background-image:var(--sfp-hatch);transform:none;
}

@media (prefers-reduced-motion:no-preference){
  /* the one permitted transition: 90ms, linear — no easing, because
     mechanisms do not ease */
  .sfp-btn,.sfp-navlink,.sfp-rng,.sfp-tab,.sfp-find{
    transition:background-color 90ms linear,color 90ms linear,border-color 90ms linear;
  }
}

/* ───────────────────────  the concourse panel  ─────────────────────────── */

.sfp-band{
  display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline;
  margin-top:48px;padding:12px 0;
  border-top:1px solid var(--sfp-edge);border-bottom:1px solid var(--sfp-seam);
  box-shadow:inset 0 2px 0 rgba(0,0,0,.55);
}
.sfp-concourse{
  display:grid;grid-template-columns:minmax(0,1fr) minmax(0,600px);
  background:var(--sfp-panel);border-bottom:1px solid var(--sfp-seam);
}
.sfp-chart{padding:24px 26px 24px;min-width:0}
.sfp-read{padding:24px 26px 32px;min-width:0;border-left:1px solid var(--sfp-seam)}

.sfp-ranges{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;margin:16px 0 20px}
.sfp-rng{
  min-height:44px;padding:0 4px;cursor:pointer;color:var(--sfp-dim);
  background:linear-gradient(180deg,#191c22 0 50%,#10131a 50% 100%);
  border:1px solid var(--sfp-seam);border-top:2px solid transparent;
  font-family:var(--sfp-board-face);font-weight:600;font-size:12.5px;letter-spacing:.16em;
  text-transform:uppercase;
}
.sfp-rng:hover{color:var(--sfp-ch);border-color:var(--sfp-edge)}
.sfp-rng:active{transform:translateY(1px)}
.sfp-rng[aria-pressed="true"]{
  color:var(--sfp-ch);border-color:var(--sfp-edge);border-top-color:var(--sfp-ch);
  background:linear-gradient(180deg,#2c313a 0 50%,#1b1f26 50% 100%);
}
.sfp-rng[disabled]{cursor:not-allowed;color:var(--sfp-mute);background-image:var(--sfp-hatch);transform:none}
.sfp-svg{display:block;width:100%;height:clamp(158px,17vw,238px)}
.sfp-cap{margin-top:15px;display:flex;flex-wrap:wrap;gap:4px 16px;align-items:baseline}
.sfp-cap .sfp-note{max-width:62ch}

.sfp-prose{max-width:68ch;margin-top:16px;font-size:15px;line-height:1.74;color:var(--sfp-dim)}

/* ───────────────────────────  research  ───────────────────────────────── */

.sfp-tabs{
  display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;
  border-top:1px solid var(--sfp-edge);border-bottom:1px solid var(--sfp-seam);
}
.sfp-tab{
  display:flex;flex-direction:column;justify-content:center;gap:9px;
  min-height:64px;padding:11px 13px;text-decoration:none;color:var(--sfp-mute);
  background:linear-gradient(180deg,#151821 0 50%,#0e1116 50% 100%);
  border-top:2px solid transparent;
  font-family:var(--sfp-board-face);font-weight:600;font-size:13px;letter-spacing:.18em;
  text-transform:uppercase;
}
.sfp-tab:hover{color:var(--sfp-ch);background:linear-gradient(180deg,#1d2129 0 50%,#13161c 50% 100%)}
.sfp-tab[aria-current="page"]{
  color:var(--sfp-ch);border-top-color:var(--sfp-ch);
  background:linear-gradient(180deg,#2c313a 0 50%,#1b1f26 50% 100%);
}
.sfp-flag{
  display:inline-flex;align-items:center;gap:7px;font-weight:500;font-size:10px;
  letter-spacing:.2em;color:var(--sfp-mute);
}
.sfp-tab[aria-current="page"] .sfp-flag{color:var(--sfp-ch)}

.sfp-grid{
  display:grid;grid-template-columns:var(--sfp-c1) minmax(0,1fr) var(--sfp-c3);
  background-color:var(--sfp-board);background-image:var(--sfp-slats);
  border-bottom:1px solid var(--sfp-edge);
}
.sfp-grid>*{padding:21px 18px;min-width:0}
.sfp-headline{font-size:16px;line-height:1.56;color:var(--sfp-ch);max-width:62ch}

.sfp-filetitle{
  font-family:var(--sfp-cell-face);font-weight:400;font-size:15px;line-height:1.6;
  color:var(--sfp-dim);max-width:54ch;
}
.sfp-acts{display:flex;flex-direction:column;align-items:stretch;gap:9px}
.sfp-cost{font-size:11px;line-height:1.4;color:var(--sfp-mute);text-align:center}

/* ───────────────────────────  the key  ────────────────────────────────── */

.sfp-key{margin-top:46px;padding:20px 0 60px;border-top:1px solid var(--sfp-seam)}
.sfp-keygrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px 32px;margin-top:18px}
.sfp-keyrow .sfp-note{margin-top:9px;max-width:40ch}
.sfp-foot{margin-top:26px;font-size:12px;line-height:1.6;color:var(--sfp-mute);max-width:74ch}

/* ───────────────────────────  reflow  ────────────────────────────────── */

@media (max-width:1200px){
  .sfp-root{--sfp-c1:176px;--sfp-c3:208px}
  .sfp-board th,.sfp-board td,.sfp-grid>*{padding:18px 14px}
}
@media (max-width:1040px){
  .sfp-concourse{grid-template-columns:minmax(0,1fr)}
  .sfp-read{border-left:0;border-top:1px solid var(--sfp-seam)}
}
@media (max-width:900px){
  .sfp-search{margin-left:0;flex:1 1 100%}
  .sfp-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}
}

/* Wide mechanical rows become two-line stacked rows: the label keeps the left
   edge and the status keeps the right edge — the board's two ends stay paired
   on line one — and the reading drops to its own full-width line beneath.
   Nothing scrolls sideways. Explicit ARIA roles are carried at every width so
   that flipping the table to grid here cannot cost it its table semantics. */
@media (max-width:860px){
  .sfp-board,.sfp-board tbody{display:block}
  .sfp-board colgroup{display:none}
  .sfp-board thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .sfp-board tbody>tr{
    display:grid;grid-template-columns:minmax(0,1fr) minmax(100px,auto);
    grid-template-areas:"lab stat" "read read";
    border-top:1px solid var(--sfp-seam);box-shadow:inset 0 1px 0 rgba(0,0,0,.55);
  }
  .sfp-board tbody:first-of-type>tr:first-child{border-top:0;box-shadow:none}
  .sfp-board tbody>tr>*{display:block;border:0!important;box-shadow:none!important;padding:15px 14px}
  .sfp-board .sfp-c1{grid-area:lab;padding-bottom:0}
  .sfp-board .sfp-c2{grid-area:read;padding-top:12px}
  .sfp-board .sfp-c3{grid-area:stat;padding-bottom:0;text-align:right}
  .sfp-board .sfp-c3 .sfp-stat{justify-content:flex-end}
  /* the group label stays a real row, with one full-width cell */
  .sfp-board .sfp-grouprow{grid-template-columns:minmax(0,1fr);grid-template-areas:"lab"}
  .sfp-board .sfp-grouprow>th{grid-area:lab;padding:14px}
  /* filings read form+date, then the document, then the two controls */
  .sfp-board--filings tbody>tr{grid-template-columns:minmax(0,1fr);grid-template-areas:"lab" "read" "stat"}
  .sfp-board--filings .sfp-c2{padding-top:10px;padding-bottom:0}
  .sfp-board--filings .sfp-c3{text-align:left;padding-top:14px;padding-bottom:16px}

  .sfp-grid{
    grid-template-columns:minmax(0,1fr) minmax(100px,auto);
    grid-template-areas:"lab stat" "read read";
  }
  .sfp-grid>*{padding:15px 14px;border-left:0}
  .sfp-g1{grid-area:lab;padding-bottom:0}
  .sfp-g2{grid-area:read;padding-top:12px}
  .sfp-g3{grid-area:stat;padding-bottom:0;text-align:right}
  .sfp-g3 .sfp-stat{justify-content:flex-end}

  .sfp-chart,.sfp-read{padding:20px 14px 26px}
  .sfp-keygrid{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:620px){
  .sfp-ranges{grid-template-columns:repeat(4,minmax(0,1fr))}
  /* the bank of section signs tightens rather than scrolling or collapsing */
  .sfp-navlink{padding:0 10px;font-size:11px;letter-spacing:.13em;gap:7px}
  .sfp-headin{gap:6px 16px}
  .sfp-mast{gap:26px;padding:26px 0 24px}
  .sfp-mast-px{flex:1 1 100%}
  .sfp-slots{gap:18px}
  .sfp-slot{flex:1 1 100%}
  .sfp-fig em{display:block;margin:10px 0 0}
  .sfp-sec{padding-top:32px}
}
@media (max-width:430px){
  .sfp-tabs{grid-template-columns:minmax(0,1fr)}
  .sfp-tab{flex-direction:row;align-items:center;justify-content:space-between;
    gap:12px;min-height:52px}
}
      `}</style>

      {/* ── header strip: mark, the five sections, the ticker field ──────── */}
      <header className="sfp-head">
        <div className="sfp-wrap sfp-headin">
          <p className="sfp-mark">
            <b>Conviction</b>
            <span>reads · never trades</span>
          </p>

          <nav className="sfp-nav" aria-label="Sections">
            {SECTIONS.map((item) => (
              <a
                className="sfp-navlink"
                href={item.href}
                key={item.href}
                aria-current={item.current ? "page" : undefined}
              >
                {item.current && <span className="sfp-sq sfp-sq--live" aria-hidden="true" />}
                {item.label}
              </a>
            ))}
          </nav>

          <div className="sfp-search" role="search">
            <label htmlFor="sfp-ticker">Ticker</label>
            <input
              id="sfp-ticker"
              name="ticker"
              type="text"
              defaultValue="NVDA"
              autoComplete="off"
              spellCheck={false}
              aria-describedby="sfp-ticker-help"
            />
            <button className="sfp-find" type="button">
              Find
            </button>
          </div>
          <p className="sfp-sr" id="sfp-ticker-help">
            Type a ticker to set the board. NVDA is loaded.
          </p>
        </div>
      </header>

      <main className="sfp-wrap">
        {/* ── masthead: the destination sign above the board ─────────────── */}
        <section className="sfp-mast">
          <div className="sfp-mast-id">
            <h1>
              <Flaps text="NVDA" kind="board" />
              <span className="sfp-sr">NVDA</span>
            </h1>
            <p className="sfp-ident">
              <b>NVIDIA Corporation</b>
              <br />
              <span>
                Semiconductors &amp; Related Devices · Nasdaq · CIK 1045810 · fiscal year end
                01/26
              </span>
            </p>
          </div>

          <div className="sfp-mast-px">
            <div className="sfp-pxhead">
              <p className="sfp-lab">Last</p>
              <p className="sfp-stat">
                <span className="sfp-sq sfp-sq--live" aria-hidden="true" />
                Live
              </p>
            </div>
            <Flaps text="$184.92" kind="cell" />
            <span className="sfp-sr">184.92 US dollars</span>
            <div className="sfp-pxnotes">
              <p className="sfp-note sfp-note--on">
                +1.34% · 3:58pm ET · consolidated tape, 15 min delayed
              </p>
              <p className="sfp-note">after hours $186.10 +0.64%</p>
            </div>
          </div>
        </section>

        {/* ── the board: four rows, two groups, three fixed columns ──────── */}
        <section className="sfp-sec" aria-labelledby="sfp-board-h">
          <div className="sfp-sechead">
            <h2 className="sfp-h2" id="sfp-board-h">
              The reading
            </h2>
            <p className="sfp-note">
              Four figures, grouped by the question they answer. Everything else is one
              deliberate step away.
            </p>
          </div>

          <table className="sfp-board" role="table" aria-labelledby="sfp-board-h">
            <colgroup>
              <col style={{ width: "var(--sfp-c1)" }} />
              <col />
              <col style={{ width: "var(--sfp-c3)" }} />
            </colgroup>
            <thead role="rowgroup">
              <tr role="row">
                <th className="sfp-lab sfp-lab--quiet" scope="col" role="columnheader">
                  Figure
                </th>
                <th className="sfp-lab sfp-lab--quiet sfp-c2" scope="col" role="columnheader">
                  Reading
                </th>
                <th className="sfp-lab sfp-lab--quiet sfp-c3" scope="col" role="columnheader">
                  Status
                </th>
              </tr>
            </thead>

            {/* group one: the reader's own position. none of it is live. */}
            <tbody role="rowgroup">
              <tr className="sfp-grouprow" role="row">
                <th colSpan={3} scope="colgroup" role="columnheader">
                  <span className="sfp-group">
                    <b>What I own, and why</b>
                    <span>Nothing in this group is live — read the status column.</span>
                  </span>
                </th>
              </tr>

              <tr role="row">
                <th className="sfp-c1 sfp-rowlab" scope="row" role="rowheader">
                  Conviction
                  <small>the thesis this position expresses</small>
                </th>
                <td className="sfp-c2" role="cell">
                  <p className="sfp-fig">No conviction attached.</p>
                  <p className="sfp-sub">
                    The cells below are where a filled board sets its characters.
                  </p>

                  <div className="sfp-slots">
                    <div className="sfp-slot">
                      <Blanks n={10} />
                      <span className="sfp-lab sfp-lab--quiet">Conviction dot + name</span>
                    </div>
                    <div className="sfp-slot">
                      <Blanks n={5} />
                      <span className="sfp-lab sfp-lab--quiet">Exposure, % of book</span>
                    </div>
                    <div className="sfp-slot">
                      <Blanks n={16} />
                      <span className="sfp-lab sfp-lab--quiet">
                        What would change your mind
                      </span>
                    </div>
                  </div>

                  <p className="sfp-act">
                    <button className="sfp-btn sfp-btn--quiet" type="button">
                      Attach a thesis
                    </button>
                  </p>
                </td>
                <td className="sfp-c3" role="cell">
                  <p className="sfp-stat">
                    <span className="sfp-sq sfp-sq--none" aria-hidden="true" />
                    No thesis
                  </p>
                  <p className="sfp-qual">nothing scheduled</p>
                </td>
              </tr>

              <tr role="row">
                <th className="sfp-c1 sfp-rowlab" scope="row" role="rowheader">
                  Held
                  <small>weight and value of this position</small>
                </th>
                <td className="sfp-c2" role="cell">
                  <p className="sfp-fig">
                    12.4% of book <em>sample</em>
                  </p>
                  <p className="sfp-sub">$48,210 · +186.3% · sample</p>
                  <p className="sfp-note" style={{ marginTop: "10px", maxWidth: "48ch" }}>
                    Invented for this build. No brokerage is connected, so this is the one
                    figure here that claims something about your money — and it cannot be
                    checked.
                  </p>
                </td>
                <td className="sfp-c3" role="cell">
                  <p className="sfp-stat sfp-stat--sample">
                    <span className="sfp-sq sfp-sq--sample" aria-hidden="true" />
                    Sample
                  </p>
                  <p className="sfp-qual">not your money</p>
                </td>
              </tr>
            </tbody>

            {/* group two: the market's figures, each naming its source */}
            <tbody role="rowgroup">
              <tr className="sfp-grouprow" role="row">
                <th colSpan={3} scope="colgroup" role="columnheader">
                  <span className="sfp-group">
                    <b>How it trades, and how big it is</b>
                    <span>Computed now, from the source named in each row.</span>
                  </span>
                </th>
              </tr>

              <tr role="row">
                <th className="sfp-c1 sfp-rowlab" scope="row" role="rowheader">
                  52-week range
                  <small>and where the last print sits in it</small>
                </th>
                <td className="sfp-c2" role="cell">
                  <div className="sfp-track">
                    <span className="sfp-track-n">$86.62</span>
                    <span className="sfp-bar" aria-hidden="true">
                      <u style={{ left: "25%" }} />
                      <u style={{ left: "50%" }} />
                      <u style={{ left: "75%" }} />
                      <i style={{ left: "78%" }} />
                    </span>
                    <span className="sfp-track-n">$212.19</span>
                  </div>
                  <p className="sfp-fig">
                    Last at 78% of range <em>low to high</em>
                  </p>
                  <p className="sfp-sub">Average volume 214.3M</p>
                </td>
                <td className="sfp-c3" role="cell">
                  <p className="sfp-stat">
                    <span className="sfp-sq sfp-sq--live" aria-hidden="true" />
                    Live
                  </p>
                  <p className="sfp-qual">daily bars</p>
                </td>
              </tr>

              <tr role="row">
                <th className="sfp-c1 sfp-rowlab" scope="row" role="rowheader">
                  Market cap
                  <small>shares outstanding × last</small>
                </th>
                <td className="sfp-c2" role="cell">
                  <p className="sfp-fig">$4.49T</p>
                  <p className="sfp-sub">24.30bn shares · 10-Q · 2026-10-26</p>
                </td>
                <td className="sfp-c3" role="cell">
                  <p className="sfp-stat">
                    <span className="sfp-sq sfp-sq--live" aria-hidden="true" />
                    Live
                  </p>
                  <p className="sfp-qual">EDGAR XBRL</p>
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* ── the transition: a board cannot hold a paragraph ────────────── */}
        <div className="sfp-band">
          <p className="sfp-lab">Below the board</p>
          <p className="sfp-note">
            Concourse signage, not a board. From here down it is set for reading, not for
            scanning from across the hall.
          </p>
        </div>

        <section className="sfp-concourse">
          <figure className="sfp-chart" aria-labelledby="sfp-chart-h">
            <h2 className="sfp-h2" id="sfp-chart-h">
              The shape of the move
            </h2>

            <div className="sfp-ranges" role="group" aria-label="Chart range">
              {RANGES.map((r) => (
                <button
                  className="sfp-rng"
                  type="button"
                  key={r}
                  aria-pressed={r === "6M"}
                  disabled={r === "Total"}
                >
                  {r}
                </button>
              ))}
            </div>

            <svg
              className="sfp-svg"
              viewBox="0 0 900 240"
              preserveAspectRatio="none"
              role="img"
              aria-label="Six months of daily closes for NVDA: broadly rising through two pullbacks, ending at $184.92."
            >
              <defs>
                <pattern id="sfp-cells" width="30" height="24" patternUnits="userSpaceOnUse">
                  <path
                    d="M0 0 H30"
                    fill="none"
                    stroke="rgba(239,230,212,.09)"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d="M0 12 H30"
                    fill="none"
                    stroke="rgba(0,0,0,.45)"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d="M0 0 V24"
                    fill="none"
                    stroke="rgba(239,230,212,.05)"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                </pattern>
              </defs>

              {/* the board face the line is drawn across */}
              <rect x="0" y="0" width="900" height="240" fill="#141820" />
              <rect x="0" y="0" width="900" height="240" fill="url(#sfp-cells)" />

              {/* six months of closes */}
              <path
                d="M20 184.3 L53 191.1 L86 177.6 L119 162 L152 168.7 L185 153 L218 137.4 L251 144.1 L284 157.5 L317 141.8 L350 124 L383 110.5 L416 117.2 L449 130.7 L482 115 L515 97.1 L548 103.8 L581 88.2 L614 72.5 L647 83.7 L680 99.3 L713 90.4 L746 74.7 L779 61.3 L812 77 L845 70.3 L878 63.7"
                fill="none"
                stroke="#efe6d4"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
              {/* the last print — the one amber on this panel */}
              <path
                d="M878 0 V240"
                fill="none"
                stroke="#f2a51c"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            <figcaption className="sfp-cap">
              <span className="sfp-stat">
                <span className="sfp-sq sfp-sq--live" aria-hidden="true" />
                Live · 6 months
              </span>
              <span className="sfp-note">
                Consolidated tape, 15 minutes delayed · adjusted for splits. Total is off:
                the loaded series starts five years back, so there is no total to draw.
              </span>
            </figcaption>
          </figure>

          <div className="sfp-read">
            <h2 className="sfp-h2">How this company earns</h2>
            <p className="sfp-prose">
              NVIDIA sells the accelerators that train and run large models, and increasingly
              the whole rack around them: networking, interconnect, and the software layer
              that makes a cluster behave like one machine. Data-center revenue is the
              business now; gaming, visualization and automotive are rounding errors beside
              it. The pricing power is CUDA — fifteen years of libraries and tooling that a
              competitor cannot ship at any price.
            </p>
          </div>
        </section>

        {/* ── research board: tabs, one news line, the filings ───────────── */}
        <section className="sfp-sec" aria-labelledby="sfp-res-h">
          <div className="sfp-sechead">
            <h2 className="sfp-h2" id="sfp-res-h">
              Research
            </h2>
            <p className="sfp-note">
              One of five sections is live. The other four are marked in the same status
              vocabulary the board uses.
            </p>
          </div>

          <nav className="sfp-tabs" aria-label="Research sections">
            {TABS.map((t) => (
              <a
                className="sfp-tab"
                key={t.label}
                href={`?section=${t.label.toLowerCase()}`}
                aria-current={t.live ? "page" : undefined}
              >
                {t.label}
                <span className="sfp-flag">
                  <span
                    className={`sfp-sq ${t.live ? "sfp-sq--live" : "sfp-sq--sample"}`}
                    aria-hidden="true"
                  />
                  {t.live ? "Live · showing" : "Sample"}
                </span>
              </a>
            ))}
          </nav>

          {/* one news line, on the same three columns */}
          <div className="sfp-grid">
            <p className="sfp-g1 sfp-rowlab">News</p>
            <p className="sfp-g2 sfp-headline">
              Microsoft lifts capex guidance again and names accelerator supply as the
              constraint
            </p>
            <div className="sfp-g3">
              <p className="sfp-stat">
                <span className="sfp-sq sfp-sq--live" aria-hidden="true" />
                Bears on
              </p>
              <p className="sfp-qual">Compute buildout · 2h ago</p>
            </div>
          </div>

          <table className="sfp-board sfp-board--filings" role="table" aria-label="Filings">
            <colgroup>
              <col style={{ width: "var(--sfp-c1)" }} />
              <col />
              <col style={{ width: "var(--sfp-c3)" }} />
            </colgroup>
            <thead role="rowgroup">
              <tr role="row">
                <th className="sfp-lab sfp-lab--quiet" scope="col" role="columnheader">
                  Filed
                </th>
                <th className="sfp-lab sfp-lab--quiet sfp-c2" scope="col" role="columnheader">
                  Document
                </th>
                <th className="sfp-lab sfp-lab--quiet sfp-c3" scope="col" role="columnheader">
                  Read it
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {FILINGS.map((f) => (
                <tr role="row" key={f.form + f.date}>
                  <th className="sfp-c1 sfp-rowlab" scope="row" role="rowheader">
                    {f.form}
                    <small>{f.date}</small>
                  </th>
                  <td className="sfp-c2" role="cell">
                    <h3 className="sfp-filetitle">{f.title}</h3>
                  </td>
                  <td className="sfp-c3" role="cell">
                    <span className="sfp-acts">
                      <button
                        className={`sfp-btn${f.newest ? " sfp-btn--primary" : ""}`}
                        type="button"
                      >
                        Biggest takeaways
                      </button>
                      <span className="sfp-cost">est. cost {f.cost}</span>
                      <button className="sfp-btn sfp-btn--quiet" type="button">
                        Open on EDGAR
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* ── the key: the board's whole status vocabulary, spelled out ──── */}
        <section className="sfp-key" aria-labelledby="sfp-key-h">
          <h2 className="sfp-h2" id="sfp-key-h">
            The key
          </h2>
          <div className="sfp-keygrid">
            <div className="sfp-keyrow">
              <p className="sfp-stat">
                <span className="sfp-sq sfp-sq--live" aria-hidden="true" />
                Live
              </p>
              <p className="sfp-note">
                Computed now, from the source named in the row: the consolidated tape, daily
                bars, or a filing.
              </p>
            </div>
            <div className="sfp-keyrow">
              <p className="sfp-stat sfp-stat--sample">
                <span className="sfp-sq sfp-sq--sample" aria-hidden="true" />
                Sample
              </p>
              <p className="sfp-note">
                Invented for this build. Hatched, and it says the word — a sample number is
                never dressed as a live one.
              </p>
            </div>
            <div className="sfp-keyrow">
              <p className="sfp-stat">
                <span className="sfp-sq sfp-sq--none" aria-hidden="true" />
                No thesis
              </p>
              <p className="sfp-note">
                Nothing is attached to this security yet, so the row runs blank rather than
                guessing.
              </p>
            </div>
          </div>
          <p className="sfp-foot">
            Conviction reads. No order can be placed from this page and no position can be
            changed here. Design lab concept 8 — split-flap.
          </p>
        </section>
      </main>
    </div>
  );
}
