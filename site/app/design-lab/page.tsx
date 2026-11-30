import Link from "next/link";

/** Design lab index.
 *
 *  THROWAWAY. Ten concepts of the Securities research page, one per visual
 *  direction, built to be chosen between. This route is deliberately absent
 *  from `lib/nav.ts`, so it appears in neither the rail nor the command
 *  palette. Delete `app/design-lab/` before launch.
 *
 *  Every concept renders the same content — the same NVDA identity, price,
 *  provenance lines, 52-week range, market cap, business paragraph, five
 *  research tabs and three filings — so the comparison is about design and
 *  not about content.
 */

export const metadata = { title: "Design lab" };

interface Concept {
  n: number;
  slug: string;
  name: string;
  mood: string;
  layout: string;
  /** The one idea the direction is built on. */
  signature: string;
  /** Where this style is the right answer. */
  suits: string;
  /** The direction's own stated cost, in its author's judgement. */
  cost: string;
  /** How this concept marks a figure the product invented. */
  provenance: string;
  ground: "light" | "dark";
}

const CONCEPTS: Concept[] = [
  {
    n: 1,
    slug: "1-ledger",
    name: "Ledger",
    mood: "austere · accountable · archival",
    layout: "Ruled double-entry columns, no cards at all",
    signature:
      "Every pinned figure is a double entry facing its counter-entry across one unbroken gutter rule — price faces what you paid, market cap faces the share count that produced it.",
    suits:
      "A single accountable owner holding themselves to a written record rather than shopping for a number.",
    cost:
      "Light-on-cream, so it is the one concept that does not answer the night-reading case; a dark Ledger needs new palette logic, not a toggle.",
    provenance: "Rule style — solid means a voucher cites the source, dashed means none exists",
    ground: "light",
  },
  {
    n: 2,
    slug: "2-docket",
    name: "Docket",
    mood: "adversarial · procedural · grave",
    layout: "A numbered court record with lettered exhibits and a real margin",
    signature:
      "No figure carries its own provenance line. Every citation lives in a right-hand margin keyed to a line number, so the record is ruled and the annotations are not.",
    suits:
      "Content that is a contested claim, where the reader's job is adjudication rather than monitoring.",
    cost:
      "A record that stamps NO CLAIM ON FILE in red every visit will nag by the thirtieth session. At 1440 a citation sits 352px from the figure it qualifies.",
    provenance: "A margin keyed to line numbers, with legal redline change bars",
    ground: "light",
  },
  {
    n: 3,
    slug: "3-observatory",
    name: "Observatory",
    mood: "nocturnal · machined · calm",
    layout: "Radial instrument cluster over a linear observer's log",
    signature:
      "The 52-week range is a 270° graduated dial, and the 90° the arc deliberately leaves open is the conviction's berth — an empty mount hanging from a plumb line dropped from the price.",
    suits:
      "A reader after the close, lights down, who reads instruments rather than dashboards and wants accuracy over reassurance.",
    cost:
      "The dial answers exactly one figure well. Prose and filings cannot be radial, so two-thirds of the page is a conventional column and the horizon rule papers over a real seam.",
    provenance: "An amber warning lamp, used only for unverified values",
    ground: "dark",
  },
  {
    n: 4,
    slug: "4-specimen",
    name: "Specimen",
    mood: "scholarly · tactile · quiet",
    layout: "A fine-lined plate beside a letterpress catalogue label",
    signature:
      "The conviction slot is a determination label left unfilled — ruled blank lines, field names in small caps, an open uncoloured dot. The product's missing knowledge looks like a label awaiting a hand.",
    suits:
      "One expert reader who returns, where the value is a careful cited claim rather than a live feed.",
    cost:
      "A museum register is past tense and settled; a live after-hours price sits badly in it. Natively light, and cannot simply be inverted.",
    provenance: "Collection grammar — Det. for a fixed source, Det. uncertain · sample for one not confirmed",
    ground: "light",
  },
  {
    n: 5,
    slug: "5-grid",
    name: "Grid",
    mood: "rigorous · spacious · absolute",
    layout: "Swiss 12-column modular grid, left visible as a working proof",
    signature:
      "The 52-week range drawn as a true architectural dimension line across the full measure, with extension ticks, decade graduations and a witness mark at 78%.",
    suits:
      "Reference and research surfaces where the product's credibility is its restraint. Wrong for anything that has to sell or onboard.",
    cost:
      "The violent type scale spends everything on the first glance. On the tenth visit a 180px ticker is the least useful element on screen, and the grid gives no graceful way to demote it.",
    provenance: "Superscript numerals resolved in a numbered bibliography plate; sample set in outline type",
    ground: "light",
  },
  {
    n: 6,
    slug: "6-tape",
    name: "Tape",
    mood: "blunt · industrial · loud",
    layout: "Full-bleed slab stack with exposed seams",
    signature:
      "Provenance is the weld. Every seam between two slabs is a strip naming where the figures above it came from, so the source lines are literally what holds the page together.",
    suits:
      "The one-second glance — did a filing land, is anything wrong. Not the ninety-second sit-down.",
    cost:
      "Its author's verdict: loudness is wrong here. The takeaways button is the loudest control but only the sixth loudest object, and full-slab orange at 1am tires a dark-adapted eye by the third scroll.",
    provenance: "A provenance seam under each group, plus an overprinted rotated SAMPLE stamp",
    ground: "dark",
  },
  {
    n: 7,
    slug: "7-teleprompter",
    name: "Teleprompter",
    mood: "literary · nocturnal · exacting",
    layout: "One 64-character column. No panes, no cards, no tables, no stat tiles",
    signature:
      "Every figure is set inline in a sentence: “the company is worth $4.49T — arithmetic, not opinion: the close multiplied by the 24.30bn shares the last quarterly report put on the register.”",
    suits:
      "Products whose core act is reading a long argument and deciding, where provenance must be checkable without interrupting the read.",
    cost:
      "Two things resist prose: the chart, and repeating rows. Three filings was the honest limit — eight peers by five multiples would break the direction.",
    provenance: "Typeface — upright mono with a solid rule for live, italic serif with a broken rule for sample",
    ground: "light",
  },
  {
    n: 8,
    slug: "8-splitflap",
    name: "Split-flap",
    mood: "kinetic · industrial · public",
    layout: "Three fixed columns that never vary: figure / reading / status",
    signature:
      "The conviction slot is a board row with nothing scheduled — the three things a filled board would set, rendered as labelled blank flap cells, so you see the shape of the missing answer.",
    suits:
      "The reader who wants to re-read one name from across the room: long enough to scan a board, not long enough to parse a dashboard.",
    cost:
      "A board cannot hold a paragraph, so “how this company earns” sits below the board rather than beside the price. The full-width board also abandons the rail entirely.",
    provenance: "A three-state status column — Live / Sample / No thesis — with a station key at the foot",
    ground: "dark",
  },
  {
    n: 9,
    slug: "9-desk",
    name: "Desk",
    mood: "warm · close · considered",
    layout: "Layered index cards on felt. Space and depth, not a grid",
    signature:
      "Provenance is depth. The one live research card is cream, square to the viewer, deepest shadow; the four sample cards are manila, red-edged, and fanned physically behind it.",
    suits:
      "Single-author research, where the content is the owner's own thinking and the product should feel inhabited rather than operated.",
    cost:
      "Depth does not survive a phone — but material does, because live-versus-sample was built on four redundant cues of which depth was only one. A desktop concept, merely acceptable at 390.",
    provenance: "Depth and card stock — cream and square for live, manila and fanned behind for sample",
    ground: "dark",
  },
  {
    n: 10,
    slug: "10-blueprint",
    name: "Blueprint",
    mood: "exacting · cool · surveyed",
    layout: "A drafting sheet: grid reference, leader-line callouts, title block",
    signature:
      "The Held figure is deliberately not drawn on the sheet — an amber dashed hexagon with nothing to point at, because it has no source. It exists only in the schedule and as a revision.",
    suits:
      "A reader who wants to know not just the number but who certified it, and who will read a legend once and read the sheet faster forever.",
    cost:
      "A drawing sheet is an issued document — fixed, dated, signed. An interface that re-issues itself every fifteen minutes is conceptually at odds with one.",
    provenance: "A figure schedule mapping tag → value → source, plus a revision register in the title block",
    ground: "dark",
  },
];

export default function DesignLabIndex() {
  return (
    <div className="gal-root">
      <style>{`
        .gal-root {
          position: fixed; inset: 0; overflow: auto; z-index: 50;
          background: #16161a; color: #e8e8ea;
          font-family: var(--font-dm-sans), system-ui, sans-serif;
          -webkit-font-smoothing: antialiased;
        }
        .gal-root :where(p, h1, h2, h3, ul, li) { margin: 0; max-width: none; }
        .gal-root :where(a) { color: inherit; text-decoration: none; }
        .gal-wrap { max-width: 1180px; margin: 0 auto; padding: 48px 16px 96px; }
        @media (min-width: 900px) { .gal-wrap { padding: 64px 32px 120px; } }

        .gal-kicker {
          font-size: 11.5px; letter-spacing: 0.14em; text-transform: uppercase;
          color: #8e8e96; margin-bottom: 14px;
        }
        .gal-h1 {
          font-size: clamp(30px, 5vw, 46px); font-weight: 600; letter-spacing: -0.022em;
          line-height: 1.04; margin-bottom: 18px;
        }
        .gal-lede { font-size: 16px; line-height: 1.6; color: #b7b7bf; max-width: 68ch; }
        .gal-lede + .gal-lede { margin-top: 12px; }
        .gal-lede b { color: #e8e8ea; font-weight: 500; }

        .gal-note {
          margin-top: 28px; padding: 14px 16px;
          border: 1px solid #34343c; border-left: 3px solid #c8a349;
          background: #1c1c21; border-radius: 0 6px 6px 0;
          font-size: 13.5px; line-height: 1.6; color: #c3c3cb; max-width: 76ch;
        }

        .gal-rule { height: 1px; background: #2c2c33; margin: 44px 0 36px; }

        .gal-grid { display: grid; gap: 18px; }
        @media (min-width: 760px) { .gal-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (min-width: 1140px) { .gal-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

        .gal-card {
          display: flex; flex-direction: column; gap: 11px;
          background: #1c1c21; border: 1px solid #30303a; border-radius: 10px;
          padding: 20px 20px 22px; min-width: 0;
          transition: border-color 120ms linear, background 120ms linear;
        }
        .gal-card:hover { border-color: #55555f; background: #202026; }
        .gal-card:focus-visible { outline: 2px solid #7fa9dd; outline-offset: 3px; }

        .gal-top { display: flex; align-items: baseline; gap: 10px; }
        .gal-n {
          font-family: var(--font-dm-mono), ui-monospace, monospace;
          font-size: 12px; color: #787882; flex: none; font-variant-numeric: tabular-nums;
        }
        .gal-name { font-size: 21px; font-weight: 600; letter-spacing: -0.014em; }
        .gal-ground {
          margin-left: auto; flex: none; font-size: 10.5px; letter-spacing: 0.08em;
          text-transform: uppercase; color: #8e8e96;
          border: 1px solid #3a3a44; border-radius: 999px; padding: 3px 8px;
        }
        .gal-mood { font-size: 12.5px; color: #9a9aa4; letter-spacing: 0.01em; }
        .gal-layout { font-size: 13px; color: #c3c3cb; line-height: 1.5; }

        .gal-sig { font-size: 14px; line-height: 1.58; color: #e2e2e6; }

        .gal-dl { display: grid; gap: 9px; margin-top: 2px; }
        .gal-row { display: grid; gap: 2px; }
        .gal-k {
          font-size: 10.5px; letter-spacing: 0.1em; text-transform: uppercase; color: #787882;
        }
        .gal-v { font-size: 12.5px; line-height: 1.55; color: #a9a9b3; }

        .gal-open {
          margin-top: auto; padding-top: 14px; border-top: 1px solid #2c2c33;
          font-size: 13px; font-weight: 500; color: #9cc0ea;
          display: inline-flex; align-items: center; gap: 6px; min-height: 24px;
        }
        .gal-card:hover .gal-open { color: #bcd6f4; }

        .gal-h2 {
          font-size: 13px; letter-spacing: 0.12em; text-transform: uppercase;
          color: #8e8e96; margin-bottom: 16px;
        }
        .gal-prov { display: grid; gap: 1px; background: #2c2c33; border: 1px solid #2c2c33; border-radius: 8px; overflow: hidden; }
        .gal-prow { display: grid; gap: 3px; background: #1c1c21; padding: 12px 15px; }
        @media (min-width: 720px) {
          .gal-prow { grid-template-columns: 150px minmax(0, 1fr); gap: 18px; align-items: baseline; }
        }
        .gal-pname { font-size: 13.5px; font-weight: 500; color: #e2e2e6; }
        .gal-pmech { font-size: 13px; line-height: 1.5; color: #a9a9b3; }
      `}</style>

      <div className="gal-wrap">
        <p className="gal-kicker">Conviction · throwaway route</p>
        <h1 className="gal-h1">Design lab — ten Securities pages</h1>

        <p className="gal-lede">
          Ten concepts of the <b>Securities research page</b>, the product&rsquo;s main surface,
          each built in one deliberately different visual direction. Open them side by side and
          choose.
        </p>
        <p className="gal-lede">
          Every concept renders <b>identical content</b> — the same NVDA identity, the same
          <span> </span>
          <b>$184.92</b> with its provenance line, the same 52-week range at 78%, the same
          <span> </span>
          <b>$4.49T</b> market cap citing 24.30bn shares, the same business paragraph, the same
          five research tabs with Filings as the only live one, and the same three filings. So any
          difference you see is a design difference, not a content one.
        </p>
        <p className="gal-lede">
          Each also had to solve two things this product actually cares about: the{" "}
          <b>empty conviction slot</b>, and marking a figure the product invented — including{" "}
          <b>Held</b>, the one figure on the page that claims something about your own money and
          is not real.
        </p>

        <div className="gal-note">
          <b>Charts are illustrative in every concept.</b> The paths are hand-drawn, so no
          concept&rsquo;s chart is evidence of what the real one will look like. Judge the chart&rsquo;s
          placement, size and caption — not its shape. Nothing here is wired to live data.
        </div>

        <div className="gal-rule" />

        <div className="gal-grid">
          {CONCEPTS.map((c) => (
            <Link key={c.slug} className="gal-card" href={`/design-lab/${c.slug}`}>
              <div className="gal-top">
                <span className="gal-n">{String(c.n).padStart(2, "0")}</span>
                <span className="gal-name">{c.name}</span>
                <span className="gal-ground">{c.ground}</span>
              </div>
              <p className="gal-mood">{c.mood}</p>
              <p className="gal-layout">{c.layout}</p>
              <p className="gal-sig">{c.signature}</p>
              <div className="gal-dl">
                <div className="gal-row">
                  <span className="gal-k">Suits best</span>
                  <span className="gal-v">{c.suits}</span>
                </div>
                <div className="gal-row">
                  <span className="gal-k">Its own stated cost</span>
                  <span className="gal-v">{c.cost}</span>
                </div>
              </div>
              <span className="gal-open">Open concept &rarr;</span>
            </Link>
          ))}
        </div>

        <div className="gal-rule" />

        <h2 className="gal-h2">Ten answers to one problem: marking what is not real</h2>
        <p className="gal-lede" style={{ marginBottom: 18 }}>
          No agent saw another&rsquo;s work, and none of them solved per-figure provenance with
          colour. That matters: if provenance can be carried by rule, margin, vocabulary,
          typeface, depth or a schedule, then all three data hues stay free for conviction
          identity — the one job no competitor&rsquo;s colour does.
        </p>
        <div className="gal-prov">
          {CONCEPTS.map((c) => (
            <div key={c.slug} className="gal-prow">
              <span className="gal-pname">{c.name}</span>
              <span className="gal-pmech">{c.provenance}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
