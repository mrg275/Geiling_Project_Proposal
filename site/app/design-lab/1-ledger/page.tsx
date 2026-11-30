export const metadata = { title: "Ledger · Design lab" };

/* ──────────────────────────────────────────────────────────────────────────
   CONCEPT 1 — "LEDGER"
   Mood: austere, accountable, archival.
   Layout model: ruled double-entry columns. No cards, no fills, no radii,
   no shadows. One vertical gutter rule; hairlines do every other job.

   The system, decided before the code:
   · Colour roles — ground: warm cream paper. ink: black-brown. muted: a
     greyed ink that still clears 5:1. rule: faded blue-grey (separators
     only). rule-ink: a stronger blue-grey for rules that carry meaning.
     accent: oxide red, spent on ONE semantic — the endorsement that
     authorises the page's single primary action.
   · Type roles — two families, divided by job. MONO (DM Mono, already
     loaded) is what the book records: the ticker, every figure, every
     small-caps column head and voucher. SERIF (Hoefler Text → Georgia) is
     what the reader reasons about: prose, the news line, the conviction
     sentence, filing descriptions. Hierarchy comes from weight and from
     rule-position, not from size: the ticker is the largest thing on the
     page, but only just.
   · Provenance carried by RULE STYLE, not colour — a solid rule means the
     row was entered from a named source and carries a voucher number; a
     dashed rule means no voucher exists and the row says SAMPLE in words.
     The legend states this once, at the foot of the folio.
   · Motion — 110ms linear on colour and rule-style only. Ink does not slide.
   ────────────────────────────────────────────────────────────────────────── */

export default function LedgerConcept() {
  return (
    <div className="ldg-root">
      <style>{`
.ldg-root {
  position: fixed; inset: 0; overflow: auto; z-index: 50;
  background: #F4F1E8;
  color-scheme: light;
  -webkit-text-size-adjust: 100%;

  --ldg-paper:     #F4F1E8;
  --ldg-ink:       #1B1812;
  --ldg-ink-body:  #3A342A;
  --ldg-muted:     #6B6457;
  --ldg-rule:      #A3AEB6;
  --ldg-rule-ink:  #6E7A84;
  --ldg-red:       #8C2E1F;
  --ldg-red-dark:  #6B2214;

  --ldg-mono: var(--font-dm-mono), ui-monospace, "SFMono-Regular", Menlo, monospace;
  --ldg-serif: "Hoefler Text", "Iowan Old Style", Palatino, "Palatino Linotype", Georgia, ui-serif, serif;

  --ldg-dur: 110ms;
  --ldg-margin-w: 104px;

  font-family: "Hoefler Text", "Iowan Old Style", Palatino, Georgia, ui-serif, serif;
  font-size: 16px; line-height: 1.5; color: var(--ldg-ink-body);
}
.ldg-root *, .ldg-root *::before, .ldg-root *::after { box-sizing: border-box; }
.ldg-root p, .ldg-root h1, .ldg-root h2, .ldg-root h3,
.ldg-root figure, .ldg-root table, .ldg-root ul { margin: 0; padding: 0; }

.ldg-sheet { max-width: 1304px; margin: 0 auto; padding: 0 40px 72px; }

.ldg-vh {
  position: absolute; width: 1px; height: 1px; margin: -1px;
  overflow: hidden; clip-path: inset(50%); white-space: nowrap;
}
.ldg-root a:focus-visible,
.ldg-root button:focus-visible,
.ldg-root input:focus-visible { outline: 2px solid var(--ldg-ink); outline-offset: 3px; }

/* ── shared type roles ─────────────────────────────────────────────── */
.ldg-label {           /* small caps column head / field name */
  font-family: var(--ldg-mono); font-size: 11px; font-weight: 500;
  letter-spacing: 0.15em; text-transform: uppercase; color: var(--ldg-muted);
}
.ldg-amt {
  font-family: var(--ldg-mono); font-weight: 500; font-size: 20px;
  font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1;
  letter-spacing: 0.01em; color: var(--ldg-ink); text-align: right;
  white-space: nowrap;
}
.ldg-amt--lead { font-size: 34px; letter-spacing: -0.01em; }
.ldg-prov {
  font-family: var(--ldg-mono); font-size: 11.5px; font-weight: 400;
  line-height: 1.55; letter-spacing: 0.02em; color: var(--ldg-muted);
  max-width: 46ch;
}
.ldg-prose {
  font-family: var(--ldg-serif); font-size: 17.5px; line-height: 1.62;
  color: var(--ldg-ink-body); max-width: 34em;   /* ≈ 66 characters */
}
.ldg-mark {            /* the sample word — typographic, never colour */
  font-family: var(--ldg-mono); font-size: 11.5px; font-weight: 500;
  letter-spacing: 0.18em; text-transform: uppercase; color: var(--ldg-ink);
}

/* ── running head: the app's five sections, current one ruled ──────── */
.ldg-runhead {
  display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 26px;
  padding: 18px 0 14px; border-bottom: 1px solid var(--ldg-rule);
}
.ldg-wordmark {
  font-family: var(--ldg-mono); font-size: 11px; font-weight: 500;
  letter-spacing: 0.3em; text-transform: uppercase; color: var(--ldg-ink);
  margin-right: auto;
}
.ldg-sections { display: flex; flex-wrap: wrap; gap: 2px 22px; }
.ldg-sections a {
  font-family: var(--ldg-mono); font-size: 11px; letter-spacing: 0.15em;
  text-transform: uppercase; color: var(--ldg-muted); text-decoration: none;
  padding: 6px 0; border-bottom: 2px solid transparent;
  transition: color var(--ldg-dur) linear, border-color var(--ldg-dur) linear;
}
.ldg-sections a:hover { color: var(--ldg-ink); border-bottom-color: var(--ldg-rule-ink); }
.ldg-sections a[aria-current="page"] {
  color: var(--ldg-ink); font-weight: 500; border-bottom-color: var(--ldg-ink);
}

/* ── folio head: identity + index lookup ───────────────────────────── */
.ldg-head {
  display: grid; grid-template-columns: minmax(0, 1fr) 360px;
  gap: 32px; align-items: end;
  padding: 30px 0 20px; border-bottom: 3px double var(--ldg-rule-ink);
}
.ldg-folio {
  font-family: var(--ldg-mono); font-size: 11px; letter-spacing: 0.15em;
  text-transform: uppercase; color: var(--ldg-muted);
}
.ldg-root h1 {
  font-family: var(--ldg-mono); font-weight: 500; font-size: 46px;
  letter-spacing: 0.04em; color: var(--ldg-ink); line-height: 1.05;
  margin: 10px 0 8px;
}
.ldg-ident {
  font-family: var(--ldg-serif); font-size: 16px; color: var(--ldg-ink-body);
}

.ldg-find label { display: block; margin-bottom: 7px; }
.ldg-find-row { display: flex; align-items: stretch; gap: 14px; }
.ldg-find input {
  appearance: none; -webkit-appearance: none;
  flex: 1 1 auto; min-width: 0; min-height: 44px;
  font-family: var(--ldg-mono); font-size: 18px; font-weight: 500;
  letter-spacing: 0.08em; color: var(--ldg-ink);
  background: transparent; border: 0;
  border-bottom: 1px solid var(--ldg-rule-ink);
  padding: 4px 2px; border-radius: 0;
  transition: border-color var(--ldg-dur) linear;
}
.ldg-find input:hover { border-bottom-color: var(--ldg-ink); }
.ldg-find input:focus-visible { outline: 2px solid var(--ldg-ink); outline-offset: 3px; }
.ldg-find .ldg-prov { margin-top: 8px; }

/* ── buttons: endorsements, not boxes ──────────────────────────────── */
.ldg-btn {
  appearance: none; background: transparent; border: 0; border-radius: 0;
  font-family: var(--ldg-mono); font-size: 11.5px; font-weight: 500;
  letter-spacing: 0.17em; text-transform: uppercase;
  padding: 11px 0 6px; min-height: 44px; cursor: pointer; text-align: left;
  transition: color var(--ldg-dur) linear, border-color var(--ldg-dur) linear;
}
.ldg-btn:focus-visible { outline: 2px solid var(--ldg-ink); outline-offset: 3px; }
.ldg-btn:active { transform: translateY(1px); }

.ldg-btn--primary { color: var(--ldg-red); border-bottom: 3px solid var(--ldg-red); }
.ldg-btn--primary:hover { color: var(--ldg-red-dark); border-bottom-style: double; }
.ldg-btn--primary:active { border-bottom-width: 1px; padding-bottom: 8px; }

.ldg-btn--secondary { color: var(--ldg-ink); border-bottom: 1px solid var(--ldg-rule-ink); }
.ldg-btn--secondary:hover { border-bottom-color: var(--ldg-ink); border-bottom-width: 2px; padding-bottom: 5px; }

.ldg-btn--submit { color: var(--ldg-ink); border-bottom: 2px solid var(--ldg-rule-ink); flex: 0 0 auto; }
.ldg-btn--submit:hover { border-bottom-color: var(--ldg-ink); }

/* ── the register: double-entry rows across one gutter rule ────────── */
.ldg-colhead {
  display: grid; grid-template-columns: var(--ldg-margin-w) minmax(0, 1fr) minmax(0, 1fr);
  padding: 22px 0 7px; border-bottom: 3px double var(--ldg-rule-ink);
}
.ldg-colhead > span:nth-child(2) { padding-right: 22px; }
.ldg-colhead > span:nth-child(3) { padding-left: 22px; }
.ldg-narrownote { display: none; }

.ldg-grouphead {
  display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px;
  font-family: var(--ldg-mono); font-size: 13px; font-weight: 500;
  letter-spacing: 0.19em; text-transform: uppercase; color: var(--ldg-ink);
  padding: 26px 0 8px; border-bottom: 1px solid var(--ldg-rule-ink);
}
.ldg-grouphead span {
  font-size: 11px; font-weight: 400; letter-spacing: 0.15em;
  color: var(--ldg-muted); text-transform: none;
}

.ldg-row {
  display: grid; grid-template-columns: var(--ldg-margin-w) minmax(0, 1fr) minmax(0, 1fr);
  border-bottom: 1px solid var(--ldg-rule);
}
.ldg-margin { padding: 16px 12px 16px 0; }
.ldg-v {
  font-family: var(--ldg-mono); font-size: 11px; letter-spacing: 0.1em;
  text-transform: uppercase; color: var(--ldg-muted); display: block;
}
.ldg-cell {
  display: grid; grid-template-columns: minmax(0, 1fr) auto;
  align-items: baseline; column-gap: 18px; row-gap: 6px;
  padding: 16px 22px 16px 0; align-content: start;
}
.ldg-cell--contra { border-left: 1px solid var(--ldg-rule-ink); padding: 16px 0 16px 22px; }
.ldg-cell > .ldg-prov, .ldg-cell > .ldg-full { grid-column: 1 / -1; }
.ldg-key {
  font-family: var(--ldg-mono); font-size: 12px; font-weight: 500;
  letter-spacing: 0.08em; color: var(--ldg-ink); align-self: baseline;
}

/* a row with no voucher is drawn in dashed rules and says so in words */
.ldg-row--novoucher { border-bottom: 1px dashed var(--ldg-rule-ink); }
.ldg-row--novoucher .ldg-cell--contra { border-left-style: dashed; }
.ldg-row--novoucher .ldg-v { color: var(--ldg-ink); font-weight: 500; }

/* ── 52-week scale ─────────────────────────────────────────────────── */
.ldg-scale { display: block; width: 100%; height: 26px; margin: 4px 0 2px; }
.ldg-scale line { vector-effect: non-scaling-stroke; }
.ldg-s-rule, .ldg-s-tick { stroke: var(--ldg-rule-ink); stroke-width: 1; }
.ldg-s-mark { stroke: var(--ldg-ink); stroke-width: 2; }

/* ── conviction slot ───────────────────────────────────────────────── */
.ldg-slot-prose { font-family: var(--ldg-serif); font-size: 17px; line-height: 1.55; color: var(--ldg-ink); }
.ldg-skeleton { display: grid; row-gap: 12px; }
.ldg-sk-line {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 16px;
  align-items: baseline; padding-bottom: 9px;
  border-bottom: 1px dashed var(--ldg-rule);
}
.ldg-sk-val {
  font-family: var(--ldg-mono); font-size: 14px; letter-spacing: 0.08em;
  color: var(--ldg-rule-ink); text-align: right;
}
.ldg-sk-wide { grid-column: 1 / -1; font-family: var(--ldg-serif); font-size: 15px; color: var(--ldg-rule-ink); }
.ldg-dot {
  display: inline-block; width: 9px; height: 9px; margin-right: 8px;
  border: 1px dashed var(--ldg-rule-ink); vertical-align: 1px;
}

/* ── chart ─────────────────────────────────────────────────────────── */
.ldg-chart-wrap {
  display: grid; grid-template-columns: var(--ldg-margin-w) minmax(0, 1fr);
  margin-top: 32px; padding-top: 26px;
  border-top: 3px double var(--ldg-rule-ink);
}
.ldg-chart-h { grid-column: 1 / -1; padding-bottom: 20px; }
.ldg-ranges { display: flex; flex-direction: column; padding-right: 12px; }
.ldg-range {
  appearance: none; background: transparent; border: 0; border-radius: 0;
  font-family: var(--ldg-mono); font-size: 11.5px; letter-spacing: 0.14em;
  text-transform: uppercase; color: var(--ldg-muted);
  text-align: left; cursor: pointer;
  padding: 8px 0 8px 10px; border-left: 3px solid transparent;
  transition: color var(--ldg-dur) linear, border-color var(--ldg-dur) linear;
}
.ldg-range:hover { color: var(--ldg-ink); border-left-color: var(--ldg-rule-ink); }
.ldg-range:focus-visible { outline: 2px solid var(--ldg-ink); outline-offset: 2px; }
.ldg-range[aria-pressed="true"] { color: var(--ldg-ink); font-weight: 500; border-left-color: var(--ldg-ink); }

.ldg-plot { display: grid; grid-template-columns: minmax(0, 1fr) 62px; }
.ldg-svgbox { border-top: 1px solid var(--ldg-rule-ink); border-bottom: 1px solid var(--ldg-rule-ink); }
.ldg-chart { display: block; width: 100%; height: 252px; }
.ldg-chart line, .ldg-chart path { vector-effect: non-scaling-stroke; }
.ldg-grid { stroke: var(--ldg-rule); stroke-width: 1; }
.ldg-vrule { stroke: var(--ldg-rule-ink); stroke-width: 1; }
.ldg-line { fill: none; stroke: var(--ldg-ink); stroke-width: 1.5; stroke-linejoin: round; }
.ldg-point { stroke: var(--ldg-ink); stroke-width: 7; stroke-linecap: square; }
.ldg-ylabs {
  position: relative; border-left: 1px solid var(--ldg-rule);
  border-top: 1px solid var(--ldg-rule-ink); border-bottom: 1px solid var(--ldg-rule-ink);
}
.ldg-ylab {
  position: absolute; left: 10px; transform: translateY(-50%);
  font-family: var(--ldg-mono); font-size: 11px; font-variant-numeric: tabular-nums;
  color: var(--ldg-muted); white-space: nowrap;
}
.ldg-months {
  display: flex; justify-content: space-between; padding: 7px 62px 0 0;
  font-family: var(--ldg-mono); font-size: 10.5px; letter-spacing: 0.1em;
  text-transform: uppercase; color: var(--ldg-muted);
}
.ldg-caption { padding-top: 12px; }

/* ── memorandum: prose faces the news that tests it ────────────────── */
.ldg-memo {
  display: grid; grid-template-columns: var(--ldg-margin-w) minmax(0, 1fr) minmax(0, 1fr);
  border-bottom: 1px solid var(--ldg-rule);
}
.ldg-memo h2 { padding-bottom: 14px; }
.ldg-root h2.ldg-h {
  font-family: var(--ldg-mono); font-size: 13px; font-weight: 500;
  letter-spacing: 0.19em; text-transform: uppercase; color: var(--ldg-ink);
}
.ldg-root h3.ldg-h3 {
  font-family: var(--ldg-mono); font-size: 11px; font-weight: 500;
  letter-spacing: 0.17em; text-transform: uppercase; color: var(--ldg-ink);
  padding-bottom: 12px;
}
.ldg-news-line { font-family: var(--ldg-serif); font-size: 17px; line-height: 1.5; color: var(--ldg-ink); }
.ldg-ref { font-family: var(--ldg-serif); font-style: italic; font-size: 14px; color: var(--ldg-ink); }
.ldg-news-line a { color: inherit; text-decoration: none; border-bottom: 1px solid var(--ldg-rule-ink); }
.ldg-news-line a:hover { border-bottom-color: var(--ldg-ink); border-bottom-width: 2px; }
.ldg-news-line a:focus-visible { outline: 2px solid var(--ldg-ink); outline-offset: 3px; }

/* ── research tabs ─────────────────────────────────────────────────── */
.ldg-research { padding-top: 44px; }
.ldg-tabs {
  display: flex; flex-wrap: wrap; gap: 0 30px;
  border-bottom: 3px double var(--ldg-rule-ink); margin-top: 10px;
}
.ldg-tabs a {
  display: flex; align-items: baseline; gap: 8px; min-height: 44px;
  font-family: var(--ldg-mono); font-size: 12.5px; letter-spacing: 0.13em;
  text-transform: uppercase; color: var(--ldg-muted); text-decoration: none;
  padding: 12px 0 10px; border-bottom: 3px solid transparent; margin-bottom: -3px;
  transition: color var(--ldg-dur) linear, border-color var(--ldg-dur) linear;
}
.ldg-tabs a:hover { color: var(--ldg-ink); border-bottom-color: var(--ldg-rule-ink); }
.ldg-tabs a:focus-visible { outline: 2px solid var(--ldg-ink); outline-offset: 2px; }
.ldg-tabs a[aria-current="page"] { color: var(--ldg-ink); font-weight: 500; border-bottom-color: var(--ldg-ink); }
.ldg-tabmark { font-size: 10px; letter-spacing: 0.16em; color: var(--ldg-muted); font-weight: 400; }

/* ── filings ledger ───────────────────────────────────────────────── */
/* globals.css sets min-width:520px on every table and white-space:nowrap on
   every cell. Unreset, the entries table could not fit 390 and its caption
   was squeezed into a column a few characters wide. */
.ldg-ledger { width: 100%; min-width: 0; border-collapse: collapse; table-layout: fixed; }
.ldg-ledger th, .ldg-ledger td { white-space: normal; }
.ldg-ledger caption {
  text-align: left; padding: 18px 0 20px;
  font-family: var(--ldg-mono); font-size: 11.5px; line-height: 1.55;
  letter-spacing: 0.02em; color: var(--ldg-muted); max-width: 70ch;
}
.ldg-ledger th {
  text-align: left; padding: 0 14px 7px 0; vertical-align: bottom;
  border-bottom: 1px solid var(--ldg-rule-ink);
  font-family: var(--ldg-mono); font-size: 11px; font-weight: 500;
  letter-spacing: 0.15em; text-transform: uppercase; color: var(--ldg-muted);
}
.ldg-ledger td {
  padding: 18px 14px 18px 0; vertical-align: top;
  border-bottom: 1px solid var(--ldg-rule);
}
.ldg-ledger th + th, .ldg-ledger td + td { border-left: 1px solid var(--ldg-rule); padding-left: 14px; }
.ldg-c-entry { width: 72px; }
.ldg-c-date { width: 124px; }
.ldg-c-form { width: 86px; }
.ldg-c-cost { width: 104px; text-align: right; }
.ldg-c-act  { width: 252px; }
.ldg-ledger .ldg-c-cost { text-align: right; }
.ldg-num {
  font-family: var(--ldg-mono); font-size: 13px; font-variant-numeric: tabular-nums;
  color: var(--ldg-ink); letter-spacing: 0.02em;
}
.ldg-desc { font-family: var(--ldg-serif); font-size: 16px; line-height: 1.5; color: var(--ldg-ink-body); }
.ldg-acts { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.ldg-ck { display: none; }

/* ── folio foot ───────────────────────────────────────────────────── */
.ldg-foot { margin-top: 56px; padding-top: 16px; border-top: 3px double var(--ldg-rule-ink); }
.ldg-legend { display: grid; gap: 10px; padding-top: 12px; }
.ldg-legend p { max-width: 62ch; }
.ldg-swatch {
  display: inline-block; width: 42px; vertical-align: 3px; margin-right: 10px;
  border-bottom: 1px solid var(--ldg-rule-ink);
}
.ldg-swatch--dash { border-bottom-style: dashed; }

/* ── 390 / narrow: the gutter rule becomes an indent rule ─────────── */
@media (max-width: 879px) {
  .ldg-sheet { padding: 0 18px 56px; --ldg-margin-w: 0px; }
  .ldg-head { grid-template-columns: minmax(0, 1fr); gap: 26px; align-items: start; }
  .ldg-root h1 { font-size: 34px; }
  .ldg-amt--lead { font-size: 27px; }
  .ldg-amt { font-size: 18px; }
  .ldg-prose { font-size: 16.5px; }

  .ldg-colhead { grid-template-columns: minmax(0, 1fr); padding-bottom: 8px; }
  .ldg-colhead > span:nth-child(1),
  .ldg-colhead > span:nth-child(3) { display: none; }
  .ldg-colhead > span:nth-child(2) { padding-right: 0; }
  .ldg-narrownote { display: block; padding-top: 6px; letter-spacing: 0.1em; }

  .ldg-row { grid-template-columns: minmax(0, 1fr); padding-top: 14px; padding-bottom: 14px; }
  .ldg-margin { padding: 0 0 8px; }
  .ldg-cell { padding: 0 0 12px; }
  .ldg-cell--contra {
    border-left: 1px solid var(--ldg-rule-ink);
    padding: 0 0 2px 14px; margin-left: 2px;
  }
  .ldg-pc {
    position: static; width: auto; height: auto; margin: 0;
    overflow: visible; clip-path: none; grid-column: 1 / -1;
    display: block; padding-bottom: 6px;
  }

  .ldg-chart-wrap { grid-template-columns: minmax(0, 1fr); }
  .ldg-ranges {
    flex-direction: row; flex-wrap: wrap; gap: 0 4px;
    padding: 0 0 18px; border-bottom: 1px solid var(--ldg-rule);
  }
  .ldg-range {
    flex: 1 0 auto; min-width: 46px; min-height: 44px; text-align: center;
    padding: 12px 8px; border-left: 0; border-bottom: 1px solid var(--ldg-rule);
  }
  .ldg-range:hover { border-left: 0; border-bottom-color: var(--ldg-rule-ink); }
  .ldg-range[aria-pressed="true"] { border-left: 0; border-bottom: 3px solid var(--ldg-ink); }
  .ldg-chart { height: 186px; }
  .ldg-plot { grid-template-columns: minmax(0, 1fr) 54px; }
  .ldg-months { padding-right: 54px; }

  .ldg-memo { grid-template-columns: minmax(0, 1fr); row-gap: 30px; padding-bottom: 8px; }
  .ldg-memo-contra { border-left: 1px solid var(--ldg-rule-ink); padding-left: 14px; }

  .ldg-ledger, .ldg-ledger thead, .ldg-ledger tbody,
  .ldg-ledger tr, .ldg-ledger td { display: block; width: auto; }
  .ldg-ledger thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .ldg-ledger tr { border-bottom: 3px double var(--ldg-rule-ink); padding: 16px 0 20px; }
  .ldg-ledger td { border: 0; padding: 0 0 10px; }
  .ldg-ledger td + td { border-left: 0; padding-left: 0; }
  .ldg-ledger .ldg-c-cost { text-align: left; }
  .ldg-ck {
    display: block; padding-bottom: 4px;
    font-family: var(--ldg-mono); font-size: 10px; font-weight: 500;
    letter-spacing: 0.16em; text-transform: uppercase; color: var(--ldg-muted);
  }
  .ldg-acts { flex-direction: row; flex-wrap: wrap; gap: 0 28px; padding-top: 4px; }
}

@media (prefers-reduced-motion: reduce) {
  .ldg-root * { transition: none !important; }
}
      `}</style>

      <div className="ldg-sheet">
        {/* ── running head ─────────────────────────────────────────── */}
        <nav className="ldg-runhead" aria-label="Sections">
          <span className="ldg-wordmark">Conviction</span>
          <div className="ldg-sections">
            <a href="/securities" aria-current="page">Securities</a>
            <a href="/convictions">Convictions</a>
            <a href="/">Portfolio</a>
            <a href="/news">News</a>
            <a href="/emerging">Emerging tech</a>
          </div>
        </nav>

        {/* ── folio head ───────────────────────────────────────────── */}
        <header className="ldg-head">
          <div>
            <p className="ldg-folio">
              Folio — CIK 1045810 &nbsp;·&nbsp; opened on Securities &nbsp;·&nbsp; fiscal year end 01/26
            </p>
            <h1>NVDA</h1>
            <p className="ldg-ident">
              NVIDIA Corporation &nbsp;·&nbsp; Semiconductors &amp; Related Devices &nbsp;·&nbsp; Nasdaq
            </p>
          </div>

          <form className="ldg-find" action="/securities" role="search">
            <label className="ldg-label" htmlFor="ldg-q">Index — find a security</label>
            <div className="ldg-find-row">
              <input
                id="ldg-q"
                name="ticker"
                type="search"
                defaultValue="NVDA"
                aria-describedby="ldg-q-note"
                autoComplete="off"
                spellCheck={false}
              />
              <button className="ldg-btn ldg-btn--submit" type="submit">Open</button>
            </div>
            <p className="ldg-prov" id="ldg-q-note">
              Ticker or CIK. The folio opens on the entry you name.
            </p>
          </form>
        </header>

        {/* ── THE REGISTER ─────────────────────────────────────────── */}
        <div className="ldg-colhead">
          <span className="ldg-label">Voucher</span>
          <span className="ldg-label">Entry — as stated</span>
          <span className="ldg-label">Counter-entry — per contra, what it rests on</span>
          <span className="ldg-label ldg-narrownote">
            Each entry is followed by its counter-entry, indented
          </span>
        </div>

        {/* group A ------------------------------------------------- */}
        <h2 className="ldg-grouphead">
          A &nbsp;What it is worth <span>three entries, all vouched</span>
        </h2>

        {/* A1 — price / after hours */}
        <div className="ldg-row">
          <div className="ldg-margin"><span className="ldg-v">v. 1</span></div>
          <div className="ldg-cell">
            <span className="ldg-key">Last traded</span>
            <span className="ldg-amt ldg-amt--lead">$184.92</span>
            <p className="ldg-prov">
              +1.34% &nbsp;·&nbsp; 3:58pm ET &nbsp;·&nbsp; consolidated tape, 15 min delayed
            </p>
          </div>
          <div className="ldg-cell ldg-cell--contra">
            <span className="ldg-label ldg-pc ldg-vh">Per contra</span>
            <span className="ldg-key">After hours</span>
            <span className="ldg-amt">$186.10</span>
            <p className="ldg-prov">
              +0.64% &nbsp;·&nbsp; same tape, after-hours session. Never promoted above the last sale.
            </p>
          </div>
        </div>

        {/* A2 — market cap / share count */}
        <div className="ldg-row">
          <div className="ldg-margin"><span className="ldg-v">v. 2</span></div>
          <div className="ldg-cell">
            <span className="ldg-key">Market capitalisation</span>
            <span className="ldg-amt">$4.49T</span>
            <p className="ldg-prov">
              Computed, not quoted: last sale multiplied by the share count opposite.
            </p>
          </div>
          <div className="ldg-cell ldg-cell--contra">
            <span className="ldg-label ldg-pc ldg-vh">Per contra</span>
            <span className="ldg-key">Shares outstanding</span>
            <span className="ldg-amt">24.30bn</span>
            <p className="ldg-prov">
              v. 2 — 10-Q &nbsp;·&nbsp; 2026-10-26, cover page. Filed as entry 01 in the ledger below.
            </p>
          </div>
        </div>

        {/* A3 — position in range / low-high-volume */}
        <div className="ldg-row">
          <div className="ldg-margin"><span className="ldg-v">v. 3</span></div>
          <div className="ldg-cell">
            <span className="ldg-key">Where it sits in 52 weeks</span>
            <span className="ldg-amt">78%</span>
            <p className="ldg-prov">
              Computed from daily bars: the last sale stands 78% of the way up the
              year&rsquo;s range.
            </p>
          </div>
          <div className="ldg-cell ldg-cell--contra">
            <span className="ldg-label ldg-pc ldg-vh">Per contra</span>
            <span className="ldg-key">Low &nbsp;·&nbsp; high</span>
            <span className="ldg-amt">$86.62 — $212.19</span>
            <div className="ldg-full">
              <svg
                className="ldg-scale"
                viewBox="0 0 1000 26"
                preserveAspectRatio="none"
                aria-hidden="true"
                focusable="false"
              >
                <line className="ldg-s-rule" x1="0" y1="13" x2="1000" y2="13" />
                <line className="ldg-s-tick" x1="1" y1="4" x2="1" y2="22" />
                <line className="ldg-s-tick" x1="999" y1="4" x2="999" y2="22" />
                <line className="ldg-s-mark" x1="780" y1="0" x2="780" y2="26" />
              </svg>
              <p className="ldg-prov">
                Avg volume 214.3M &nbsp;·&nbsp; daily bars, computed. The heavy rule is the last sale.
              </p>
            </div>
          </div>
        </div>

        {/* group B ------------------------------------------------- */}
        <h2 className="ldg-grouphead">
          B &nbsp;What you have staked <span>no voucher exists — see the foot of the folio</span>
        </h2>

        {/* B1 — held, SAMPLE, dashed rules, no voucher */}
        <div className="ldg-row ldg-row--novoucher">
          <div className="ldg-margin"><span className="ldg-v">no voucher</span></div>
          <div className="ldg-cell">
            <span className="ldg-key">Held — share of book</span>
            <span className="ldg-amt">12.4%</span>
            <p className="ldg-prov">
              <b className="ldg-mark">Sample</b> — no brokerage is connected to this page.
              This weight is invented.
            </p>
          </div>
          <div className="ldg-cell ldg-cell--contra">
            <span className="ldg-label ldg-pc ldg-vh">Per contra</span>
            <span className="ldg-key">Value &nbsp;·&nbsp; total return</span>
            <span className="ldg-amt">$48,210 &nbsp;·&nbsp; +186.3%</span>
            <p className="ldg-prov">
              <b className="ldg-mark">Sample</b> — invented alongside the weight. This is the only
              row on the folio that claims anything about your own money, and it is not your money.
            </p>
          </div>
        </div>

        {/* group C ------------------------------------------------- */}
        <h2 className="ldg-grouphead">
          C &nbsp;What you believe <span>unwritten — the entry is open</span>
        </h2>

        {/* C1 — conviction slot, empty state facing its disconfirming line */}
        <div className="ldg-row ldg-row--novoucher">
          <div className="ldg-margin"><span className="ldg-v">open</span></div>
          <div className="ldg-cell">
            <span className="ldg-key">Conviction</span>
            <span className="ldg-amt">—</span>
            <div className="ldg-full">
              <p className="ldg-slot-prose">No conviction attached.</p>
              <p className="ldg-prov" style={{ marginTop: "8px" }}>
                Opposite is the shape this entry takes once written: the conviction&rsquo;s dot and
                name, the exposure it carries as a share of book, and the one line of what would
                change your mind.
              </p>
              <button className="ldg-btn ldg-btn--secondary" type="button" style={{ marginTop: "10px" }}>
                Attach a thesis
              </button>
            </div>
          </div>
          <div className="ldg-cell ldg-cell--contra">
            <span className="ldg-label ldg-pc ldg-vh">Per contra</span>
            <span className="ldg-label ldg-full">Where the written entry goes</span>
            <div className="ldg-full ldg-skeleton" aria-hidden="true" inert>
              <div className="ldg-sk-line">
                <span className="ldg-key" style={{ color: "var(--ldg-muted)" }}>
                  <span className="ldg-dot" />Conviction
                </span>
                <span className="ldg-sk-val">— — —</span>
              </div>
              <div className="ldg-sk-line">
                <span className="ldg-key" style={{ color: "var(--ldg-muted)" }}>Exposure</span>
                <span className="ldg-sk-val">—.— % of book</span>
              </div>
              <div className="ldg-sk-line">
                <span className="ldg-key" style={{ color: "var(--ldg-muted)" }}>
                  What would change your mind
                </span>
                <span className="ldg-sk-wide">
                  &ldquo;— — — — — — — — — — — — — — — — — — —&rdquo;
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── MOVEMENT ─────────────────────────────────────────────── */}
        <section className="ldg-chart-wrap" aria-labelledby="ldg-move">
          <h2 className="ldg-h ldg-chart-h" id="ldg-move">Movement — six months</h2>
          <div className="ldg-ranges" role="group" aria-label="Chart range">
            <button className="ldg-range" type="button" aria-pressed="false">1D</button>
            <button className="ldg-range" type="button" aria-pressed="false">5D</button>
            <button className="ldg-range" type="button" aria-pressed="false">1M</button>
            <button className="ldg-range" type="button" aria-pressed="true">6M</button>
            <button className="ldg-range" type="button" aria-pressed="false">YTD</button>
            <button className="ldg-range" type="button" aria-pressed="false">5Y</button>
            <button className="ldg-range" type="button" aria-pressed="false">Total</button>
          </div>

          <figure>
            <div className="ldg-plot">
              <div className="ldg-svgbox">
                <svg
                  className="ldg-chart"
                  viewBox="0 0 1000 260"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="Six months of daily closes for NVDA, from about $148 in May 2026 to $184.92 on 18 November 2026, with a high of $212.19 in September and a pullback to $165 in late October."
                >
                  {/* ruled gridlines, in the faded blue-grey of ledger paper */}
                  <line className="ldg-grid" x1="0" y1="48.75" x2="1000" y2="48.75" />
                  <line className="ldg-grid" x1="0" y1="116.4" x2="1000" y2="116.4" />
                  <line className="ldg-grid" x1="0" y1="184.1" x2="1000" y2="184.1" />

                  {/* cross-reference: the date entries 01 and 02 were filed */}
                  <line className="ldg-vrule" x1="879" y1="0" x2="879" y2="260" />

                  <path
                    className="ldg-line"
                    d="M0,187.2 L38.5,205.4 L76.9,176.8 L115.4,161.2 L153.8,184.6 L192.3,150.8
                       L230.8,127.4 L269.2,140.4 L307.7,109.2 L346.2,88.4 L384.6,101.4 L423.1,70.2
                       L461.5,54.6 L500,75.4 L538.5,44.2 L576.9,20.8 L615.4,36.4 L653.8,59.8
                       L692.3,83.2 L730.8,114.4 L769.2,132.6 L807.7,122.2 L846.2,143 L884.6,124.8
                       L923.1,104 L961.5,106.6 L996,89.6"
                  />
                  <line className="ldg-point" x1="996" y1="89.6" x2="996" y2="90.1" />
                </svg>
              </div>
              <div className="ldg-ylabs">
                <span className="ldg-ylab" style={{ top: "18.75%" }}>$200</span>
                <span className="ldg-ylab" style={{ top: "44.77%" }}>$175</span>
                <span className="ldg-ylab" style={{ top: "70.81%" }}>$150</span>
              </div>
            </div>

            <div className="ldg-months" aria-hidden="true">
              <span>May</span><span>Jun</span><span>Jul</span><span>Aug</span>
              <span>Sep</span><span>Oct</span><span>Nov</span>
            </div>

            <figcaption className="ldg-prov ldg-caption" style={{ maxWidth: "68ch" }}>
              Consolidated tape, 15 minutes delayed &nbsp;·&nbsp; adjusted for splits.
              <br />
              The vertical rule marks 2026-10-26, where entries 01 and 02 were filed.
              Entry 03 falls before this range.
            </figcaption>
          </figure>
        </section>

        {/* ── MEMORANDUM: how it earns, facing what tests it ───────── */}
        <section className="ldg-memo" style={{ paddingTop: "48px" }}>
          <div className="ldg-margin" style={{ paddingTop: "4px" }}>
            <span className="ldg-v">mem.</span>
          </div>

          <div className="ldg-cell" style={{ display: "block" }}>
            <h2 className="ldg-h" id="ldg-earns" style={{ paddingBottom: "14px" }}>
              How this company earns
            </h2>
            <p className="ldg-prose">
              NVIDIA sells the accelerators that train and run large models, and increasingly
              the whole rack around them: networking, interconnect, and the software layer that
              makes a cluster behave like one machine. Data-center revenue is the business now;
              gaming, visualization and automotive are rounding errors beside it. The pricing
              power is CUDA — fifteen years of libraries and tooling that a competitor cannot
              ship at any price.
            </p>
          </div>

          <div className="ldg-cell ldg-cell--contra ldg-memo-contra" style={{ display: "block" }}>
            <span className="ldg-label ldg-pc ldg-vh">Per contra</span>
            <h3 className="ldg-h3">What tests it today</h3>
            <p className="ldg-news-line">
              <a href="/news">
                Microsoft lifts capex guidance again and names accelerator supply as the
                constraint
              </a>
            </p>
            <p className="ldg-prov" style={{ marginTop: "10px" }}>
              Bears on <i className="ldg-ref">Compute buildout</i> &nbsp;·&nbsp; 2h ago &nbsp;·&nbsp; one line only;
              the feed lives on News.
            </p>
          </div>
        </section>

        {/* ── RESEARCH ─────────────────────────────────────────────── */}
        <section className="ldg-research" aria-labelledby="ldg-research-h">
          <h2 className="ldg-h" id="ldg-research-h">Research</h2>
          <nav className="ldg-tabs" aria-label="Research sections for NVDA">
            <a href="?tab=valuation">Valuation <span className="ldg-tabmark">sample</span></a>
            <a href="?tab=comps">Comps <span className="ldg-tabmark">sample</span></a>
            <a href="?tab=targets">Targets <span className="ldg-tabmark">sample</span></a>
            <a href="?tab=filings" aria-current="page">Filings <span className="ldg-tabmark">live</span></a>
            <a href="?tab=debates">Debates <span className="ldg-tabmark">sample</span></a>
          </nav>

          <table className="ldg-ledger" id="ldg-filings">
            <caption>
              Filings ledger — newest first, live from EDGAR. Takeaways are read from the
              document itself; the estimate is the cost of that read, shown before you press.
              The four other research sections carry sample content and are marked so above.
            </caption>
            <thead>
              <tr>
                <th scope="col" className="ldg-c-entry">Entry</th>
                <th scope="col" className="ldg-c-date">Date</th>
                <th scope="col" className="ldg-c-form">Form</th>
                <th scope="col">Description</th>
                <th scope="col" className="ldg-c-cost">Est. cost</th>
                <th scope="col" className="ldg-c-act">Endorsement</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="ldg-c-entry">
                  <span className="ldg-ck">Entry</span>
                  <span className="ldg-num">01</span>
                </td>
                <td className="ldg-c-date">
                  <span className="ldg-ck">Date</span>
                  <span className="ldg-num">2026-10-26</span>
                </td>
                <td className="ldg-c-form">
                  <span className="ldg-ck">Form</span>
                  <span className="ldg-num">10-Q</span>
                </td>
                <td>
                  <span className="ldg-ck">Description</span>
                  <span className="ldg-desc">
                    Quarterly report for the period ended September 28, 2026
                  </span>
                </td>
                <td className="ldg-c-cost">
                  <span className="ldg-ck">Est. cost</span>
                  <span className="ldg-num">~$0.10</span>
                </td>
                <td className="ldg-c-act">
                  <span className="ldg-ck">Endorsement</span>
                  <span className="ldg-acts">
                    <button className="ldg-btn ldg-btn--primary" type="button">
                      Biggest takeaways
                    </button>
                    <button className="ldg-btn ldg-btn--secondary" type="button">
                      Open on EDGAR
                    </button>
                  </span>
                </td>
              </tr>
              <tr>
                <td className="ldg-c-entry">
                  <span className="ldg-ck">Entry</span>
                  <span className="ldg-num">02</span>
                </td>
                <td className="ldg-c-date">
                  <span className="ldg-ck">Date</span>
                  <span className="ldg-num">2026-10-26</span>
                </td>
                <td className="ldg-c-form">
                  <span className="ldg-ck">Form</span>
                  <span className="ldg-num">8-K</span>
                </td>
                <td>
                  <span className="ldg-ck">Description</span>
                  <span className="ldg-desc">
                    Results of Operations and Financial Condition (Item 2.02)
                  </span>
                </td>
                <td className="ldg-c-cost">
                  <span className="ldg-ck">Est. cost</span>
                  <span className="ldg-num">~$0.05</span>
                </td>
                <td className="ldg-c-act">
                  <span className="ldg-ck">Endorsement</span>
                  <span className="ldg-acts">
                    <button className="ldg-btn ldg-btn--primary" type="button">
                      Biggest takeaways
                    </button>
                    <button className="ldg-btn ldg-btn--secondary" type="button">
                      Open on EDGAR
                    </button>
                  </span>
                </td>
              </tr>
              <tr>
                <td className="ldg-c-entry">
                  <span className="ldg-ck">Entry</span>
                  <span className="ldg-num">03</span>
                </td>
                <td className="ldg-c-date">
                  <span className="ldg-ck">Date</span>
                  <span className="ldg-num">2026-02-21</span>
                </td>
                <td className="ldg-c-form">
                  <span className="ldg-ck">Form</span>
                  <span className="ldg-num">10-K</span>
                </td>
                <td>
                  <span className="ldg-ck">Description</span>
                  <span className="ldg-desc">
                    Annual report for the fiscal year ended January 26, 2026
                  </span>
                </td>
                <td className="ldg-c-cost">
                  <span className="ldg-ck">Est. cost</span>
                  <span className="ldg-num">~$0.32</span>
                </td>
                <td className="ldg-c-act">
                  <span className="ldg-ck">Endorsement</span>
                  <span className="ldg-acts">
                    <button className="ldg-btn ldg-btn--primary" type="button">
                      Biggest takeaways
                    </button>
                    <button className="ldg-btn ldg-btn--secondary" type="button">
                      Open on EDGAR
                    </button>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        {/* ── folio foot ───────────────────────────────────────────── */}
        <footer className="ldg-foot">
          <p className="ldg-folio">
            Folio CIK 1045810 &nbsp;·&nbsp; NVDA &nbsp;·&nbsp; 5 entries, 3 vouched, 1 sample, 1 open
          </p>
          <div className="ldg-legend">
            <p className="ldg-prov">
              <span className="ldg-swatch" />
              Solid rule — the row was entered from a named source, and its voucher cites it.
            </p>
            <p className="ldg-prov">
              <span className="ldg-swatch ldg-swatch--dash" />
              Dashed rule — no voucher. The row is sample or unwritten, and says which in words.
            </p>
            <p className="ldg-prov">
              Nothing is executed in this folio. It reads; it never trades.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
