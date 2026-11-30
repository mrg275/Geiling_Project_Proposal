export const metadata = { title: "Docket · Design lab" };

/*  Concept 2 — DOCKET
 *
 *  Mood: adversarial, procedural, grave.
 *  Layout model: a court record. A caption block, then numbered lines of the
 *  record, then lettered exhibits — with every source citation moved into a
 *  real right-hand margin and keyed to the line it qualifies.
 *
 *  The system, decided before any code:
 *    colour   ground #E6E5DF (desk) · sheet #F7F6F2 (document) · ink #15171A
 *             muted #4A4F53 · rule #C3C1B8 / #7C7A71 · one accent #A4201F,
 *             the stamp, spent only on what is disputed, unverified or not on
 *             file — and on the hover/focus state of the one control that
 *             spends money, so the accent still touches the main action.
 *    type     two faces, one rule: FIGURES AND DESIGNATIONS ARE TYPED,
 *             NARRATIVE IS TYPESET. Courier (the face a court transcript is
 *             required to use) carries the ticker, every number, every label
 *             and every citation. A serif carries prose and document titles.
 *    corners  0, everywhere. shadows: none — rules instead.
 *    motion   120ms linear on colour only. Nothing on a record moves.
 */

const CSS = `
.dkt-root{
  --gnd:#E6E5DF; --sheet:#F7F6F2; --ink:#15171A; --ink2:#4A4F53;
  --rule:#C3C1B8; --rule2:#7C7A71; --stamp:#A4201F; --wash:rgba(21,23,26,.055);
  --mono:"Courier New",ui-monospace,"Nimbus Mono PS","DejaVu Sans Mono",monospace;
  --serif:ui-serif,Georgia,"Iowan Old Style","Times New Roman",serif;
  --gut:60px; --marg:352px;
  position:fixed; inset:0; overflow:auto; z-index:50;
  /* The app sets color-scheme:dark on :root, which gives a bare <input> the
     browser's dark UA background — a black box on this cream sheet. */
  color-scheme:light;
  background:var(--gnd); color:var(--ink);
  font-family:var(--serif); font-size:17px; line-height:1.5;
  -webkit-font-smoothing:antialiased;
}
.dkt-root *{box-sizing:border-box}
.dkt-root h1,.dkt-root h2,.dkt-root h3,.dkt-root p,.dkt-root dl,.dkt-root dt,
.dkt-root dd,.dkt-root ul,.dkt-root li,.dkt-root table,.dkt-root figure{margin:0;padding:0}
.dkt-root ul{list-style:none}
/* globals.css sets min-width:520px on every table and white-space:nowrap on
   every cell; both have to be reset or the exhibit register cannot fit 390. */
.dkt-root table{border-collapse:collapse;width:100%;min-width:0}
.dkt-root th,.dkt-root td{white-space:normal}
.dkt-root button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-align:left}
.dkt-root a{color:inherit;text-decoration:none}
/* appearance:none is required as well as a background: the UA paints a dark,
   rounded field because the app declares color-scheme:dark at the root. */
.dkt-root input{font:inherit;color:inherit;appearance:none;-webkit-appearance:none;
  border-radius:0;background-color:transparent}
.dkt-root :focus-visible{outline:2px solid var(--stamp);outline-offset:2px}
.dkt-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}

/* ---- the sheet ------------------------------------------------------- */
.dkt-sheet{
  max-width:1288px;margin:0 auto;min-height:100%;
  background:var(--sheet);border-left:1px solid var(--rule);border-right:1px solid var(--rule);
  padding:0 48px 0;
}

/* ---- caption strip --------------------------------------------------- */
.dkt-top{
  display:flex;flex-wrap:wrap;align-items:flex-end;gap:14px 36px;
  padding:26px 0 18px;border-bottom:1px solid var(--rule);
}
.dkt-mark{font-family:var(--mono);font-size:11.5px;font-weight:700;letter-spacing:.26em;text-transform:uppercase;line-height:1.5}
.dkt-mark b{font-weight:700}
.dkt-mark span{color:var(--ink2);font-weight:400;letter-spacing:.2em}
.dkt-case{font-family:var(--mono);font-size:11.5px;letter-spacing:.14em;color:var(--ink2);text-transform:uppercase}
.dkt-top-sp{flex:1 1 40px}
.dkt-find{display:flex;flex-direction:column;gap:2px;min-width:200px}
.dkt-find-l{font-family:var(--mono);font-size:10.5px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--ink2)}
.dkt-find-i{
  min-height:44px;width:230px;max-width:100%;
  font-family:var(--mono);font-size:17px;font-weight:700;letter-spacing:.12em;
  background:transparent;border:0;border-bottom:2px solid var(--ink);padding:0 4px;
  transition:border-color 120ms linear,background-color 120ms linear;
}
.dkt-find-i:hover{background:var(--wash)}
.dkt-find-i:focus{outline:none;border-bottom-color:var(--stamp);background:var(--wash)}
.dkt-exit{
  font-family:var(--mono);font-size:11.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;
  border-bottom:1px solid var(--rule2);padding:12px 0 2px;min-height:44px;display:inline-flex;align-items:flex-end;
  transition:color 120ms linear,border-color 120ms linear;
}
.dkt-exit:hover{color:var(--stamp);border-bottom-color:var(--stamp)}

/* ---- part headings --------------------------------------------------- */
.dkt-part{
  display:flex;align-items:baseline;justify-content:space-between;gap:20px;flex-wrap:wrap;
  border-top:3px double var(--rule2);padding:34px 0 14px;
}
.dkt-part h2{font-family:var(--mono);font-size:11.5px;font-weight:700;letter-spacing:.26em;text-transform:uppercase}
.dkt-part p{font-family:var(--mono);font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--ink2)}

/* ---- the numbered record --------------------------------------------- */
.dkt-row{display:grid;grid-template-columns:var(--gut) minmax(0,1fr) var(--marg)}
.dkt-row--wide{grid-template-columns:minmax(0,1fr) var(--marg)}
.dkt-no{
  border-right:1px solid var(--rule);border-bottom:1px solid var(--rule);
  padding:20px 14px 20px 0;text-align:right;
  font-family:var(--mono);font-size:12px;font-weight:700;letter-spacing:.08em;color:var(--ink2);
}
.dkt-body{border-bottom:1px solid var(--rule);padding:20px 34px 28px 22px;min-width:0}
.dkt-wide{border-bottom:1px solid var(--rule);min-width:0}
.dkt-marg{border-left:1px solid var(--rule);padding:22px 0 24px 22px}
.dkt-row--flag>.dkt-body{border-left:4px solid var(--stamp);padding-left:18px}

/* a marginal annotation, keyed and hanging */
.dkt-note{font-family:var(--mono);font-size:12.5px;line-height:1.72;color:var(--ink2);padding-left:3.2em;text-indent:-3.2em}
.dkt-note+.dkt-note{margin-top:12px}
.dkt-note b{color:var(--ink);font-weight:700}
.dkt-note i{font-style:normal;color:var(--stamp);font-weight:700;letter-spacing:.1em}
.dkt-key{font-weight:700;color:var(--ink);letter-spacing:.06em}

/* ---- labels, figures ------------------------------------------------- */
.dkt-lab{font-family:var(--mono);font-size:11px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--ink2)}
.dkt-h1{font-family:var(--mono);font-weight:700;font-size:clamp(46px,7.4vw,78px);line-height:.94;letter-spacing:.01em;margin:10px 0 6px}
.dkt-name{font-family:var(--serif);font-size:clamp(21px,2.4vw,27px);line-height:1.2}
.dkt-class{font-family:var(--mono);font-size:12px;line-height:1.7;color:var(--ink2);margin-top:10px}
.dkt-px{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 18px;margin-top:10px}
.dkt-px b{font-family:var(--mono);font-weight:700;font-size:clamp(40px,6.2vw,66px);line-height:1;letter-spacing:-.01em}
.dkt-px i{font-family:var(--mono);font-style:normal;font-weight:700;font-size:clamp(17px,2vw,22px);letter-spacing:.04em}
.dkt-ah{font-family:var(--mono);font-size:12.5px;color:var(--ink2);margin-top:12px;letter-spacing:.04em}
.dkt-fig{font-family:var(--mono);font-weight:700;font-size:clamp(26px,3.4vw,34px);line-height:1.1;letter-spacing:.01em;margin:8px 0 0}
.dkt-sub{font-family:var(--mono);font-size:13px;color:var(--ink2);margin-top:8px;letter-spacing:.04em}

/* ---- a stamp: red, boxed, flat. never rotated, never a seal ---------- */
.dkt-stamp{
  display:inline-block;font-family:var(--mono);font-size:10.5px;font-weight:700;
  letter-spacing:.2em;text-transform:uppercase;color:var(--stamp);
  border:1.5px solid var(--stamp);padding:5px 9px 4px;
}
.dkt-hd{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 20px}
.dkt-hd h3{font-family:var(--mono);font-size:11px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--ink2)}

/* ---- the claim: a form field, blank ---------------------------------- */
.dkt-lead{font-family:var(--serif);font-size:clamp(23px,2.8vw,30px);line-height:1.28;margin:16px 0 4px;max-width:22em}
.dkt-form{margin-top:22px;border-top:1px solid var(--rule)}
.dkt-fr{display:flex;align-items:center;gap:12px;border-bottom:1px solid var(--rule);min-height:46px;padding:6px 0}
.dkt-fr dt{
  display:flex;align-items:center;gap:12px;flex:1 1 auto;min-width:0;
  font-family:var(--mono);font-size:11px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--ink2);
}
.dkt-fr dt::after{content:"";flex:1 1 16px;min-width:14px;border-bottom:1px dotted var(--rule2);transform:translateY(-3px)}
.dkt-leader{flex:1 1 20px;border-bottom:1px dotted var(--rule2);transform:translateY(-3px);min-width:16px;margin:0 12px}
.dkt-fr dd{display:flex;align-items:center;gap:9px;font-family:var(--mono);font-size:13px;color:var(--ink2);letter-spacing:.06em;flex:0 0 auto}
.dkt-dot{width:11px;height:11px;border:1.5px solid var(--rule2);border-radius:50%;display:inline-block;flex:0 0 auto}
.dkt-defeat{margin-top:30px}
.dkt-defeat .dkt-lab{color:var(--ink);font-size:12px;letter-spacing:.24em}
.dkt-blankline{height:0;border-bottom:1px solid var(--ink2);margin-top:34px;max-width:34em}
.dkt-defeat-n{font-family:var(--serif);font-size:16.5px;line-height:1.6;max-width:33em;margin-top:16px;color:var(--ink)}
.dkt-acts{display:flex;flex-wrap:wrap;gap:12px;margin-top:24px}

/* ---- controls -------------------------------------------------------- */
.dkt-btn{
  display:inline-flex;align-items:center;justify-content:center;gap:10px;
  min-height:44px;padding:11px 18px;
  font-family:var(--mono);font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;
  border:1.5px solid var(--ink);
  transition:background-color 120ms linear,color 120ms linear,border-color 120ms linear;
}
.dkt-p{background:var(--ink);color:var(--sheet);border-color:var(--ink)}
.dkt-p:hover{background:var(--stamp);border-color:var(--stamp)}
.dkt-p:active{background:#7C1817;border-color:#7C1817}
.dkt-s{background:transparent;color:var(--ink);border-color:var(--rule2)}
.dkt-s:hover{background:var(--wash);border-color:var(--ink)}
.dkt-s:active{background:rgba(21,23,26,.12)}
.dkt-btn:disabled{cursor:not-allowed;color:var(--ink2);border-color:var(--rule);border-style:dashed;background:transparent}
.dkt-btn:disabled:hover{background:transparent}

/* ---- range control --------------------------------------------------- */
.dkt-rng{display:grid;grid-template-columns:repeat(7,1fr);border:1px solid var(--rule2);max-width:588px}
.dkt-rng button{
  min-height:44px;display:flex;align-items:center;justify-content:center;
  font-family:var(--mono);font-size:11.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;
  color:var(--ink2);border-right:1px solid var(--rule2);
  transition:background-color 120ms linear,color 120ms linear;
}
.dkt-rng button:last-child{border-right:0}
.dkt-rng button:hover{background:var(--wash);color:var(--ink)}
.dkt-rng button[aria-pressed="true"]{background:var(--ink);color:var(--sheet)}
.dkt-rng button[aria-pressed="true"]:hover{background:var(--stamp)}
.dkt-rng button:active{background:var(--stamp);color:var(--sheet)}

/* ---- figures: range bar, chart --------------------------------------- */
.dkt-ends{display:flex;align-items:baseline;gap:8px;font-family:var(--mono);font-size:13px;font-weight:700;letter-spacing:.06em;margin-top:10px}
.dkt-ends span{color:var(--ink2);font-weight:400}
.dkt-ends-sp{flex:1 1 20px}
.dkt-bar{display:block;width:100%;height:auto;max-width:620px;margin-top:2px}
.dkt-fig-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px 18px;margin:0 0 14px}
.dkt-fig-h h3{font-family:var(--mono);font-size:11px;font-weight:700;letter-spacing:.22em;text-transform:uppercase}
.dkt-fig-h p{font-family:var(--mono);font-size:12px;font-weight:700;letter-spacing:.06em}
.dkt-plate{display:block;width:100%;height:auto;margin-top:18px}
.dkt-cap{font-family:var(--mono);font-size:12.5px;line-height:1.7;color:var(--ink2);margin-top:12px;letter-spacing:.03em;text-align:left}

/* ---- prose ----------------------------------------------------------- */
.dkt-prose-h{font-family:var(--serif);font-size:clamp(22px,2.4vw,27px);line-height:1.2;font-variant-caps:small-caps;letter-spacing:.05em}
.dkt-prose{font-family:var(--serif);font-size:17.5px;line-height:1.82;max-width:33em;margin-top:16px}

/* ---- index of the record (the research tabs) ------------------------- */
.dkt-idx{margin-top:4px;border-top:1px solid var(--rule);max-width:620px}
.dkt-idx li{border-bottom:1px solid var(--rule)}
.dkt-idx a{
  display:flex;align-items:center;min-height:46px;gap:0;padding:4px 6px 4px 0;
  transition:background-color 120ms linear,color 120ms linear;
}
.dkt-idx a:hover{background:var(--wash)}
.dkt-idx a:hover .dkt-idx-n{text-decoration:underline;text-underline-offset:3px}
.dkt-mk{flex:0 0 22px;font-family:var(--mono);font-size:11px;line-height:1;color:var(--ink)}
.dkt-idx-n{font-family:var(--serif);font-size:18px;color:var(--ink2)}
.dkt-idx-s{font-family:var(--mono);font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--ink2);flex:0 0 auto}
.dkt-idx [aria-current="page"] .dkt-idx-n{font-weight:700;color:var(--ink)}
.dkt-idx [aria-current="page"] .dkt-idx-s{color:var(--ink)}
.dkt-idx .dkt-smp{color:var(--stamp)}

/* ---- the docket table ------------------------------------------------ */
.dkt-pre{font-family:var(--serif);font-size:16.5px;line-height:1.65;max-width:33em;padding:20px 34px 0 22px}
.dkt-tbl caption{
  font-family:var(--mono);font-size:12.5px;line-height:1.7;letter-spacing:.03em;color:var(--ink2);
  text-align:left;padding:18px 34px 18px 22px;
}
.dkt-tbl thead th{
  font-family:var(--mono);font-size:10.5px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;
  color:var(--ink2);text-align:left;border-top:1px solid var(--rule2);border-bottom:1px solid var(--rule2);
  padding:9px 10px 8px;vertical-align:bottom;
}
.dkt-tbl thead th:first-child{width:var(--gut);border-right:1px solid var(--rule);padding-left:0;padding-right:14px;text-align:right}
.dkt-tbl thead th:last-child{width:104px;text-align:right;padding-right:0}
.dkt-tbl tbody tr{border-bottom:1px solid var(--rule)}
.dkt-tbl tbody th{
  border-right:1px solid var(--rule);text-align:right;vertical-align:top;
  padding:22px 14px 26px 0;font-weight:400;
}
.dkt-ln{display:block;font-family:var(--mono);font-size:12px;font-weight:700;letter-spacing:.08em;color:var(--ink2)}
.dkt-ex{display:block;font-family:var(--mono);font-size:26px;font-weight:700;line-height:1.1;margin-top:4px}
.dkt-tbl tbody td{vertical-align:top;padding:22px 10px 26px 22px;min-width:0}
.dkt-tbl tbody td:last-child{
  text-align:right;padding-right:0;padding-left:10px;
  font-family:var(--mono);font-size:14px;font-weight:700;letter-spacing:.04em;white-space:nowrap;
}
.dkt-cite{font-family:var(--mono);font-size:11.5px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:var(--ink2)}
.dkt-exh{font-family:var(--serif);font-size:19px;line-height:1.38;margin-top:8px;max-width:30em;overflow-wrap:break-word}
.dkt-after{display:flex;flex-wrap:wrap;align-items:center;gap:14px 18px;padding:22px 34px 26px 22px}
.dkt-after p{font-family:var(--mono);font-size:12.5px;line-height:1.7;color:var(--ink2);max-width:34em}

/* ---- news notice ----------------------------------------------------- */
.dkt-news{font-family:var(--serif);font-size:19.5px;line-height:1.4;max-width:30em;margin-top:10px;display:inline-block;border-bottom:1px solid var(--rule2);transition:color 120ms linear,border-color 120ms linear}
.dkt-news:hover{color:var(--stamp);border-bottom-color:var(--stamp)}
.dkt-bears{font-family:var(--mono);font-size:12px;line-height:1.7;color:var(--ink2);margin-top:12px;letter-spacing:.04em;display:flex;align-items:center;gap:8px;flex-wrap:wrap}

/* ---- colophon -------------------------------------------------------- */
.dkt-end{border-top:3px double var(--rule2);padding:30px 0 56px;background:transparent;color:var(--ink)}
.dkt-end p{font-family:var(--mono);font-size:13px;line-height:1.75;letter-spacing:.04em;max-width:42em}
.dkt-end p+p{margin-top:12px;color:var(--ink2);font-size:12px}

/* ---- 1000px and under: the margin folds under its line --------------- */
@media (max-width:1000px){
  .dkt-root{--marg:0px}
  .dkt-sheet{padding:0 24px}
  .dkt-row,.dkt-row--wide{display:block;border-bottom:1px solid var(--rule);padding:22px 0 24px}
  .dkt-no{display:inline-block;border:0;border-bottom:2px solid var(--ink);padding:0 0 3px;margin:0 0 12px;min-width:30px;text-align:left;color:var(--ink)}
  .dkt-body,.dkt-wide{border:0;padding:0}
  .dkt-row--flag>.dkt-body{border-left:3px solid var(--stamp);padding-left:14px}
  .dkt-marg{border-left:0;border-top:1px solid var(--rule);padding:16px 0 0;margin-top:22px}
  .dkt-rng{grid-template-columns:repeat(4,1fr)}
  .dkt-rng button{border-bottom:1px solid var(--rule2)}
  .dkt-rng button:nth-child(4){border-right:0}
  .dkt-rng button:nth-child(n+5){border-bottom:0}
  .dkt-tbl caption,.dkt-pre,.dkt-after{padding-left:0;padding-right:0}
  .dkt-tbl thead th:first-child{width:38px;padding-right:9px}
  .dkt-tbl thead th:last-child{width:68px}
  .dkt-tbl tbody th{padding:18px 9px 20px 0}
  .dkt-tbl tbody td{padding:18px 0 20px 14px}
  .dkt-ex{font-size:20px}
  .dkt-tbl tbody td:last-child{font-size:12.5px;padding-left:8px}
  .dkt-exh{font-size:17px}
  .dkt-acts{gap:10px}
  .dkt-btn{padding:11px 14px;font-size:11px;letter-spacing:.1em}
}
@media (max-width:460px){
  .dkt-sheet{padding:0 16px;border-left:0;border-right:0}
  .dkt-find-i{width:100%}
  .dkt-acts .dkt-btn{width:100%}
  .dkt-tbl tbody td .dkt-btn{width:100%}
  .dkt-ends{flex-direction:column;gap:4px}
}
`;

export default function DocketConcept() {
  return (
    <div className="dkt-root">
      <style>{CSS}</style>

      <div className="dkt-sheet">
        {/* ------------------------------------------------ caption strip */}
        <div className="dkt-top">
          <p className="dkt-mark">
            <b>Conviction</b> <span>/ Docket</span>
          </p>
          <p className="dkt-case">Case no. NVDA · CIK 1045810</p>
          <span className="dkt-top-sp" />
          <form className="dkt-find" role="search">
            <label className="dkt-find-l" htmlFor="dkt-q">
              Subject of the record
            </label>
            <input
              className="dkt-find-i"
              id="dkt-q"
              name="q"
              type="search"
              defaultValue="NVDA"
              autoComplete="off"
              spellCheck={false}
            />
          </form>
          <a className="dkt-exit" href="/securities">
            Leave the record
          </a>
        </div>

        {/* ------------------------------------------------------- PART I */}
        <div className="dkt-part">
          <h2>Part I — the subject</h2>
          <p>Lines 01–02</p>
        </div>

        <div className="dkt-row">
          <p className="dkt-no">01</p>
          <div className="dkt-body">
            <p className="dkt-lab">Subject of the record</p>
            <h1 className="dkt-h1">NVDA</h1>
            <p className="dkt-name">NVIDIA Corporation</p>
            <p className="dkt-class">
              Semiconductors &amp; Related Devices · Nasdaq · CIK 1045810 · fiscal year end
              01/26
            </p>
          </div>
          <div className="dkt-marg">
            <p className="dkt-note">
              <span className="dkt-key">L.01</span> Identity, industry classification and CIK as
              EDGAR serves them. Fiscal year end as the registrant states it. <b>Live.</b>
            </p>
          </div>
        </div>

        <div className="dkt-row">
          <p className="dkt-no">02</p>
          <div className="dkt-body">
            <p className="dkt-lab">Last</p>
            <p className="dkt-px">
              <b>$184.92</b>
              <i>+1.34%</i>
            </p>
            <p className="dkt-ah">after hours $186.10 +0.64%</p>
          </div>
          <div className="dkt-marg">
            <p className="dkt-note">
              <span className="dkt-key">L.02</span> +1.34% · 3:58pm ET · consolidated tape, 15 min
              delayed. <b>Live.</b>
            </p>
            <p className="dkt-note">
              <span className="dkt-key">L.02</span> The after-hours figure is a separate print on a
              thinner book. It is not the official close and is never promoted to the main figure.
            </p>
          </div>
        </div>

        {/* ------------------------------------------------------ PART II */}
        <div className="dkt-part">
          <h2>Part II — the claim</h2>
          <p>Lines 03–04 · nothing entered</p>
        </div>

        <div className="dkt-row dkt-row--flag">
          <p className="dkt-no">03</p>
          <div className="dkt-body">
            <div className="dkt-hd">
              <h3>Claim on file</h3>
              <p className="dkt-stamp">No claim on file</p>
            </div>
            <p className="dkt-lead">No conviction attached.</p>

            <dl className="dkt-form">
              <div className="dkt-fr">
                <dt>Conviction, dot and name</dt>
                <dd>
                  <span className="dkt-dot" aria-hidden="true" />
                  not entered
                </dd>
              </div>
              <div className="dkt-fr">
                <dt>Exposure, % of book</dt>
                <dd>not entered</dd>
              </div>
            </dl>

            <div className="dkt-defeat">
              <p className="dkt-lab">Stipulated condition of defeat</p>
              <div className="dkt-blankline" aria-hidden="true" />
              <div className="dkt-blankline" aria-hidden="true" />
              <p className="dkt-defeat-n">
                One sentence, written in advance, that would end this position. It is the only field
                on this page that can be lost, and it is blank.
              </p>
            </div>

            <div className="dkt-acts">
              <button className="dkt-btn dkt-s" type="button">
                Attach a thesis
              </button>
            </div>
          </div>
          <div className="dkt-marg">
            <p className="dkt-note">
              <span className="dkt-key">L.03</span> <i>Not entered.</i> No thesis is on file against
              this subject, so nothing below is under dispute — and nothing below can be lost.
            </p>
            <p className="dkt-note">
              <span className="dkt-key">L.03</span> Until the condition of defeat is written, this
              is a holding and not a claim. The fields above are the shape it will take.
            </p>
          </div>
        </div>

        <div className="dkt-row dkt-row--flag">
          <p className="dkt-no">04</p>
          <div className="dkt-body">
            <div className="dkt-hd">
              <h3>Notice on the record · 2h ago</h3>
              <p className="dkt-stamp">Sample</p>
            </div>
            <a className="dkt-news" href="/news">
              Microsoft lifts capex guidance again and names accelerator supply as the constraint
            </a>
            <p className="dkt-bears">
              <span className="dkt-dot" aria-hidden="true" />
              Bears on <b>Compute buildout</b> — a conviction not on file against this subject
            </p>
          </div>
          <div className="dkt-marg">
            <p className="dkt-note">
              <span className="dkt-key">L.04</span> <i>Sample.</i> No news source is connected to
              this record; the headline is placeholder content and carries no publisher or byline.
            </p>
            <p className="dkt-note">
              <span className="dkt-key">L.04</span> The hollow dot means the named conviction exists
              elsewhere in the book but has not been claimed here. See L.03.
            </p>
          </div>
        </div>

        {/* ----------------------------------------------------- PART III */}
        <div className="dkt-part">
          <h2>Part III — figures of record</h2>
          <p>Lines 05–07 · three figures, three questions</p>
        </div>

        <div className="dkt-row">
          <p className="dkt-no">05</p>
          <div className="dkt-body">
            <h3 className="dkt-lab">Fifty-two week range</h3>
            <p className="dkt-ends">
              <span>low</span> $86.62
              <span className="dkt-ends-sp" aria-hidden="true" />
              $212.19 <span>high</span>
            </p>
            <svg
              className="dkt-bar"
              viewBox="0 0 600 52"
              role="presentation"
              aria-hidden="true"
              focusable="false"
            >
              <g stroke="#7C7A71" strokeWidth="1" vectorEffect="non-scaling-stroke">
                <line x1="20" y1="34" x2="580" y2="34" />
                <line x1="20" y1="34" x2="20" y2="22" />
                <line x1="76" y1="34" x2="76" y2="28" />
                <line x1="132" y1="34" x2="132" y2="28" />
                <line x1="188" y1="34" x2="188" y2="28" />
                <line x1="244" y1="34" x2="244" y2="28" />
                <line x1="300" y1="34" x2="300" y2="26" />
                <line x1="356" y1="34" x2="356" y2="28" />
                <line x1="412" y1="34" x2="412" y2="28" />
                <line x1="468" y1="34" x2="468" y2="28" />
                <line x1="524" y1="34" x2="524" y2="28" />
                <line x1="580" y1="34" x2="580" y2="22" />
              </g>
              <line
                x1="20"
                y1="34"
                x2="457"
                y2="34"
                stroke="#15171A"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1="457"
                y1="12"
                x2="457"
                y2="44"
                stroke="#15171A"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
              <polygon points="450,8 464,8 457,19" fill="#15171A" />
            </svg>
            <p className="dkt-sub">
              Last sits at <b>78%</b> of the range · avg volume 214.3M
            </p>
          </div>
          <div className="dkt-marg">
            <p className="dkt-note">
              <span className="dkt-key">L.05</span> Low, high and the 78% position computed from
              daily bars. Average volume from the same bars. <b>Live.</b>
            </p>
          </div>
        </div>

        <div className="dkt-row">
          <p className="dkt-no">06</p>
          <div className="dkt-body">
            <h3 className="dkt-lab">Market capitalisation</h3>
            <p className="dkt-fig">$4.49T</p>
            <p className="dkt-sub">Price above × shares below. Nothing else.</p>
          </div>
          <div className="dkt-marg">
            <p className="dkt-note">
              <span className="dkt-key">L.06</span> 24.30bn shares · 10-Q · 2026-10-26. <b>Live.</b>{" "}
              Both inputs are named on this page; neither is carried over from a prior period.
            </p>
          </div>
        </div>

        <div className="dkt-row dkt-row--flag">
          <p className="dkt-no">07</p>
          <div className="dkt-body">
            <div className="dkt-hd">
              <h3 className="dkt-lab">Position held</h3>
              <p className="dkt-stamp">Sample — not your book</p>
            </div>
            <p className="dkt-fig">12.4% of book</p>
            <p className="dkt-sub">$48,210 · +186.3% · sample</p>
          </div>
          <div className="dkt-marg">
            <p className="dkt-note">
              <span className="dkt-key">L.07</span> <i>Sample.</i> No brokerage is connected to this
              record. 12.4%, $48,210 and +186.3% are invented figures.
            </p>
            <p className="dkt-note">
              <span className="dkt-key">L.07</span> This is the only line on the page that asserts
              something about your own money, which is why it is the only figure stamped twice.
            </p>
          </div>
        </div>

        {/* ------------------------------------------------------ PART IV */}
        <div className="dkt-part">
          <h2>Part IV — the business</h2>
          <p>Line 08 · narrative, not evidence</p>
        </div>

        <div className="dkt-row">
          <p className="dkt-no">08</p>
          <div className="dkt-body">
            <h3 className="dkt-prose-h">How this company earns</h3>
            <p className="dkt-prose">
              NVIDIA sells the accelerators that train and run large models, and increasingly the
              whole rack around them: networking, interconnect, and the software layer that makes a
              cluster behave like one machine. Data-center revenue is the business now; gaming,
              visualization and automotive are rounding errors beside it. The pricing power is CUDA —
              fifteen years of libraries and tooling that a competitor cannot ship at any price.
            </p>
          </div>
          <div className="dkt-marg">
            <p className="dkt-note">
              <span className="dkt-key">L.08</span> Written by the reader. Not quoted from any
              filing and not sourced. It is the premise a claim would rest on, not evidence for one.
            </p>
          </div>
        </div>

        {/* ------------------------------------------------------- PART V */}
        <div className="dkt-part">
          <h2>Part V — the price record</h2>
          <p>Line 09 · six months</p>
        </div>

        <div className="dkt-row">
          <p className="dkt-no">09</p>
          <div className="dkt-body">
            <div className="dkt-fig-h">
              <h3>Figure 1 — price, six months</h3>
              <p>last $184.92</p>
            </div>
            <div className="dkt-rng">
              <button type="button">1D</button>
              <button type="button">5D</button>
              <button type="button">1M</button>
              <button type="button" aria-pressed="true">
                6M<span className="dkt-sr"> (range of record)</span>
              </button>
              <button type="button">YTD</button>
              <button type="button">5Y</button>
              <button type="button">Total</button>
            </div>
            <svg
              className="dkt-plate"
              viewBox="0 0 720 240"
              role="img"
              aria-label="Price over six months: a drop early in the period, then a broadly rising line finishing at its highest level, $184.92."
              focusable="false"
            >
              <rect
                x="0.5"
                y="0.5"
                width="719"
                height="239"
                fill="none"
                stroke="#C3C1B8"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1="1"
                y1="38"
                x2="684"
                y2="38"
                stroke="#7C7A71"
                strokeWidth="1"
                strokeDasharray="3 5"
                vectorEffect="non-scaling-stroke"
              />
              <polyline
                fill="none"
                stroke="#15171A"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                points="24,168 44,180 64,174 84,196 104,205 124,188 144,176 164,160 184,150 204,158 224,144 244,130 264,138 284,126 304,112 324,120 344,104 364,96 384,110 404,118 424,100 444,86 464,78 484,90 504,72 524,60 544,66 564,50 584,42 604,54 624,70 644,62 664,48 684,38"
              />
              <rect x="679" y="33" width="10" height="10" fill="#15171A" />
            </svg>
            <p className="dkt-cap">
              Consolidated tape, 15 minutes delayed · adjusted for splits
            </p>
          </div>
          <div className="dkt-marg">
            <p className="dkt-note">
              <span className="dkt-key">L.09</span> Daily bars. <b>Live.</b> 6M is the range of
              record; six others are available and none is loaded until asked for.
            </p>
            <p className="dkt-note">
              <span className="dkt-key">L.09</span> No price axis is drawn. The shape is the
              evidence, and the only level marked is the last — a figure already stated at L.02.
            </p>
          </div>
        </div>

        {/* ------------------------------------------------------ PART VI */}
        <div className="dkt-part">
          <h2>Part VI — exhibits</h2>
          <p>Lines 10–13 · three on file</p>
        </div>

        <div className="dkt-row">
          <p className="dkt-no">10</p>
          <div className="dkt-body">
            <h3 className="dkt-lab">Index of the record</h3>
            <nav className="dkt-idx" aria-label="Index of the record">
              <ul>
                <li>
                  <a href="?section=valuation">
                    <span className="dkt-mk" aria-hidden="true" />
                    <span className="dkt-idx-n">Valuation</span>
                    <span className="dkt-leader" aria-hidden="true" />
                    <span className="dkt-idx-s dkt-smp">Sample</span>
                  </a>
                </li>
                <li>
                  <a href="?section=comps">
                    <span className="dkt-mk" aria-hidden="true" />
                    <span className="dkt-idx-n">Comps</span>
                    <span className="dkt-leader" aria-hidden="true" />
                    <span className="dkt-idx-s dkt-smp">Sample</span>
                  </a>
                </li>
                <li>
                  <a href="?section=targets">
                    <span className="dkt-mk" aria-hidden="true" />
                    <span className="dkt-idx-n">Targets</span>
                    <span className="dkt-leader" aria-hidden="true" />
                    <span className="dkt-idx-s dkt-smp">Sample</span>
                  </a>
                </li>
                <li>
                  <a href="?section=filings" aria-current="page">
                    <span className="dkt-mk" aria-hidden="true">
                      ■
                    </span>
                    <span className="dkt-idx-n">Filings</span>
                    <span className="dkt-leader" aria-hidden="true" />
                    <span className="dkt-idx-s">Live · 3 exhibits · open</span>
                  </a>
                </li>
                <li>
                  <a href="?section=debates">
                    <span className="dkt-mk" aria-hidden="true" />
                    <span className="dkt-idx-n">Debates</span>
                    <span className="dkt-leader" aria-hidden="true" />
                    <span className="dkt-idx-s dkt-smp">Sample</span>
                  </a>
                </li>
              </ul>
            </nav>
          </div>
          <div className="dkt-marg">
            <p className="dkt-note">
              <span className="dkt-key">L.10</span> Filings is the only live section of the record
              and is the one open. The four marked <i>Sample</i> hold invented content end to end.
            </p>
          </div>
        </div>

        <div className="dkt-row dkt-row--wide">
          <div className="dkt-wide">
            <p className="dkt-pre">
              Taking the biggest takeaways from an exhibit enters it into evidence: it calls a model,
              reads the document and spends money. The estimate is printed in its own column, and
              this is the only control on the page that costs anything.
            </p>
            <table className="dkt-tbl">
              <caption>
                Exhibits on file for CIK 1045810, newest first, as EDGAR serves them. Live.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Line</th>
                  <th scope="col">Exhibit</th>
                  <th scope="col">Est. cost</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">
                    <span className="dkt-ln">11</span>
                    <span className="dkt-ex">A</span>
                  </th>
                  <td>
                    <p className="dkt-cite">10-Q · 2026-10-26</p>
                    <h3 className="dkt-exh">
                      Quarterly report for the period ended September 28, 2026
                    </h3>
                    <div className="dkt-acts">
                      <button className="dkt-btn dkt-p" type="button">
                        Biggest takeaways
                      </button>
                      <button className="dkt-btn dkt-s" type="button">
                        Open on EDGAR
                      </button>
                    </div>
                  </td>
                  <td>~$0.10</td>
                </tr>
                <tr>
                  <th scope="row">
                    <span className="dkt-ln">12</span>
                    <span className="dkt-ex">B</span>
                  </th>
                  <td>
                    <p className="dkt-cite">8-K · 2026-10-26</p>
                    <h3 className="dkt-exh">
                      Results of Operations and Financial Condition (Item 2.02)
                    </h3>
                    <div className="dkt-acts">
                      <button className="dkt-btn dkt-p" type="button">
                        Biggest takeaways
                      </button>
                      <button className="dkt-btn dkt-s" type="button">
                        Open on EDGAR
                      </button>
                    </div>
                  </td>
                  <td>~$0.05</td>
                </tr>
                <tr>
                  <th scope="row">
                    <span className="dkt-ln">13</span>
                    <span className="dkt-ex">C</span>
                  </th>
                  <td>
                    <p className="dkt-cite">10-K · 2026-02-21</p>
                    <h3 className="dkt-exh">
                      Annual report for the fiscal year ended January 26, 2026
                    </h3>
                    <div className="dkt-acts">
                      <button className="dkt-btn dkt-p" type="button">
                        Biggest takeaways
                      </button>
                      <button className="dkt-btn dkt-s" type="button">
                        Open on EDGAR
                      </button>
                    </div>
                  </td>
                  <td>~$0.32</td>
                </tr>
              </tbody>
            </table>
            <div className="dkt-after">
              <button className="dkt-btn dkt-s" type="button" disabled>
                Prior exhibits
              </button>
              <p>
                Disabled: EDGAR returned three filings for this subject, so there is no earlier page
                of the record to turn to.
              </p>
            </div>
          </div>
          <div className="dkt-marg">
            <p className="dkt-note">
              <span className="dkt-key">L.11–13</span> Form type, date and description exactly as
              EDGAR serves them. <b>Live.</b> Nothing in these three rows is written by this
              product.
            </p>
            <p className="dkt-note">
              <span className="dkt-key">L.11–13</span> The cost column is an estimate of the model
              call, not a charge already made. Takeaways, once returned, cite the accession number
              and name the model that read the exhibit.
            </p>
          </div>
        </div>

        {/* ----------------------------------------------------- colophon */}
        <footer className="dkt-end">
          <p>
            Record closes. Nothing in this document places an order — Conviction reads, and does not
            trade.
          </p>
          <p>
            Lines 01–13 are addressable. Every annotation in the right margin is keyed to one of
            them, and no figure appears on this page without one.
          </p>
        </footer>
      </div>
    </div>
  );
}
