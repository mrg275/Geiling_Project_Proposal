/* Design lab · concept 6 · "TAPE"
 *
 * Direction: neo-brutalist packing-tape / crate-label. Mood: blunt, industrial,
 * loud. The layout model is a stack of full-bleed slabs butted directly against
 * each other, and the thing that holds the stack together is the provenance:
 * every seam between two slabs is a black strip naming where the figures above
 * it came from. Anything invented takes an overprinted rotated SAMPLE stamp.
 *
 * This is the lab's control experiment on loudness, built honestly so the test
 * is fair. One static state: Filings tab active, 6M range active.
 *
 * Server component. No hooks, no client JS. All styling scoped to `tpe-`.
 */

export const metadata = { title: "Tape · Design lab" };

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap');

.tpe-root{
  position:fixed; inset:0; overflow:auto; z-index:50;

  /* ---- COLOUR ROLES ------------------------------------------------------
     Five flats, no gradients, no tints. Hierarchy is carried by SIZE and by
     inversion, never by fading text out — nothing on this page is faint.
     Contrast checked: ink on paper 17.4:1 · ink on yellow 13.7:1 ·
     ink on orange 5.9:1 (so orange always takes BLACK text) ·
     paper on blue 7.3:1 (so blue always takes PAPER text).            */
  --tpe-ink:#0B0B0B;          /* stencil black */
  --tpe-paper:#F4F1E8;        /* kraft off-white */
  --tpe-orange:#FF4A0D;       /* hazard tape — the one accent that acts */
  --tpe-blue:#1B36F5;         /* ink stamp blue — live / structural */
  --tpe-yellow:#FFD400;       /* warning label — sample / your money */

  --tpe-bw:3px;               /* every border on the page */
  --tpe-off:6px;              /* hard offset shadow, zero blur */
  --tpe-pad:clamp(16px,3vw,44px);

  /* ---- TYPE ROLES --------------------------------------------------------
     Two faces only. Archivo (condensed 900 for structure, 400 for prose) and
     DM Mono for every numeral on the page without exception.               */
  --tpe-mega:clamp(96px,20vw,300px);
  --tpe-price:clamp(42px,8vw,96px);
  --tpe-head:clamp(25px,4.2vw,54px);
  --tpe-fig:clamp(30px,4vw,52px);
  --tpe-body:clamp(16px,0.5vw + 13px,17.5px);

  --tpe-sans:Archivo,"Helvetica Neue",Helvetica,Arial,sans-serif;
  --tpe-mono:var(--font-dm-mono),ui-monospace,"SFMono-Regular",Menlo,monospace;

  background:var(--tpe-paper);
  color:var(--tpe-ink);
  font-family:var(--tpe-sans);
  font-size:var(--tpe-body);
  line-height:1.5;
  -webkit-text-size-adjust:100%;
}
.tpe-stack{overflow-x:clip;padding-bottom:0}

@media (max-width:620px){
  .tpe-root{--tpe-bw:2px;--tpe-off:4px}
}
@media (prefers-reduced-motion:reduce){
  .tpe-root *{transition:none !important}
}

/* ---- DEFENSIVE RESET ----------------------------------------------------
   globals.css styles bare elements: p gets max-width 70ch, a gets the app's
   accent colour, table cells are right-aligned with a 520px min-width. None of
   that belongs here. :where() keeps this reset at zero specificity for the
   element part, so every class below still wins over it.                 */
.tpe-root :where(h1,h2,h3,p,ul,li,figure,figcaption,blockquote){margin:0;padding:0;max-width:none}
.tpe-root :where(ul){list-style:none}
.tpe-root :where(a){color:inherit;text-decoration:none}
.tpe-root :where(a):hover,.tpe-root :where(a):focus{color:inherit;text-decoration:none}
.tpe-root :where(table){min-width:0;width:100%}
.tpe-root :where(th,td){text-align:left;white-space:normal;padding:0;border:0;
  color:inherit;font-size:inherit;font-weight:inherit}
.tpe-root :where(button,input){font:inherit;color:inherit;border-radius:0}

.tpe-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;
  overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}

.tpe-root :focus-visible{outline:4px solid var(--tpe-blue);outline-offset:3px}
.tpe-onblue :focus-visible,.tpe-onorange :focus-visible{outline-color:var(--tpe-yellow)}

/* ---- SLABS + SEAMS ------------------------------------------------------- */
.tpe-slab{padding:calc(var(--tpe-pad) * 0.9) var(--tpe-pad);border-bottom:var(--tpe-bw) solid var(--tpe-ink)}
.tpe-seam{
  background:var(--tpe-ink);color:var(--tpe-paper);
  font-family:var(--tpe-mono);font-size:11px;line-height:1.45;
  letter-spacing:.085em;text-transform:uppercase;
  padding:8px var(--tpe-pad);margin:0;
  border-bottom:var(--tpe-bw) solid var(--tpe-ink);
}
.tpe-seam b{color:var(--tpe-yellow);font-weight:400}
.tpe-seam--deep{padding-bottom:32px}

/* ---- TYPE MATERIAL ------------------------------------------------------ */
.tpe-lab{font-family:var(--tpe-mono);font-size:11.5px;letter-spacing:.11em;
  text-transform:uppercase;margin:0}
.tpe-h{font-family:var(--tpe-sans);font-weight:900;font-stretch:76%;
  font-size:var(--tpe-head);line-height:.86;letter-spacing:-.015em;
  text-transform:uppercase;margin:0}
.tpe-fig{font-family:var(--tpe-mono);font-weight:500;font-size:var(--tpe-fig);
  line-height:1;letter-spacing:-.02em;margin:0;font-variant-numeric:tabular-nums}
.tpe-mono{font-family:var(--tpe-mono);margin:0;font-variant-numeric:tabular-nums}

/* ---- STAMPS: the provenance vocabulary --------------------------------- */
.tpe-stamp{
  display:inline-block;font-family:var(--tpe-mono);font-size:11px;
  letter-spacing:.12em;text-transform:uppercase;padding:3px 8px;
  border:var(--tpe-bw) solid var(--tpe-ink);white-space:nowrap;
  vertical-align:middle;
}
.tpe-stamp--live{background:var(--tpe-blue);color:var(--tpe-paper);
  border-color:var(--tpe-ink);transform:rotate(-3deg);
  box-shadow:3px 3px 0 var(--tpe-ink)}
.tpe-stamp--samp{background:var(--tpe-orange);color:var(--tpe-ink);
  transform:rotate(-4deg);box-shadow:3px 3px 0 var(--tpe-ink)}
.tpe-stamp--mini{font-size:9.5px;padding:2px 5px;letter-spacing:.09em;
  border-width:2px;box-shadow:2px 2px 0 var(--tpe-ink)}

/* ---- BAND 0: nav tape -------------------------------------------------- */
.tpe-chrome{
  background:var(--tpe-ink);color:var(--tpe-paper);
  border-bottom:var(--tpe-bw) solid var(--tpe-ink);
  display:flex;flex-wrap:wrap;align-items:stretch;gap:0;
}
.tpe-mark{
  font-weight:900;font-stretch:70%;text-transform:uppercase;letter-spacing:.02em;
  font-size:20px;line-height:1;display:flex;align-items:center;
  padding:0 16px;background:var(--tpe-yellow);color:var(--tpe-ink);
  min-height:48px;flex:0 0 auto;
}
.tpe-sections{display:flex;flex:1 1 320px;min-width:0;flex-wrap:wrap}
.tpe-sections a{
  display:flex;align-items:center;gap:7px;min-height:48px;padding:0 14px;
  color:var(--tpe-paper);text-decoration:none;
  font-family:var(--tpe-mono);font-size:11.5px;letter-spacing:.1em;
  text-transform:uppercase;border-right:var(--tpe-bw) solid #6A6A6A;
  transition:background 90ms linear,color 90ms linear;
}
.tpe-sections a:first-child{border-left:var(--tpe-bw) solid #6A6A6A}
.tpe-sections a:hover{background:var(--tpe-paper);color:var(--tpe-ink)}
.tpe-sections a:active{background:var(--tpe-yellow);color:var(--tpe-ink)}
.tpe-sections a[aria-current="page"]{background:var(--tpe-orange);color:var(--tpe-ink);font-weight:500}
.tpe-sections a[aria-current="page"]::before{content:"";width:9px;height:9px;background:var(--tpe-ink);flex:0 0 auto}
.tpe-sections a kbd{font-family:var(--tpe-mono);font-size:10px;background:none;
  border:0;padding:0;color:inherit}

.tpe-search{display:flex;align-items:center;gap:0;flex:0 0 auto;min-height:48px;
  padding:6px 10px 6px 0;border-left:var(--tpe-bw) solid #6A6A6A}
.tpe-search label{font-family:var(--tpe-mono);font-size:10.5px;letter-spacing:.1em;
  text-transform:uppercase;padding:0 10px;color:var(--tpe-paper)}
.tpe-search input[type="search"]{
  font-family:var(--tpe-mono);font-size:15px;font-weight:500;letter-spacing:.12em;
  text-transform:uppercase;width:9ch;min-height:44px;padding:0 10px;line-height:1;
  background:var(--tpe-paper);color:var(--tpe-ink);
  border:var(--tpe-bw) solid var(--tpe-paper);border-radius:0;
  -webkit-appearance:none;appearance:none;
}

/* ---- BAND 1: identity + price ------------------------------------------ */
.tpe-id{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);
  gap:var(--tpe-pad);align-items:end;padding-bottom:0}
.tpe-ticker{
  font-weight:900;font-stretch:64%;font-size:var(--tpe-mega);line-height:.74;
  letter-spacing:-.045em;text-transform:uppercase;margin:0 0 -.06em -.03em;
}
.tpe-ident{font-family:var(--tpe-mono);font-size:11.5px;letter-spacing:.07em;
  text-transform:uppercase;margin:14px 0 0;max-width:62ch}
.tpe-ident span{padding:0 3px}
.tpe-price-row{display:flex;flex-wrap:wrap;align-items:flex-end;gap:12px}
.tpe-price{font-family:var(--tpe-mono);font-weight:500;font-size:var(--tpe-price);
  line-height:.9;letter-spacing:-.04em;margin:0;font-variant-numeric:tabular-nums}
.tpe-chg{
  font-family:var(--tpe-mono);font-weight:500;font-size:clamp(17px,1.9vw,26px);
  background:var(--tpe-yellow);color:var(--tpe-ink);
  border:var(--tpe-bw) solid var(--tpe-ink);box-shadow:var(--tpe-off) var(--tpe-off) 0 var(--tpe-ink);
  padding:4px 10px;margin:0 var(--tpe-off) var(--tpe-off) 0;transform:rotate(-1.2deg);
}
.tpe-after{font-family:var(--tpe-mono);font-size:12px;letter-spacing:.07em;
  text-transform:uppercase;margin:14px 0 0;padding-top:9px;
  border-top:2px dashed var(--tpe-ink);max-width:40ch}

/* ---- BAND 2: conviction slot + held ------------------------------------ */
.tpe-pair{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);
  border-bottom:var(--tpe-bw) solid var(--tpe-ink)}
.tpe-half{padding:calc(var(--tpe-pad) * 0.9) var(--tpe-pad)}
.tpe-onblue{background:var(--tpe-blue);color:var(--tpe-paper);
  border-right:var(--tpe-bw) solid var(--tpe-ink)}
.tpe-onyellow{background:var(--tpe-yellow);color:var(--tpe-ink);position:relative;overflow:hidden}
.tpe-empty{font-weight:900;font-stretch:72%;font-size:clamp(28px,3.6vw,46px);
  line-height:.9;letter-spacing:-.02em;text-transform:uppercase;margin:12px 0 0;max-width:22ch}
.tpe-btn-ghost{
  display:inline-flex;align-items:center;justify-content:center;min-height:48px;
  margin:20px 0 0;padding:0 18px;cursor:pointer;
  background:transparent;color:var(--tpe-paper);
  border:var(--tpe-bw) solid var(--tpe-paper);border-radius:0;
  font-family:var(--tpe-mono);font-size:13px;letter-spacing:.11em;text-transform:uppercase;
  box-shadow:var(--tpe-off) var(--tpe-off) 0 var(--tpe-ink);
  transition:transform 90ms cubic-bezier(.2,0,0,1),box-shadow 90ms cubic-bezier(.2,0,0,1),background 90ms linear;
}
.tpe-btn-ghost:hover{background:var(--tpe-paper);color:var(--tpe-blue)}
.tpe-btn-ghost:active{transform:translate(var(--tpe-off),var(--tpe-off));box-shadow:0 0 0 var(--tpe-ink)}
.tpe-slots{list-style:none;margin:26px 0 0;padding:0;display:grid;gap:10px;max-width:56ch}
.tpe-slots li{border:2px dashed var(--tpe-paper);padding:9px 11px}
.tpe-slots .tpe-lab{opacity:1;font-size:10.5px}
.tpe-slots p{margin:3px 0 0;font-size:14px;line-height:1.35}
.tpe-slots-note{font-family:var(--tpe-mono);font-size:11px;letter-spacing:.07em;
  text-transform:uppercase;margin:12px 0 0}

.tpe-held-card{
  position:relative;display:inline-block;margin:14px 0 0;
  background:var(--tpe-paper);border:var(--tpe-bw) solid var(--tpe-ink);
  box-shadow:calc(var(--tpe-off) + 2px) calc(var(--tpe-off) + 2px) 0 var(--tpe-ink);
  /* Bottom padding reserves blank stock for the overprint. The stamp hangs
     -20px below the card and stands ~48px tall, so it reaches ~28px up into
     it; at the old 16px the stamp landed on "$48,210 · +186.3%" instead of
     on stock, obscuring the figure it was meant to qualify. */
  padding:14px 18px 48px;transform:rotate(-1.1deg);max-width:100%;
}
.tpe-held-card .tpe-mono{font-size:15px;letter-spacing:.02em;margin-top:8px}
.tpe-overprint{
  position:absolute;right:-18px;bottom:-20px;
  font-weight:900;font-stretch:78%;font-size:clamp(22px,2.6vw,34px);line-height:1;
  letter-spacing:.06em;text-transform:uppercase;
  background:var(--tpe-orange);color:var(--tpe-ink);
  border:var(--tpe-bw) solid var(--tpe-ink);padding:4px 12px 5px;
  transform:rotate(-7deg);box-shadow:5px 5px 0 var(--tpe-ink);
}
.tpe-taperun{
  position:relative;margin:38px -40% 0;padding:7px 0;
  background:var(--tpe-orange);color:var(--tpe-ink);
  border-top:var(--tpe-bw) solid var(--tpe-ink);border-bottom:var(--tpe-bw) solid var(--tpe-ink);
  transform:rotate(-2.4deg);white-space:nowrap;overflow:hidden;
  font-family:var(--tpe-mono);font-size:12px;letter-spacing:.14em;text-transform:uppercase;
}

/* ---- BAND 3: chart ----------------------------------------------------- */
.tpe-chart-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;
  gap:18px;margin-bottom:18px}
.tpe-ranges{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));
  border:var(--tpe-bw) solid var(--tpe-ink);width:min(100%,520px);
  box-shadow:var(--tpe-off) var(--tpe-off) 0 var(--tpe-ink);margin-right:var(--tpe-off);margin-bottom:var(--tpe-off)}
.tpe-range{
  position:relative;min-height:46px;padding:0 2px;cursor:pointer;border-radius:0;
  background:var(--tpe-paper);color:var(--tpe-ink);border:0;
  border-left:var(--tpe-bw) solid var(--tpe-ink);
  font-family:var(--tpe-mono);font-size:clamp(10.5px,1vw,12.5px);
  letter-spacing:.04em;text-transform:uppercase;
  transition:background 90ms linear,color 90ms linear;
}
.tpe-range:first-child{border-left:0}
.tpe-range:hover{background:var(--tpe-yellow)}
.tpe-range:active{background:var(--tpe-ink);color:var(--tpe-paper)}
.tpe-range[aria-pressed="true"]{background:var(--tpe-ink);color:var(--tpe-paper);font-weight:500}
.tpe-range[aria-pressed="true"]::after{content:"";position:absolute;left:0;right:0;bottom:0;
  height:5px;background:var(--tpe-orange)}
/* The chart's caption IS this slab's seam, so the slab gives up its own bottom
   edge and lets the figcaption be the weld. */
.tpe-chart-slab{padding-bottom:0;border-bottom:0}
.tpe-chartfig{margin:0}
.tpe-chartwrap{position:relative;border:var(--tpe-bw) solid var(--tpe-ink);
  background:var(--tpe-paper)}
.tpe-chartwrap svg{display:block;width:100%}
/* Chart annotations are HTML at percentage positions, not SVG text: the plot is
   drawn with preserveAspectRatio="none" so it fills any box, and stretched
   lettering is the one kind of ugly this direction does not want. */
.tpe-chart-hi,.tpe-chart-last{
  position:absolute;font-family:var(--tpe-mono);font-size:11.5px;font-weight:500;
  letter-spacing:.07em;text-transform:uppercase;margin:0;padding:4px 8px;
  border:2px solid var(--tpe-ink);white-space:nowrap;
}
.tpe-chart-hi{top:7.4%;left:10px;transform:translateY(-50%);
  background:var(--tpe-paper);color:var(--tpe-ink)}
.tpe-chart-last{top:26.3%;right:10px;transform:translateY(-50%) rotate(-3deg);
  background:var(--tpe-blue);color:var(--tpe-paper);box-shadow:4px 4px 0 var(--tpe-ink)}
.tpe-bleed{margin-left:calc(-1 * var(--tpe-pad));margin-right:calc(-1 * var(--tpe-pad))}
.tpe-xaxis{display:flex;justify-content:space-between;font-family:var(--tpe-mono);
  font-size:11px;letter-spacing:.07em;text-transform:uppercase;margin:7px 0 0}

/* ---- BAND 4: pinned figures ------------------------------------------- */
.tpe-figs{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:0}
.tpe-figcell{padding:calc(var(--tpe-pad) * 0.9) var(--tpe-pad)}
.tpe-figcell + .tpe-figcell{border-left:var(--tpe-bw) solid var(--tpe-ink)}
.tpe-figcell h3{margin:0 0 16px;font-family:var(--tpe-mono);font-size:11.5px;
  letter-spacing:.11em;text-transform:uppercase;font-weight:400;
  border-bottom:2px solid var(--tpe-ink);padding-bottom:7px}
.tpe-figrow{display:flex;flex-wrap:wrap;align-items:baseline;gap:10px}
.tpe-note{font-family:var(--tpe-mono);font-size:11px;letter-spacing:.07em;
  text-transform:uppercase;margin:9px 0 0;max-width:46ch}
.tpe-track{position:relative;height:30px;margin:16px 0 0;
  border:var(--tpe-bw) solid var(--tpe-ink);background:var(--tpe-paper)}
.tpe-trackfill{position:absolute;inset:0 22% 0 0;background:var(--tpe-ink)}
.tpe-trackpost{position:absolute;top:-8px;bottom:-8px;left:78%;width:7px;
  margin-left:-3px;background:var(--tpe-orange);border:2px solid var(--tpe-ink)}
.tpe-ends{display:flex;justify-content:space-between;gap:12px;margin:14px 0 0}

/* ---- BAND 5: how it earns --------------------------------------------- */
.tpe-earn{display:grid;grid-template-columns:minmax(0,64ch) minmax(0,1fr);gap:var(--tpe-pad)}
.tpe-earn h2{margin:-.06em 0 18px -.02em;font-stretch:66%;font-size:clamp(34px,6vw,86px)}
/* 62ch in Archivo lands at roughly 70 characters a line — a reading measure, in
   a direction that would happily have run it to the full 1352px. */
.tpe-prose{margin:0;max-width:62ch;font-size:var(--tpe-body);line-height:1.62}
.tpe-prose + .tpe-prose{margin-top:14px}
.tpe-pull{
  align-self:center;margin:0;
  font-weight:900;font-stretch:70%;font-size:clamp(28px,3.4vw,46px);line-height:.92;
  letter-spacing:-.02em;text-transform:uppercase;
  border-top:var(--tpe-bw) solid var(--tpe-ink);border-bottom:var(--tpe-bw) solid var(--tpe-ink);
  padding:16px 0;
}
.tpe-pull span{background:var(--tpe-yellow);box-shadow:0 0 0 4px var(--tpe-yellow)}

/* ---- BAND 6: news ----------------------------------------------------- */
.tpe-onorange{background:var(--tpe-orange);color:var(--tpe-ink)}
.tpe-news{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 18px;align-items:start}
.tpe-news-tag{font-family:var(--tpe-mono);font-size:11px;letter-spacing:.11em;
  text-transform:uppercase;background:var(--tpe-ink);color:var(--tpe-orange);
  padding:5px 9px;margin:0}
.tpe-news h2{margin:0 0 6px;font-size:11.5px;font-family:var(--tpe-mono);font-weight:400;
  letter-spacing:.11em;text-transform:uppercase;font-stretch:100%}
.tpe-news p.tpe-headline{margin:0;font-weight:900;font-stretch:84%;
  font-size:clamp(19px,2.1vw,27px);line-height:1.08;letter-spacing:-.01em;max-width:52ch}
.tpe-news-meta{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin:12px 0 0;
  font-family:var(--tpe-mono);font-size:11.5px;letter-spacing:.08em;text-transform:uppercase}

/* ---- BAND 7: research tabs + filings ---------------------------------- */
/* The one deliberate off-register break: the tab row rises out of its own slab
   and sits across the black seam above it, in the empty space that seam was
   given for exactly this. It covers no words. */
.tpe-tabs{display:flex;flex-wrap:wrap;gap:10px;position:relative;z-index:1;
  margin:calc(-1 * var(--tpe-pad) * 0.9 - 24px) 0 0}
.tpe-tabs a{
  display:inline-flex;align-items:center;gap:7px;min-height:46px;padding:0 14px;
  text-decoration:none;background:var(--tpe-paper);color:var(--tpe-ink);
  border:var(--tpe-bw) solid var(--tpe-ink);
  box-shadow:var(--tpe-off) var(--tpe-off) 0 var(--tpe-ink);
  font-family:var(--tpe-mono);font-size:12.5px;letter-spacing:.1em;text-transform:uppercase;
  transition:transform 90ms cubic-bezier(.2,0,0,1),box-shadow 90ms cubic-bezier(.2,0,0,1),background 90ms linear;
}
.tpe-tabs a:hover{background:var(--tpe-yellow)}
.tpe-tabs a:active{transform:translate(var(--tpe-off),var(--tpe-off));box-shadow:0 0 0 var(--tpe-ink)}
/* Current location, marked three ways so none of them is doing it alone:
   inversion, a filled square, and aria-current. The paper border and the blue
   offset keep it legible on paper AND on the black seam it sits across. */
.tpe-tabs a[aria-current="page"]{background:var(--tpe-ink);color:var(--tpe-paper);
  font-weight:500;border-color:var(--tpe-paper);
  box-shadow:var(--tpe-off) var(--tpe-off) 0 var(--tpe-blue)}
.tpe-tabs a[aria-current="page"]:hover{background:var(--tpe-ink)}
.tpe-tabs a[aria-current="page"]::before{content:"";width:9px;height:9px;
  background:var(--tpe-paper);flex:0 0 auto}

.tpe-ftable{width:100%;border-collapse:collapse;margin:0;
  border:var(--tpe-bw) solid var(--tpe-ink);background:var(--tpe-paper)}
.tpe-ftable caption{text-align:left;max-width:68ch;margin:0 0 16px;
  font-size:15px;line-height:1.5}
.tpe-ftable th,.tpe-ftable td{text-align:left;vertical-align:top;
  padding:16px 14px;border-bottom:2px solid var(--tpe-ink)}
.tpe-ftable thead th{background:var(--tpe-ink);color:var(--tpe-paper);
  font-family:var(--tpe-mono);font-size:11px;font-weight:400;letter-spacing:.11em;
  text-transform:uppercase;border-bottom:var(--tpe-bw) solid var(--tpe-ink);padding:9px 14px}
.tpe-ftable tbody tr:last-child th,.tpe-ftable tbody tr:last-child td{border-bottom:0}
.tpe-ftable tbody th{font-family:var(--tpe-mono);font-size:14.5px;font-weight:500;
  letter-spacing:.03em;white-space:nowrap;background:var(--tpe-yellow);
  border-right:2px solid var(--tpe-ink)}
.tpe-ftable td p{margin:0;max-width:48ch;line-height:1.4;font-size:15px}
.tpe-cost{font-family:var(--tpe-mono);font-size:17px;font-weight:500;white-space:nowrap}
/* Shadow budget: the offset is paid for in the gap and the padding, so nothing
   lands on top of anything. */
.tpe-acts{display:flex;flex-wrap:wrap;gap:14px calc(var(--tpe-off) + 14px);
  padding-right:var(--tpe-off);padding-bottom:var(--tpe-off)}

.tpe-btn{
  display:inline-flex;align-items:center;justify-content:center;min-height:48px;
  padding:0 16px;cursor:pointer;border-radius:0;white-space:nowrap;
  font-family:var(--tpe-sans);font-weight:900;font-stretch:80%;font-size:14.5px;
  letter-spacing:.055em;text-transform:uppercase;
  transition:transform 90ms cubic-bezier(.2,0,0,1),box-shadow 90ms cubic-bezier(.2,0,0,1),background 90ms linear;
}
.tpe-btn--primary{background:var(--tpe-orange);color:var(--tpe-ink);
  border:var(--tpe-bw) solid var(--tpe-ink);
  box-shadow:var(--tpe-off) var(--tpe-off) 0 var(--tpe-ink)}
.tpe-btn--primary:hover{background:var(--tpe-yellow)}
.tpe-btn--primary:active{transform:translate(var(--tpe-off),var(--tpe-off));box-shadow:0 0 0 var(--tpe-ink)}
.tpe-btn--primary:disabled{cursor:not-allowed;background:var(--tpe-paper);color:#3F3A33;
  border-style:dashed;box-shadow:none;font-stretch:100%;font-weight:700}
.tpe-btn--secondary{background:var(--tpe-paper);color:var(--tpe-ink);
  border:var(--tpe-bw) solid var(--tpe-ink);text-decoration:none;
  font-weight:700;font-stretch:100%;font-size:13px;letter-spacing:.09em;
  font-family:var(--tpe-mono);box-shadow:none}
.tpe-btn--secondary:hover{background:var(--tpe-ink);color:var(--tpe-paper)}
.tpe-btn--secondary:active{transform:translate(2px,2px)}

.tpe-ceiling{margin:18px 0 0;font-family:var(--tpe-mono);font-size:11.5px;
  letter-spacing:.07em;text-transform:uppercase;max-width:60ch;
  border-left:var(--tpe-bw) solid var(--tpe-ink);padding-left:11px}

/* ---- closing tape ---------------------------------------------------- */
.tpe-close{background:var(--tpe-ink);padding:26px 0 34px;overflow:hidden}
.tpe-close-run{margin:0 -8%;padding:9px 0;background:var(--tpe-yellow);color:var(--tpe-ink);
  border-top:var(--tpe-bw) solid var(--tpe-ink);border-bottom:var(--tpe-bw) solid var(--tpe-ink);
  transform:rotate(-1.4deg);white-space:nowrap;overflow:hidden;text-align:center;
  font-family:var(--tpe-mono);font-size:12.5px;letter-spacing:.16em;text-transform:uppercase}

/* ---- RESPONSIVE: the stack stays a stack, the pairs unbutton --------- */
@media (max-width:1000px){
  .tpe-id{grid-template-columns:1fr;gap:22px;align-items:start;padding-bottom:12px}
  .tpe-earn{grid-template-columns:1fr}
  .tpe-pull{border-bottom:0;padding-bottom:0}
}
@media (max-width:860px){
  .tpe-pair{grid-template-columns:1fr}
  .tpe-onblue{border-right:0;border-bottom:var(--tpe-bw) solid var(--tpe-ink)}
  .tpe-figs{grid-template-columns:1fr}
  .tpe-figcell + .tpe-figcell{border-left:0;border-top:var(--tpe-bw) solid var(--tpe-ink)}
  .tpe-ranges{width:100%}
}
@media (max-width:760px){
  .tpe-ftable{border:0;background:none}
  .tpe-ftable caption{display:block;margin-bottom:14px}
  .tpe-ftable thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .tpe-ftable,.tpe-ftable tbody,.tpe-ftable tr,.tpe-ftable th,.tpe-ftable td{display:block;width:auto}
  .tpe-ftable tr{border:var(--tpe-bw) solid var(--tpe-ink);background:var(--tpe-paper);
    margin-bottom:calc(var(--tpe-off) + 14px);
    box-shadow:var(--tpe-off) var(--tpe-off) 0 var(--tpe-ink)}
  .tpe-ftable tbody th{border-right:0;border-bottom:var(--tpe-bw) solid var(--tpe-ink);
    white-space:normal;font-size:16px}
  .tpe-ftable td{border-bottom:2px dashed var(--tpe-ink)}
  .tpe-ftable td::before{content:attr(data-label);display:block;
    font-family:var(--tpe-mono);font-size:10.5px;letter-spacing:.11em;
    text-transform:uppercase;margin-bottom:6px}
  .tpe-acts{padding-bottom:0}
  .tpe-tabs{gap:8px}
  .tpe-taperun{margin-left:-60%;margin-right:-60%}
}
@media (max-width:620px){
  .tpe-mark{flex:1 1 100%;justify-content:flex-start}
  .tpe-sections{flex:1 1 100%}
  .tpe-sections a{flex:1 1 auto;justify-content:center;border-left:0;padding:0 10px}
  .tpe-sections a:first-child{border-left:0}
  .tpe-sections a kbd{display:none}
  .tpe-search{flex:1 1 100%;border-top:var(--tpe-bw) solid #6A6A6A;
    border-left:0;padding:8px 10px}
  .tpe-search input[type="search"]{flex:1 1 auto;width:auto}
  .tpe-overprint{right:-10px;bottom:-14px}
  .tpe-ends{display:grid;grid-template-columns:1fr;gap:10px}
}
`;

/* 6 months of daily closes, drawn as a hard stepped line — no smoothing,
   because a step is what the data actually is. */
const STEP =
  "M20,180 H58 V172 H97 V160 H135 V139 H174 V146 H212 V161 H250 V168 H289 V155 " +
  "H327 V144 H366 V150 H404 V134 H442 V121 H481 V105 H519 V114 H558 V127 H596 V119 " +
  "H634 V104 H673 V90 H711 V97 H750 V83 H788 V69 H826 V63 H865 V75 H903 V81 H942 V69 H980 V71";

const RANGES = ["1D", "5D", "1M", "6M", "YTD", "5Y", "Total"];

const SECTIONS = [
  { k: "1", label: "Securities", href: "/securities", here: true },
  { k: "2", label: "Portfolio", href: "/", here: false },
  { k: "3", label: "Convictions", href: "/convictions", here: false },
  { k: "4", label: "News", href: "/news", here: false },
  { k: "5", label: "Emerging", href: "/emerging", here: false },
];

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
    what: "Quarterly report for the period ended September 28, 2026",
    cost: "~$0.10",
    edgar:
      "https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=0001045810&type=10-Q",
  },
  {
    form: "8-K",
    date: "2026-10-26",
    what: "Results of Operations and Financial Condition (Item 2.02)",
    cost: "~$0.05",
    edgar:
      "https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=0001045810&type=8-K",
  },
  {
    form: "10-K",
    date: "2026-02-21",
    what: "Annual report for the fiscal year ended January 26, 2026",
    cost: "~$0.32",
    edgar:
      "https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=0001045810&type=10-K",
  },
];

export default function TapeConcept() {
  return (
    <div className="tpe-root">
      <style>{CSS}</style>

      <div className="tpe-stack">
        {/* ========== BAND 0 — nav tape, search, current location ========== */}
        <div className="tpe-chrome">
          <span className="tpe-mark">Conviction</span>
          <nav className="tpe-sections" aria-label="Sections">
            {SECTIONS.map((s) => (
              <a key={s.label} href={s.href} aria-current={s.here ? "page" : undefined}>
                <kbd>{s.k}</kbd>
                {s.label}
              </a>
            ))}
          </nav>
          <form className="tpe-search" role="search" action="/securities">
            <label htmlFor="tpe-q">Find a ticker</label>
            <input id="tpe-q" name="q" type="search" defaultValue="NVDA" spellCheck={false} />
          </form>
        </div>

        {/* ========== BAND 1 — identity and price ========== */}
        <section className="tpe-slab tpe-id" aria-labelledby="tpe-h1">
          <div>
            <h1 className="tpe-ticker" id="tpe-h1">
              NVDA
            </h1>
            <p className="tpe-ident">
              NVIDIA Corporation<span>·</span>Semiconductors &amp; Related Devices
              <span>·</span>Nasdaq<span>·</span>CIK 1045810<span>·</span>Fiscal year end 01/26
            </p>
          </div>
          <div>
            <h2 className="tpe-sr">Last price</h2>
            <p className="tpe-lab">Last</p>
            <div className="tpe-price-row">
              <p className="tpe-price">$184.92</p>
              <p className="tpe-chg">+1.34%</p>
              <span className="tpe-stamp tpe-stamp--live">Live</span>
            </div>
            <p className="tpe-after">After hours $186.10 +0.64%</p>
          </div>
        </section>
        <p className="tpe-seam">
          Source — consolidated tape, 15 min delayed · 3:58pm ET · live quote, not a close
        </p>

        {/* ========== BAND 2 — the slot a broker would fill, and the stake ========== */}
        <div className="tpe-pair">
          <section className="tpe-half tpe-onblue">
            <h2 className="tpe-h">Conviction</h2>
            <p className="tpe-empty">No conviction attached.</p>
            <button type="button" className="tpe-btn-ghost">
              Attach a thesis
            </button>
            <ul className="tpe-slots">
              <li>
                <p className="tpe-lab">Slot 1 — which bet this is</p>
                <p>Conviction dot + name goes here</p>
              </li>
              <li>
                <p className="tpe-lab">Slot 2 — exposure</p>
                <p>Share of book this position carries</p>
              </li>
              <li>
                <p className="tpe-lab">Slot 3 — the falsifier</p>
                <p>One line of what would change your mind</p>
              </li>
            </ul>
            <p className="tpe-slots-note">
              Nothing is executed here. This slot holds the reason you own it.
            </p>
          </section>

          <section className="tpe-half tpe-onyellow">
            <h2 className="tpe-h">Held</h2>
            <div className="tpe-held-card">
              <p className="tpe-lab">Weight of book</p>
              <p className="tpe-fig">12.4%</p>
              <p className="tpe-mono">$48,210 · +186.3%</p>
              <strong className="tpe-overprint">Sample</strong>
            </div>
            <p className="tpe-taperun">
              <span aria-hidden="true">
                Sample · not your money · sample · not your money · sample · not your money ·
                sample · not your money · sample · not your money · sample · not your money ·
                sample · not your money
              </span>
            </p>
          </section>
        </div>
        <p className="tpe-seam">
          <b>Sample — invented.</b> No brokerage is connected. This is the only figure on the
          page that claims something about your own money, and it is the one figure that is
          made up.
        </p>

        {/* ========== BAND 3 — the shape of the move ========== */}
        <section className="tpe-slab tpe-chart-slab">
          <div className="tpe-chart-head">
            <h2 className="tpe-h">
              Six
              <br />
              months
            </h2>
            <div role="group" aria-label="Chart range" className="tpe-ranges">
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  className="tpe-range"
                  aria-pressed={r === "6M"}
                >
                  {r === "6M" ? <span className="tpe-sr">Showing </span> : null}
                  {r}
                </button>
              ))}
            </div>
          </div>

          <figure className="tpe-chartfig">
            <div className="tpe-chartwrap">
              <svg
                viewBox="0 0 1000 270"
                role="img"
                aria-label="Daily closing price over six months: 121 dollars in May rising to 190 in early November, with pullbacks to 128 in June and 152 in September. Last 184.92."
                preserveAspectRatio="none"
                style={{ height: "clamp(200px, 25vw, 330px)" }}
              >
                <path d={STEP + " V262 H20 Z"} fill="#FF4A0D" />
                <path
                  d={STEP}
                  fill="none"
                  stroke="#0B0B0B"
                  strokeWidth="5"
                  vectorEffect="non-scaling-stroke"
                />
                {/* 52-week high, as a hard dashed rule */}
                <line
                  x1="0"
                  y1="20"
                  x2="1000"
                  y2="20"
                  stroke="#0B0B0B"
                  strokeWidth="3"
                  strokeDasharray="14 10"
                  vectorEffect="non-scaling-stroke"
                />
                <line
                  x1="0"
                  y1="262"
                  x2="1000"
                  y2="262"
                  stroke="#0B0B0B"
                  strokeWidth="6"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <p className="tpe-chart-hi">52W high $212.19</p>
              <p className="tpe-chart-last">Last $184.92</p>
            </div>
            <div className="tpe-xaxis" aria-hidden="true">
              <span>May 2026</span>
              <span>Jul</span>
              <span>Sep</span>
              <span>Nov 17</span>
            </div>
            <figcaption className="tpe-seam tpe-bleed" style={{ marginTop: "18px" }}>
              Consolidated tape, 15 minutes delayed · adjusted for splits
            </figcaption>
          </figure>
        </section>

        {/* ========== BAND 4 — pinned figures, grouped by question ========== */}
        <div className="tpe-figs">
          <h2 className="tpe-sr">Key figures</h2>
          <section className="tpe-figcell">
            <h3>How big is this business</h3>
            <div className="tpe-figrow">
              <p className="tpe-fig">$4.49T</p>
              <span className="tpe-stamp tpe-stamp--live">Live</span>
            </div>
            <p className="tpe-lab" style={{ marginTop: "10px" }}>
              Market capitalisation
            </p>
            <p className="tpe-note">24.30bn shares · 10-Q · 2026-10-26 · computed, not quoted</p>
          </section>

          <section className="tpe-figcell">
            <h3>Where it sits in its own year</h3>
            <div className="tpe-figrow">
              <p className="tpe-fig">78%</p>
              <span className="tpe-stamp tpe-stamp--live">Live</span>
              <p className="tpe-lab">of the 52-week range</p>
            </div>
            <div className="tpe-track">
              <div className="tpe-trackfill" aria-hidden="true" />
              <div className="tpe-trackpost" aria-hidden="true" />
            </div>
            <div className="tpe-ends">
              <p className="tpe-mono" style={{ fontSize: "15px" }}>
                <span className="tpe-lab">Low</span> $86.62
              </p>
              <p className="tpe-mono" style={{ fontSize: "15px" }}>
                <span className="tpe-lab">Avg volume</span> 214.3M
              </p>
              <p className="tpe-mono" style={{ fontSize: "15px" }}>
                <span className="tpe-lab">High</span> $212.19
              </p>
            </div>
            <p className="tpe-note">Computed from daily bars · adjusted for splits</p>
          </section>
        </div>
        <p className="tpe-seam">
          Five pinned figures on this page and no more — last, market cap, range position,
          volume, held. Everything else is one tab or one seam away.
        </p>

        {/* ========== BAND 5 — the argument ========== */}
        <section className="tpe-slab tpe-earn">
          <div>
            <h2 className="tpe-h">
              How this
              <br />
              company
              <br />
              earns
            </h2>
            <p className="tpe-prose">
              NVIDIA sells the accelerators that train and run large models, and increasingly
              the whole rack around them: networking, interconnect, and the software layer
              that makes a cluster behave like one machine. Data-center revenue is the
              business now; gaming, visualization and automotive are rounding errors beside
              it. The pricing power is CUDA — fifteen years of libraries and tooling that a
              competitor cannot ship at any price.
            </p>
          </div>
          <p className="tpe-pull">
            <span>The pricing power is CUDA.</span>
          </p>
        </section>
        <p className="tpe-seam">
          <b>Sample — written by you, not by a feed.</b> Author&rsquo;s note, last edited by
          hand. No filing says this.
        </p>

        {/* ========== BAND 6 — one headline, not a feed ========== */}
        <section className="tpe-slab tpe-onorange tpe-news">
          <p className="tpe-news-tag">Today</p>
          <div>
            <h2>News</h2>
            <p className="tpe-headline">
              Microsoft lifts capex guidance again and names accelerator supply as the
              constraint
            </p>
            <div className="tpe-news-meta">
              <span>
                Bears on <strong>Compute buildout</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>2h ago</span>
              <span className="tpe-stamp tpe-stamp--samp tpe-stamp--mini">Sample</span>
            </div>
          </div>
        </section>
        <p className="tpe-seam tpe-seam--deep">
          <b>Sample — invented story.</b> No news source is connected yet. One headline here
          by design; the rest lives on News.
        </p>

        {/* ========== BAND 7 — research tabs and filings ========== */}
        <section className="tpe-slab">
          <nav className="tpe-tabs" aria-label="Research sections">
            {TABS.map((t) => (
              <a
                key={t.label}
                href={`?section=${t.label.toLowerCase()}`}
                aria-current={t.live ? "page" : undefined}
              >
                {t.label}
                {t.live ? null : (
                  <span className="tpe-stamp tpe-stamp--samp tpe-stamp--mini">Sample</span>
                )}
              </a>
            ))}
          </nav>

          <h2 className="tpe-h" style={{ margin: "30px 0 18px" }}>
            Filings
          </h2>

          <table className="tpe-ftable">
            <caption>
              Live from EDGAR, newest first. Four of the five tabs above are sample and
              stamped as such; this one is not. The takeaways button is the only control on
              this page that spends money, so the estimate sits beside it.
            </caption>
            <thead>
              <tr>
                <th scope="col">Filing</th>
                <th scope="col">What it is</th>
                <th scope="col">Est. cost</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {FILINGS.map((f, i) => (
                <tr key={f.form + f.date}>
                  <th scope="row">
                    {f.form}
                    <br />
                    {f.date}
                  </th>
                  <td data-label="What it is">
                    <p>{f.what}</p>
                  </td>
                  <td data-label="Est. cost">
                    <span className="tpe-cost">{f.cost}</span>
                  </td>
                  <td data-label="Actions">
                    <div className="tpe-acts">
                      <button type="button" className="tpe-btn tpe-btn--primary">
                        Biggest takeaways
                      </button>
                      <a
                        className="tpe-btn tpe-btn--secondary"
                        href={f.edgar}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open on EDGAR
                        {i === 0 ? <span className="tpe-sr"> — {f.form} {f.date}</span> : null}
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <p className="tpe-ceiling">
            Takeaways are capped at 25 model calls a day. Past the cap the button is disabled
            and says when it resets.
          </p>
        </section>
        <p className="tpe-seam">
          Source — EDGAR full-text filings for CIK 1045810 · live · takeaways are generated
          on request and cached against the accession number
        </p>

        {/* ========== closing tape ========== */}
        <div className="tpe-close">
          <p className="tpe-close-run">
            <span aria-hidden="true">
              Reads only · nothing is executed here · reads only · nothing is executed here ·
              reads only · nothing is executed here · reads only · nothing is executed here
            </span>
          </p>
          <p className="tpe-sr">Conviction reads only. Nothing is ever executed here.</p>
        </div>
      </div>
    </div>
  );
}
