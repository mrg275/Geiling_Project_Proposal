# UX brief — Conviction

Structural research for a personal investing interface. Layout, hierarchy, flows and
patterns only; no colour, type or visual-style decisions. Every observation below comes
from a page actually fetched on 18 November 2026. Where a page would not load, it is
named as such and left out of the comparison rather than described from memory.

---

## Product and user

Conviction is a single-user reading surface for one retail investor running a
concentrated, thesis-driven book: a portfolio read against the convictions behind it
rather than against a benchmark. Nothing is ever executed in it, nothing is shared, and
no one else logs in. The session is minutes of considered reading at a desk, usually at
night — the question being answered is "do I still believe this", not "what is the
price".

That single fact removes the organising principle of every product studied. All of them
are built to convert a reader into an action: a trade, a subscription, a watchlist add,
a shared strategy. Conviction has no conversion. The slot those products reserve for a
primary action is free, and the research below is largely about what should occupy it.

---

## Products studied

Loaded and read directly:

| Product | URL | Why it is relevant |
| --- | --- | --- |
| Stock Analysis | https://stockanalysis.com/stocks/nvda | The cleanest research-dense ticker page on the public web; the de facto convention for ordering price / chart / fundamentals / description |
| Finviz | https://finviz.com/quote.ashx?t=NVDA | The density ceiling: ~100 label/value pairs above the news. Shows what over-packing costs |
| Fintel | https://fintel.io/s/us/nvda | Four levels of navigation and locked rows; the failure case for both nav depth and provenance |
| Public | https://public.com/stocks/nvda | A retail reading page whose real purpose is a trade panel; also shipped `$0.00` and `$undefined` to a live page |
| Composer (public strategy page) | https://www.composer.trade/trading-strategies/backtest-vol-hedge-momentum-XNm4wlDeQ2zmrR2hif0W | The best observed answer to "written logic above dense performance tables" |
| Simply Wall St (community Narrative) | https://www.simplywall.st/narratives/z8gtxla4-my-take-on-palantir | The only product studied where a user writes a thesis and the app attaches a number to it. Closest living analogue to the Convictions surface |
| Koyfin (marketing + help centre) | https://www.koyfin.com/help/getting-started-with-koyfin/ · https://www.koyfin.com/features/company-snapshots/ · https://koyfin.com/help/global-equities-fundamentals-valuatiion | Left side menu, right sidebar, `/` command bar, snapshot ordering — from the vendor's own documentation, not the app |
| Linear | https://linear.app/enablement/guides/navigating-linear | Keyboard-driven list/detail reading UI; sidebar order and the ⌘K-versus-`/` split |
| M1 Finance | https://m1.com/ | Portfolio-as-container ("Pie"), and what happens to a holding that belongs to no container |
| Notion | https://www.notion.com/help/layouts | Pinned properties, body, and a right-hand details panel — structured metadata beside long prose |
| Obsidian | https://obsidian.md/help/properties | Metadata block above the note body, with a three-way visibility switch |
| Readwise Reader | https://readwise.io/read | A reading-first product's own account of keyboard reading and queue triage |
| Superhuman | https://superhuman.com/ | Checked as the archetypal keyboard-first product; see the note under *Meaningful differences* |
| Roic.ai | https://roic.ai/ | Its ticker search now offers exactly two destinations per symbol, "Financials" and "Summary" — the most aggressive simplification observed |
| TIKR | https://www.tikr.com/ | A Koyfin-class terminal's own framing of the research workflow |

**Could not be loaded, and therefore excluded from the comparison:**

- **Roic.ai's ticker page** (`roic.ai/quote/NVDA`, both with and without `www`) returned
  HTTP 403 on every attempt. The landing page loaded; the research page did not. So the
  Roic.ai evidence below is limited to what its own search suggestions reveal.
- **Fiscal.ai / Finchat** returned HTTP 429 on five attempts across four paths over the
  course of the research. No page from that domain was read. It is named in the task
  brief and its absence is a real gap in the Q4 comparison.
- **Simply Wall St's company report** (`simplywall.st/stocks/...`) returned 403. Only the
  community Narrative page loaded — which happens to be the more useful of the two for
  this product.
- **Atom Finance** redirects `atom.finance` → `go.atom.finance`, which returns 404.
- **Savvy Trader** returned a page title and no body. One second-hand detail is cited
  below and flagged as second-hand.
- **Bloomberg Terminal** has no publicly fetchable screen. Density conventions below are
  grounded in Finviz and Fintel, which I did read, rather than in Bloomberg.

---

## Shared patterns — treat these as defaults

Nearly every research page studied agrees on the following, and departing from any of
them needs a reason.

1. **Identity, then price, then shape of the move, then everything else.** Stock
   Analysis, Finviz and Public all open with company name + ticker, then the last price
   and the change, then a time-range control. Nobody opens with fundamentals.
2. **A single compact provenance line immediately under the name.** Stock Analysis prints
   `NASDAQ: NVDA · Real-Time Price · USD` and then
   `Nov 18, 2026, 11:17 AM EST - Market open`. Five facts — venue, symbol, data class,
   currency, freshness and session — in two quiet lines of small type. This is the most
   information-dense and least noisy provenance pattern in the set.
3. **Range controls as a row of short labels, not a dropdown.** Stock Analysis:
   `1D 5D 1M YTD 3M 6M 1Y 5Y Max`. Composer: `1M 3M 6M YTD 1Y 3Y Max`. Public: `1D`
   through `All`, plus `Custom`. Conviction's seven (`1D/5D/1M/6M/YTD/5Y/Total`) sit
   inside the convention.
4. **A label/value stat grid, not a table, for the snapshot figures.** Everyone uses
   label-above-value or label-beside-value pairs in a grid. Tables are reserved for
   things with repeating rows (peers, filings, ratings).
5. **A second, per-entity navigation level.** Stock Analysis: nine tabs (`Overview,
   Financials, Forecast, Statistics, Metrics, Dividends, History, Profile, Chart`).
   Finviz: seven (`Overview, Compare, Short Interest, Financials, Options, Filings,
   Dilution`). Conviction's five research tabs are the same pattern.
6. **News last, or close to it.** Stock Analysis, Finviz and Public all put the headline
   list below the numbers. Nobody leads with news on a ticker page.
7. **Classification as chips.** Finviz: `Technology`, `Semiconductors`, `USA`, `Mega`,
   `NASD`. Stock Analysis puts the same facts in a labelled key/value list under
   "About NVDA". Chips win on scan speed; the list wins on precision.
8. **Theme is a setting, not a control.** Stock Analysis puts `Site Theme` Light/Dark in
   the **footer**. Fintel puts "Toggle Dark/Light Mode" in a utility row. Nobody gives
   it a seat in the primary header.
9. **Keyboard products order the sidebar personal-first.** Linear's documented order is
   `Inbox` → `My Issues` → `Workspace` → `Your teams` → `Favorites`: what is mine, then
   what is shared, then what I pinned.
10. **`/` finds a thing; ⌘K does a thing.** Linear documents both, separately: ⌘K
    "open pages or run actions", `/` "search across issues, projects, and documents",
    including by identifier (`LIN-123`). Koyfin's help independently documents `/` as the
    key for its "Command & Search Bar". Two products, same split, arrived at separately.

---

## Meaningful differences — where the real decisions are

**Where the business description goes.** This is a genuine three-way split.
Public puts "About NVIDIA (NVDA)" **first** in its content area, above every stat.
Stock Analysis puts "About NVDA" **immediately below** the chart and stat grid, with a
`[Read more]` truncation and a `Full Company Profile` link. Finviz puts the company
description **at the very bottom**, below ~100 metrics, a 20-row ratings table, a long
news feed and a ~50-row insider table. The trade-off is who the page is for: Finviz
assumes you already know what the company does and are checking numbers; Public assumes
you do not and is trying to sell you a first trade. Conviction's reader is neither — they
are deciding whether a thesis still holds, which means "how this company earns" is part
of the argument, not reference material. Stock Analysis's placement is the right one and
Finviz's is actively wrong for this product.

**Prose before numbers, or numbers before prose.** Composer's public strategy page runs
`About` → `How it works` → `Value prop` → chart → `Performance` → `Performance Metrics` →
`Invest in this strategy`. Three prose sections before any figure, and the primary action
*after* the evidence. But Composer hedges: it prints `Today's Change (Nov 18, 2026)`
in the header, above the prose, because a returning reader needs one number before
they'll read three paragraphs. Simply Wall St does the opposite — pins
`Fair Value US$319.28` / `Share price 18 Mar US$156.56` / `51.0% undervalued intrinsic
discount` in the header and makes the thesis a single long text block below. The
trade-off is first read versus tenth read, and Composer's hedge is the resolution: one
number pinned, the argument below it.

**Nav on top versus nav on the left.** The split is not density, it is **catalogue
versus workspace**. Products you enter from a search engine and leave again put
navigation on top: Stock Analysis has 15 top-level items, Finviz 12, Fintel 11 with
roughly 40 per-ticker sub-pages. Koyfin — the only one in the set designed to be lived
in for an hour — is documented as "organized into several sections that you can access
via the left side menu", with a right sidebar for "watchlists, movers and news" and a
`/` command bar on top. Linear, a reading UI, is also left-railed. Conviction is a
workspace, not a catalogue.

**How many per-entity tabs.** Roic.ai's own ticker search suggestions offer exactly two
destinations per symbol — `Financials` and `Summary`. Stock Analysis offers nine. Fintel
offers around forty, grouped under `Owners`, `Short Interest`, `Financials`, `Options`,
`Filings` plus a dozen standalone items. Fintel's version is unreadable: its menu even
leaks a raw localisation key, `nav.options.options-flow-latest-day-stocks`, into the
visible interface. Stock Analysis's nine fail the plain-language test in a quieter way —
`Statistics` and `Metrics` are adjacent tabs and nothing in either name tells you which
holds what.

**Whether a thesis gets a revision history.** Simply Wall St's Narrative page carries two
sibling tabs: `Narrative` and `Updates0`. The thesis has a changelog. Nothing else
studied has this, and it is the single most transferable idea in the set.

**Superhuman, noted for the record.** It is in the task brief as a keyboard-driven
reading UI. Its current landing page — headline "Superpowers, everywhere you work" —
does not mention keyboard shortcuts, a command palette, or a list/detail layout
anywhere. The archetypal keyboard-first product no longer markets the keyboard; it
markets agents. That is a positioning fact, not a structural one, and there is nothing
here to copy.

---

## The eight questions

### Q4 (centrepiece) — what belongs above the fold on a security research page

This is the one surface that is finished, the one with the most reuse, and the one the
other four will inherit from. Here is what each product that loaded actually puts first,
in observed order.

**Stock Analysis — `stockanalysis.com/stocks/nvda`** (text order as served; I observed
DOM order, not column placement, so treat left/right positioning as unverified):

1. Promo banner (Black Friday, `Claim Offer` / `Dismiss`) — above the subject of the page
2. `NVIDIA Corporation (NVDA)`
3. `NASDAQ: NVDA · Real-Time Price · USD`
4. `152.16` · `-3.30 (-2.12%)`
5. `Nov 18, 2026, 11:17 AM EST - Market open`
6. Tab row: `Overview Financials Forecast Statistics Metrics Dividends History Profile Chart`
7. Chart action buttons: `Full Chart` `Watchlist` `Alerts` `Compare`
8. Range row, then the chart
9. An 18-item stat grid in this exact order: `Market Cap`, `Revenue (ttm)`,
   `Net Income`, `EPS`, `Shares Out`, `PE Ratio`, `Forward PE`, `Dividend`,
   `Ex-Dividend Date`, `Volume`, `Open`, `Previous Close`, `Day's Range`,
   `52-Week Range`, `Beta`, `Analysts`, `Price Target`, `Earnings Date`
10. `About NVDA` — description with `[Read more]`, then `Industry`, `Sector`, `IPO Date`,
    `Employees`, `Stock Exchange`, `Ticker Symbol`, `Website`, then `Full Company Profile`
11. `Financial Performance` (prose + `Financial Statements` link)
12. `Analyst Summary` (prose + `Price Target` callout + `Analyst Consensus: Buy`)
13. `News` with filter tabs `All / Videos / Press Releases / Transcripts / Filings /
    Chat Conversation`, then `Load More News`

Read the ordering of that stat grid closely. It is not grouped by theme. It opens with
scale and profitability (`Market Cap`, `Revenue`, `Net Income`, `EPS`), then share count,
then two multiples, then dividends, then it switches register entirely into
trading mechanics (`Volume`, `Open`, `Previous Close`, `Day's Range`), then risk, then
analyst consensus, then one calendar date. Three different kinds of question are
interleaved in one grid: *how big is this business*, *how did it trade today*, *what do
other people think*. For a reading session, those are three different moments and should
not share a container.

**Finviz — `finviz.com/quote.ashx?t=NVDA`:**

1. Promo banner (`Get 50% Off Elite`) — again above the subject
2. Logo, `NVDA`, `NVIDIA Corp`
3. `Last Close` `151.90`, `Nov 18 • 11:22 AM ET`, `-3.56 (-2.29%)`
4. Tabs: `Overview Compare Short Interest Financials Options Filings Dilution`
5. Chips: `Technology` `Semiconductors` `USA` `Mega` `NASD`
6. **One headline of news, inline in the header** — "NVIDIA posts record Q3 as Summit
   Insights downgrades it to Hold from Buy"
7. A row of peer tickers, then a row of ETFs that hold the stock
8. The metric grid: roughly 100 label/value pairs
9. Analyst ratings table (`Date, Action, Analyst, Rating Change, Price Target Change,
   Implied Upside`), 20 rows + `Show Previous Ratings`
10. News feed, then a ~50-row insider trading table
11. Company description, near the bottom
12. Footer: `open in yahoo`, `open in reuters`, `open in EDGAR`, and
    `Stock quotes delayed by 1 minute`

Two things Finviz does that are worth taking. First, **one headline in the header** — a
single line answering "is anything happening", which costs almost nothing and means the
reader does not have to scroll to the news feed to find out. Second, **the row of ETFs
that hold the stock** — a structural answer to "what else am I exposed to through this",
which is the nearest thing in the set to Conviction's correlation question. One thing it
does that must not be copied: no chart is present in the served content at all. The
page is numbers, and the shape of the move has to be fetched from a separate
Elite-gated `Charts` destination.

**Public — `public.com/stocks/nvda`:**

1. Global nav, then a secondary nav of nine SEO destinations (`About NVDA`,
   `Options chain`, `Market cap`, `P/E ratio`, `Forecast`, `Earnings`, `News`,
   `Pre-market`, `After-hours`)
2. Breadcrumb, ticker, `NVDA • About`, heading `NVIDIA (NVDA)`
3. Price — rendered as **`$0.00`** — then range selectors `1D` … `All`, `Custom`
4. **The trade panel**: `Buy`/`Sell`, `Order type`, `Buy in`, `Order amount`,
   `Est. shares`, button `Sign up to buy`
5. `Buy NVIDIA (NVDA) Stock` + `Start investing in NVIDIA (NVDA)`
6. `About NVIDIA (NVDA)` paragraph with `read more`, then an 18-pair stat grid whose
   reading order alternates between registers: `Market cap`, `Today's volume`,
   `Revenue (TTM)`, `Avg. daily volume`, `EBITDA (TTM)`, `Open`, `Price / earnings
   ratio`, `Today's range`, `Debt / equity`, `52 week range`, `5 year debt / equity`,
   `Beta (LTM)`, `Interest coverage`, `Dividend & yield`, `Current ratio`,
   `Ex-dividend date`, `Next earnings`, `Dividend payable date`
7. `NVIDIA Stock Rating`, `NVIDIA Stock News`, `Frequently Asked Questions (FAQ)`
   (two answers render **`$undefined`**), `How to buy NVIDIA stock on Public`,
   `NVIDIA Stock Earnings`, then the trade panel again, then `Unlock Data`

Public is the most instructive page in the set precisely because it is the worst. The
trade panel sits **above** every fact about the company, because execution is the
business model. Conviction executes nothing, so that prime slot — directly under the
price, above the stats — is vacant and is the most valuable real estate on the page.
The honest occupant of it is the thing the reader actually came for: *why do I own
this, and does the latest filing still support it.*

**Koyfin** — from vendor documentation, not the app. The `Overview` snapshot is described
as covering "performance returns, valuation, capital structure, and analyst estimates"
with "a chart and news widget" alongside. Note what that is: **four named families**
rather than one undifferentiated grid, which is the fix for the Stock Analysis grid
problem above. Koyfin's own feature page lists its snapshot sections in this sequence:
`Company overview and description` → `ETF exposure` → `Analyst estimates overview` →
`Analyst price targets` → `Earnings history & surprises`. The description comes **first**
in that sequence, not after the numbers. Koyfin also decomposes into separately-addressed
snapshots with function codes — `Dividend Snapshot (DVD)`, `Financial Analysis (FA)`,
`Historical Graph (G)`, and (from a release note) `Description (DES)`, `Estimate
Overview (EST)`, `Price Target (PT)`, `Revisions (ERT)` — so each block is a destination
you can type your way to rather than a section you scroll to.

**Roic.ai** — its ticker page would not load, but its landing-page search suggestions
reveal the information architecture: every symbol offers exactly two destinations,
`Financials` and `Summary`. Two. That is the far end of the spectrum from Fintel's forty,
and it is a legitimate position: a research page can be one summary and one statement
set.

**Fiscal.ai** — not read. Stated here so the gap is visible rather than papered over.

#### Where they genuinely disagree

| Question | The split |
| --- | --- |
| Is the price label a claim about freshness? | Finviz labels the figure `Last Close` and stamps it `Nov 18 • 11:22 AM ET` during an open session — the label and the stamp contradict each other. Stock Analysis says `Real-Time Price` and `Market open`. Fintel puts session in a badge, `EXTENDED HOURS`. No convention exists. |
| Where does the business description go? | First (Public, Koyfin's sequence), after the chart (Stock Analysis), last (Finviz). |
| Is the stat grid grouped? | Ungrouped single grid (Stock Analysis, Public), grouped into named families (Koyfin's four; Fintel's `Market & Dividend` / `Valuation & Profitability` / `Shorts & Options` / `Risk & Price` / `Fintel Scores` / `Ownership`). |
| Does news belong in the header? | One headline inline (Finviz) versus a feed far below (Stock Analysis, Public). |
| Is the chart on the page at all? | On the page (Stock Analysis, Public, Composer) versus a separate gated destination (Finviz). |
| How many per-entity tabs? | Two (Roic.ai), five (Conviction today), seven (Finviz), nine (Stock Analysis), ~forty (Fintel). |

#### What this means for Conviction's Securities page

The current page is already close. Three ordering changes follow from the evidence:

1. **Group the four pinned figures by the question they answer, and pick figures a
   reader actually needs at night.** `Last` and `Held` answer different questions from
   `Market cap`. The current fourth tile is worse: it shows `Fiscal year end` when EDGAR
   has it and silently substitutes a sample `P/E forward` when it does not — two
   unrelated facts sharing one slot, one of them invented. See Q6.
2. **Promote "how this company earns" above the research tabs.** It currently renders
   after the chart and trading range inside the left pane, which matches Stock Analysis.
   Keep it there — but it should be the second thing a reader's eye lands on after the
   price, not the fourth, which means it needs weight (a real `h3`, full reading measure)
   rather than more position.
3. **Fill the vacant execution slot.** Directly under the price group, where Public puts
   `Sign up to buy`, Conviction should put the one thing no competitor can: the
   conviction this ticker expresses, the exposure it carries, and a one-line statement of
   what would change your mind about it. Before the Convictions surface ships, that slot
   holds its own empty state (see *States to design*) — not a gap, and not a promo.

### Q3 — a written thesis beside dense numbers

Four products solve this, in four different ways. All four were read directly.

**Composer: prose first, numbers second, action last.** `About` → `How it works` →
`Value prop` → chart (with an explicit stated range, `Apr 14, 2011→Nov 18, 2026`, and a
`Run` button) → `Performance` (alpha, beta, R², R against SPY) → `Performance Metrics`
(`Cumulative Return`, `Annualized Return`, `Trailing 1M Return`, `Trailing 3M Return`,
`Sharpe Ratio`, each with a SPY row beneath) → `Initial Investment` / `Final Value` /
`Regulatory Fees` / `Total Slippage` → `Invest in this strategy` → `OOS Start Date`,
`Trading Setting`, `Type`, `Category` → `Tickers in this symphony`.
*What to take:* splitting the prose into **two** headings — `About` (what I believe) and
`How it works` (how it is expressed) — maps exactly onto thesis versus positions, and is
better than one long block. Also take the benchmark row *inside* the metrics table rather
than as a separate comparison block.
*What to avoid:* the `Tickers in this symphony` table lists ticker and type and **no
current allocations**; the actual answer to "what is it holding today" appears only in
the FAQ further down, naming `IEF, UUP, SHV, SSO, VIXY, VIXM`. A thesis page that cannot
tell you what it currently holds has failed at its one job.

**Simply Wall St: one number pinned, thesis as a block, falsifiers exiled.** Header
carries `Published 18 Mar 26`, `Views 1.1k`, a position badge reading `Not Invested`, the
ticker, then `Fair Value US$319.28`, `Share price 18 Mar US$156.56`, `51.0% undervalued
intrinsic discount`, `1Y -6.44%`, `7D -7.26%`. Then the title, author, and two tabs:
`Narrative` and `Updates0`. The thesis follows as one long undifferentiated text block
with no structured assumptions. The figures that would test it — `27%` revenue growth,
`36.3%` profit margin, a past/future revenue and earnings chart, a `Valuation details`
link — appear far below, **inside the `Disclaimer` section**. There is no risk, bear-case
or counterargument section anywhere on the page.
*What to take:* the pinned header triple (my number, the market's number, the derived
gap), the date-stamped `Share price 18 Mar` so the figure carries the date it was
asserted, the `Not Invested` position badge, and the `Updates` sibling tab.
*What to avoid:* everything about where the assumptions went. Burying the falsifiers in
a disclaimer is the precise failure Conviction exists to fix.

**Notion: pinned / body / panel, three zones.** Layout `Structure` is either `Simple` or
`Tabbed`. A `Simple` layout has a **Heading** carrying up to 15 pinned properties in a
horizontal scroller, a **Main page** below it for "properties with more content" (the
`Property group` lives here by default), and a right-hand **Details panel** toggled with
`View details`, into which any module can be moved via `Add to panel` / `Move to panel` /
`Move to page`. Layouts apply to *every page in a database* and cannot be set per page.
*What to take:* the three-zone model wholesale, and the constraint. One author with one
discipline across all theses is a feature here, not a limitation — every conviction
should pin the same four figures so they are comparable at a glance.

**Obsidian: metadata above the body, with an escape hatch.** Properties live in a block
at the very top of the file, above the note body. `Settings → Editor → Properties in
document` offers `Visible` (default), `Hidden`, and `Source`; `Hidden` removes the block
from the note entirely while keeping it reachable through the Properties view in the
sidebar.
*What to take:* the escape hatch. A long thesis deserves a mode where the numbers step
out of the way entirely and the prose runs clean — a reading mode for the thesis itself.

**The synthesis, and the move nobody makes.** Combine Notion's three zones with
Composer's two prose headings:

- **Pinned header** — conviction name, exposure as a percentage of book, position count,
  one correlation figure, and the position badge (`held` / `stated, not held`). Same four
  figures on every conviction.
- **Body at a reading measure** — the thesis as prose, roughly 60–75 characters per line,
  under two headings: what I believe, and how it is expressed.
- **Right-hand column, aligned to the claims** — and this is the differentiator. No
  product studied puts the figure that would falsify a claim **on the same row as the
  claim**. Simply Wall St proves the negative: a thesis and its falsifiers on different
  screens means the thesis is never tested. Each claim in the body gets its disconfirming
  figure at its own vertical position, with the level it was at when the claim was
  written beside the level now.

Second-hand, flagged as such: Savvy Trader's maker description on Product Hunt says its
stock quote page shows who bought or sold a given stock **and their comments on those
trades** — per-trade written reasoning attached to a ticker page. I could not load the
page to verify the layout, but the idea (a ticker page that carries the owner's written
reason) is the same one Conviction needs on the Securities surface.

### Q6 — per-figure provenance without visual noise

Six mechanisms were observed, at six levels of granularity:

| Mechanism | Who does it | What it costs |
| --- | --- | --- |
| One quiet source line under the entity name (`NASDAQ: NVDA · Real-Time Price · USD` + timestamp + session) | Stock Analysis | Two lines of small type for five facts. Best ratio in the set. |
| Session as a badge (`EXTENDED HOURS`) | Fintel | One chip. Works, but only covers session. |
| Global footer disclosure (`Stock quotes delayed by 1 minute`) | Finviz | Free, and nobody reads it. |
| Source links per page (`open in yahoo`, `open in reuters`, `open in EDGAR`) | Finviz | A row of links; makes the claim checkable. |
| Provenance in the **title** and as a **named data field** (`[Backtest] Vol Hedge Momentum`; `OOS Start Date (Mar 6, 2023)`; `Regulatory Fees`; `Total Slippage`) | Composer | Zero extra chrome. The caveat *is* a row in the table. |
| Provenance by authorship and date (`Published 18 Mar 26`, `Share price 18 Mar US$156.56`) | Simply Wall St | One line. Pins the asserted figure to the day it was asserted. |
| Honest placeholder for a withheld figure (`Click to Unlock`) | Fintel | Visually noisy at scale — but it never shows a fake number. |
| **Placeholder shaped like data** (`$0.00` price; `$undefined` in two FAQ answers) | Public | The failure mode. A live page asserting a price of zero. |

**Recommendation — three layers, no new chrome.**

1. **Group-level caption.** Each figure group carries one muted sentence-case line naming
   its source and freshness, in the Stock Analysis shape. Conviction already does this
   well in `priceNote` (`"-2.1% · 3:47pm ET"` / `"sample"` / `"price source failed"` /
   `"no price source connected"` / `"no quote for this symbol"` — four distinguishable
   failure sentences is better than any product studied).
2. **Figure-level suffix only on exceptions.** A figure whose source differs from its
   group's gets its own note. Conviction already does this:
   `24.15B diluted avg shares, 10-Q 2026-07-31` and
   `no recent share count in EDGAR's XBRL facts`. Keep it; do not generalise it to every
   figure, or the notes become the page.
3. **A typographic sample marker, never a colour.** Meaning must not depend on colour —
   for screen readers, for browser agents, and for a colour-blind reader. Follow
   Composer: put the word in the text. `$152.16 sample` reads correctly aloud;
   a terracotta tint does not.

**Four provenance leaks on the finished surface, found in the code.** These matter more
than anything in the research because they are live:

- The `Held` tile prints `4.2%` and `$18,400 · +31.2%` with **no provenance word at
  all**. The book is invented. This is the only tile on the page that asserts a number
  about the reader's own money, and it is the one tile that does not name its source.
- The fourth tile shows `Fiscal year end` when EDGAR supplies it and silently falls back
  to a **sample** `P/E forward` when it does not. One slot, two unrelated facts, one of
  them fabricated, no marker distinguishing them.
- `Market cap` falls back to the sample `entry.marketCapB` when the live quote or share
  count is missing. The note then explains why the *computed* figure is unavailable
  (`no recent share count in EDGAR's XBRL facts`) without saying that the figure
  displayed above it is sample.
- By contrast the `Comps` tab gets this exactly right: *"Every multiple here is sample
  content, the subject's own row included, so its market cap in this table can disagree
  with the computed one above. The one above is the real figure."* That sentence is the
  model. Generalise it, and put it at the top of each sample tab rather than the bottom.

### Q2 — left rail versus top nav at five sections

A 206px rail carrying five words is 206px spent on five words. The question is not
"is five enough to justify a rail" — it is "does the rail do a second job".

Linear's rail is not five destinations; it is `Inbox`, `My Issues`, `Workspace`,
`Your teams`, and then `Favorites` — a pinned list of the pages you return to. Koyfin's
left menu is paired with a **right** sidebar holding watchlists, movers and news, opened
and closed by icon. In both cases the rail is a return mechanism, not just a switchboard.

Conviction has a strong candidate for that second job and is currently throwing it away:
**the last tickers read**. A reader researching a thesis moves between four or five names
over several nights. Nothing in the product remembers that. Put a `Recent` list under the
five sections and the rail earns its width, answers the nth-use problem, and gives the
"coming back" flow a first step.

**Verdict: keep the rail, on three conditions.**

1. It carries the five sections **and** a `Recent` list (last 5–8 tickers) **and** the
   conviction names once Convictions ships. If it never carries more than five labels,
   convert to a top bar and give the width back to the content.
2. The top bar then carries **no navigation at all** — only the section name, the search
   field, and page-level state. Conviction already has two nav levels (rail + five
   research tabs). Fintel has four and leaks an i18n key into its menu; that is what the
   third and fourth level cost.
3. It collapses to icons below roughly 1200px rather than disappearing, as Koyfin's
   sidebar does. At 1440 a 206px rail leaves ~1200px, which is comfortably enough for
   master/detail.

### Q5 — density conventions for a reading session

The observed range for snapshot figures above the news: **~100** (Finviz), **18**
(Stock Analysis), **18** (Public), **four named families** (Koyfin), **4** (Conviction
today). The question is where on that line a night-time reading session sits.

What over-packing actually costs, from the two densest pages:

- Finviz's ~100 pairs mean there is **no visual hierarchy left to spend**. Every figure
  is the same size, so `Market Cap` and `RSI (14)` carry identical weight. Answering the
  one-second question — "after a glance, what do I remember" — the honest answer on
  Finviz is "a grid", not a fact.
- Fintel is worse because its density is partly fictional: the extracted page showed a
  **blank** current price, a **blank** market cap, a **blank** price-target low, and a
  forecast table in which all but one row read `Click to Unlock`. A row that exists and
  carries no value costs the reader a saccade and returns nothing. It also interleaves
  long educational prose between the data blocks, so the reader is paging past
  explanations of what a rating is in order to reach the ratings.

Concrete recommendations for a minutes-long reading session:

- **Four to six pinned figures, grouped by question, never more.** Conviction's four is
  right. If a fifth is needed, it should displace rather than extend.
- **Everything else one deliberate step away** — a research tab, or a scroll past a rule,
  not a denser grid. Koyfin's four named families and its typed function codes
  (`DVD`, `FA`, `G`) are the pattern: addressable blocks, not a longer page.
- **Reading measure of roughly 60–75 characters** for any prose: the thesis, "how this
  company earns", the AI takeaways, the "why it matters" line on news. Conviction's
  existing `fine`/`sub` paragraphs run the full pane width in places; at 1200px that is
  well over 140 characters per line, which is the single most damaging density error for
  a reading product and the easiest to fix.
- **Table row height set for scanning, not for packing.** Rows carrying a ticker plus a
  one-line description of what the company does — which Conviction's comps table already
  does, with `book.businesses[c.ticker].does` under each ticker — need roughly double the
  height of a numbers-only row. That is the right trade: six rows a reader understands
  beats twenty they do not.
- **Six columns, not eight.** The prototype notes already recorded dropping holdings from
  eight columns to six. Hold that line on every table.
- **Where terminals over-pack for this use case:** the analyst ratings table (Finviz: 20
  rows + `Show Previous Ratings`), the insider trading table (Finviz: ~50 rows), the
  ownership and short-interest blocks (Fintel), and the full peer grid. All of them
  assume a reader hunting for a signal. Conviction's reader already has a thesis; they
  need the two or three figures that bear on it, not the distribution.

### Q7 — dark-first at night

What the reading-focused products actually do, as observed: Stock Analysis puts
`Site Theme` Light/Dark **in the footer**. Fintel puts "Toggle Dark/Light Mode" in a
utility row above the main menu. Koyfin markets "Layout and color customization, and a
theme selector" as a feature of the workspace. Readwise Reader's landing page does not
mention dark mode at all, but its FAQ documents a dedicated **e-ink viewing mode** — an
acknowledgement that a reading product needs a low-stimulus display mode distinct from
its default.

I could not verify contrast ratios or token values from any of these products, so I am
not going to claim a convention that I did not see. Two structural conclusions I can
support:

1. **The theme control is overweighted in Conviction today.** Every product studied
   treats theme as a once-set preference in a quiet location. A moon/sun switch in the
   top bar competes with the page name and the search field for the reader's first
   glance — and two loud things compete. Demote it into ⌘K and a settings row; keep the
   `localStorage` persistence exactly as it is.
2. **Near-greyscale with three data hues is right, and the discipline has to come from
   inside the product, because there is no convention to inherit.** Every research page
   studied spends colour on exactly one semantic: direction of change (Fintel adds a
   second for its scores). **Not one of them uses hue to say which thesis a thing belongs
   to**, because not one of them has theses. Conviction's three hues are being spent on
   a job no competitor has, which means the only thing protecting them is the rule.

   That leads to a real conflict the project has not resolved: the portfolio tiles and
   the holdings table already colour by **direction** (`direction(totals.day)` →
   up/down), and the conviction dots colour by **identity**. Those are two colour
   languages on one screen, and together they exceed three hues. Pick one job for hue —
   identity — and carry direction on the sign and the mono figure. A reader at night
   needs to know *which bet moved*; whether it moved up or down is already in the `−`
   and the parentheses.

### Q8 — what the Convictions surface should contain that nothing on the market has

Each item below comes from an absence I observed, not from invention.

1. **"What would change your mind" as a required, above-the-fold field.** The Simply Wall
   St Narrative page has no risk, bear-case or counterargument section anywhere — the
   thesis is entirely supportive, and the only caveats are in a boilerplate `Disclaimer`.
   A thesis you cannot lose is not a thesis. Make the field required to save.
2. **The falsifier's level when written, beside its level now.** Composer carries
   `OOS Start Date (Mar 6, 2023)` so a reader can see which part of the curve was
   hypothetical. Simply Wall St pins `Share price 18 Mar US$156.56` — the price on the
   day the claim was made. Conviction's version: every disconfirming condition stores the
   figure it was at when stated, and the page prints both. Drift becomes visible without
   anyone doing arithmetic.
3. **A revision log as a sibling tab.** Simply Wall St's `Narrative` / `Updates0` pair is
   the only instance of this in the set. "When did I last actually believe this" should
   be a one-click answer.
4. **An explicit `Unassigned` sleeve.** M1 is the only product studied that forces every
   holding into a named container: a Pie is "made of the stocks and ETFs you choose", and
   anything transferred in that is **not** added to a Pie appears as `Received
   Securities`, parked outside the structure and visible. Conviction needs that exactly —
   positions with no thesis attached, shown and uncomfortable, not silently omitted.
5. **Two status badges, both directions.** Simply Wall St pins `Not Invested` beside a
   thesis. Conviction needs that *and* its inverse: a thesis with no position expressing
   it ("stated, not held"), and a position with no thesis ("held, unexplained"). Those
   two mismatches are the whole premise of the product.
6. **Correlation inside the sleeve, as a sentence.** The closest analogue in the set is
   Koyfin's `ETF exposure` snapshot — which ETFs hold a stock and the stock's
   concentration in each — and Finviz's header row of ETFs that hold the ticker. Both
   describe external containers. Nothing studied tells you whether *your own* named group
   is secretly one bet. Present it as one number plus a plain sentence — "these four
   positions moved together 0.82 of the time over the last year; that is closer to one
   bet than four" — not as a matrix. A matrix is a terminal pattern that earns its keep
   at twenty names; at four it is a hard way to read one number.
7. **Current positions adjacent to the thesis, always.** Composer's failure is the
   lesson: its `Tickers in this symphony` table carries no allocations, and the real
   holdings are named only in an FAQ answer. Exposure and weights belong in the pinned
   header, not below the prose.
8. **Two prose headings, not one.** Composer's `About` / `How it works` split separates
   belief from expression. Simply Wall St's single text block does not, and is the harder
   read.

### Q1 — the landing page

Settled: Securities is the hero surface. The only structural consequence worth noting is
that `/` currently renders Portfolio and `/securities` renders the hero, which inverts
the convention that the root is the front door. Move Securities to `/` with
`/securities/[ticker]` beneath it, and give Portfolio its own path — that way the rail's
number keys, the command palette and the URL all agree about which surface is primary,
and a bookmarked root lands on the finished page rather than a gated one.

---

## The three flows

**First visit.** I open Conviction → I land on Securities with the search field already
focused and one example ticker loaded so the page is never blank → I type a ticker and
pick it from the list → I read the price, the chart at its default range, and how the
company earns → I press the takeaways button on the latest 10-Q and get three bullets →
each figure on the page names where it came from.

*Steps cut, and why:* **sign-up** (Stock Analysis, Public, Fintel, Composer, Simply Wall
St and TIKR all gate or interstitially push registration before value; Conviction has
one user and nothing to gate). **Account linking** (M1's and Public's funding flows sit
before the first useful screen; Conviction's Securities surface needs no account at
all). **A tour or welcome flow** (nothing studied uses one on a research page, and an
empty screen with a tour over it is the anti-pattern). **A watchlist add before reading**
(Stock Analysis puts `Watchlist` and `Alerts` in the chart's own button row, which asks
for a commitment before the reader has learned anything). **Promo banners above the
subject of the page** — Stock Analysis, Finviz and Composer all push the ticker down the
screen with an offer; that slot is the one-second answer and must hold the company.

**Main task.** I press `/` and type a ticker → the page opens on identity, price and
chart → I switch the range to 1Y to see the shape → I read how it earns → I open the
latest filing and pull takeaways → I check the stated exposure and what I said would
change my mind → I close it.

*Steps cut:* **choosing a layout or building a dashboard** (Koyfin's `My Dashboards` and
TIKR's dashboard are a configuration task standing between the reader and the reading —
right for a workspace serving many workflows, wrong for one reader with one question).
**An "unlock" or upgrade interruption** (Public's `Unlock Data`, Fintel's `Click to
Unlock`, Finviz's Elite-gated `Charts`). **Re-entering the ticker** when moving between
research tabs — Conviction's tabs are already query params on one route, which is right,
and the search field should keep its selection rather than clearing.

**Coming back.** I open Conviction → the rail shows the last tickers I read and my
conviction names → I pick the one I was in the middle of → the page opens where I left
it, on the range and tab I last used → a line tells me what is new since I last looked:
one filing, one price move large enough to matter.

*Steps cut:* **a notification queue to triage** (the product has one user and no
collaborators; Linear's `Inbox` exists because other people act on your work, and nobody
acts on this). **A daily digest or market-open dashboard.** **A benchmark comparison as
the first thing** — the whole premise is that a benchmark is not the reference point.

---

## Hierarchy

The one-second question for the Securities page: *after a single glance, the reader should
be able to say which company this is and what it is doing.*

- **First:** ticker and company name, the last price, and the direction of the move. One
  group, the largest type on the page, top-left.
- **Second:** the shape of the move — the chart at the chosen range — and, beside or
  directly under it, how this company earns. These two together are the answer to "is my
  reason still true".
- **Third:** the latest filings and their takeaways, the 52-week range, market cap.

**The single primary action is the takeaways pull** — a real `<button>` on the latest
filing, in the filings block, the only loud control on the page. It is the only thing on
the Securities surface that produces something that did not exist before the reader
asked for it.

**Deliberately quiet:** the five research tabs (a text row with a current-page marker,
not buttons); the theme toggle (out of the top bar entirely); CIK, exchange venues and
the share-count footnote (the smallest type, under the figure they qualify); `Open on
EDGAR` as a secondary button; the rail's `Recent` list (muted until hovered).

Three things currently compete that should not: the moon/sun toggle, the search field,
and the ticker heading all sit in the top band. Two loud things compete; three means
nothing is loud. Search and identity stay; the toggle goes.

---

## Navigation and patterns

**At 1440 wide.** Left rail at 206px holding the five sections with their number keys,
then a rule, then `Recent`. A top bar carrying only the section name and the search
field — no navigation. Content area as master/detail: at 1200px of content, roughly
58/42, the left pane carrying identity, price group, chart, trading range and how the
company earns; the right pane carrying the research tabs and their content. Rail collapses
to icons below ~1200px.

**At 390 wide.** The rail becomes a **bottom navigation bar** of exactly five items —
five is the maximum a bottom bar reads cleanly, and this product has exactly five, which
is the rare case where the pattern fits without compromise. The top bar reduces to the
section name plus a search icon that opens the palette as a full-screen sheet. Master and
detail stop being panes and become a list → detail push with a back affordance; the
research tabs become a horizontally scrolling **segmented control**. Every provenance
note stacks directly beneath the figure it qualifies rather than sitting beside it.
Tables with six columns drop to a two-line stacked row: ticker and name on the first
line, the two figures that matter on the second — not a horizontal scroll, which is the
thing that makes a dense table unusable on a phone.

**Named pattern per interaction:**

| Interaction | Pattern |
| --- | --- |
| Section switching | Left rail (desktop) / bottom navigation bar (390), with number-key shortcuts |
| Jump to anything | Command palette (⌘K) for actions; `/` for find-a-ticker. Linear and Koyfin independently split these two keys; Conviction currently overloads ⌘K |
| Research sub-sections | Tabs with a current-page marker, state in the URL |
| Range selection | Segmented control, seven short labels |
| Ticker search | Typeahead list, each row ticker + name + one line on what the company does |
| List → detail | Master/detail panes at 1440, push navigation at 390 |
| Filing takeaways | Primary button → disclosure/accordion holding the result |
| Thesis structure | Pinned header + body at reading measure + right details panel (Notion's three zones) |
| Conviction identity | Dot plus name, never colour alone |
| Unfinished section | Gated card naming the blocking dependency, content `inert` and `aria-hidden` (already built) |
| Sample data | Word in the text, at the top of the block, never a tint |
| Destructive edit to a thesis | Undo via the revision log, not a confirm modal — a thesis edit is recoverable by design, and a confirm dialog on every save discourages the honest editing the product is for |
| Loading | Skeleton that holds the final height, so nothing reflows |
| New since last visit | Inline badge on the affected row; no toast, no notification centre |

**Navigation check.** Core needs first: Securities is first in the rail and first by
number key, which is now correct. Hierarchy: clear once the top bar stops carrying a
theme control. Plain language: `Securities`, `Convictions`, `News`, `Portfolio`,
`Emerging tech` all pass — compare Stock Analysis's adjacent `Statistics` and `Metrics`
tabs, where no reader can predict which holds what. The five research tabs are weaker:
`Valuation`, `Comps`, `Targets`, `Filings`, `Debates` — `Debates` is the one a stranger
could not predict, and three of the five are sample-only. Actions obvious: the takeaways
button is the only real button on the page, which is right.

**Accessibility as structure.** One `h1` per page (the ticker), `h2` for the pane titles,
`h3` for each filing and each debate — the current `SecuritySections` uses `h3` for
filing labels inside a pane whose header is `h2`, which is correct and should be held.
The research tab row is a `nav` with `aria-current="page"`, which is right. Tap targets
at 390: the seven range labels and the five research tabs are the two places that will
fall below 44px; both need padding rather than smaller labels. Nothing may depend on hue
alone — conviction dots already pair with a name, and direction must pair with a sign.
The gated sections' `inert` + `aria-hidden` treatment is correct and should be the
template for every blurred layer.

---

## States to design

For the Securities page, which the other four inherit:

- **Empty (no ticker chosen).** Search field focused, a short line saying what the page
  does, a `Recent` list, and one example ticker already loaded so the surface is never
  blank. Stock Analysis's home does exactly this — headline "Search for a stock to start
  your analysis", with trending tickers (`NVDA`, `MU`, `SPCX`, `AMD`) as one-click
  starting points directly under the search. Conviction's version of "trending" is
  "the names I hold".
- **Loading.** Skeleton blocks that reserve the final height for the price group, the
  chart and the filings list. No spinner on the page; no reflow when data lands.
- **Error, per source and not per page.** The page must keep rendering what it has.
  Conviction's existing four-way split is better than anything studied and should be the
  model everywhere: `price source failed` / `no quote for this symbol` / `no price source
  connected` / `sample`. EDGAR being unreachable must not blank the chart, and the
  current copy — "Identity and filings below are live from EDGAR" — is the right register.
- **No-data, which is not an error.** A fund has no shares outstanding; a delisted name
  has no bars. "A fund reports holdings, not shares outstanding" is a correct sentence
  and a model for the rest.
- **Success.** Takeaways returned: the bullets, plus the accession number and the model
  named, so the reader knows what was read and by what.
- **Disabled.** The takeaways button past the daily ceiling must say why and when it
  resets. A disabled control with no explanation is the thing that makes a reader think
  the product is broken.
- **Gated.** The four unfinished sections: already a card naming the blocking dependency,
  which is the right pattern and better than a "coming soon" with no reason.
- **Sample.** Per-tab, at the top of the block, in words. The `Comps` tab's existing
  sentence is the template.
- **First visit versus returning, on the main screen.** First visit: search focused, one
  example loaded, a single line explaining what the page is for. Returning: `Recent` in
  the rail, the last ticker and tab restored, and one line reading "since you last
  looked" naming any new filing or material move. The difference between those two
  screens is the difference between a product used once and a product used nightly, and
  no research page studied attempts the second one at all.

---

## Onboarding and return

**Value on the first screen, taught by doing.** The newcomer here is the author, so
there is nothing to explain and everything to demonstrate. The first screen should arrive
with a ticker already loaded — live price, live chart, live filings — so the first
interaction is reading, not configuring. The teaching happens through one embedded
prompt: the takeaways button on the latest filing, which produces something in one press
and shows what the product is for. No tour, no tooltips, no checklist. Of the products
studied, the only onboarding pattern that survives this test is Stock Analysis's home
page: a search field with trending tickers under it, where the first click returns a
complete page. Every other onboarding observed (Public's four-step `How to buy`,
Composer's `Get started`, M1's funding flow, TIKR's and Simply Wall St's sign-up gates)
puts registration or configuration between the reader and the first useful thing.

**The reason to come back** is a cue plus a one-step action. Three cues, in order of how
much they earn:

1. **A new filing on a name you hold or have read.** The strongest cue, free from EDGAR,
   and the one the product's whole premise points at. Surfaced as a badge on the rail's
   `Recent` entry and a line on the Securities page — not as a notification.
2. **A disconfirming condition crossing its stated level.** Once Convictions ships, this
   is the thing nothing else can offer: you wrote down what would change your mind, and
   it happened. This is the reason the product exists and should be the loudest return
   cue in it.
3. **Visible progress on the convictions themselves** — how many positions still have no
   thesis attached, how many theses have no falsifier written. A count that can go down
   is a reason to open something.

Explicitly not a return cue: price movement. A product for considered reading that pulls
people back with a red number has become the thing it was built not to be.

---

## Leave out

Features and content the products studied include that this one should not:

- **A trade panel, or any execution affordance.** Public puts `Buy`/`Sell`, `Order type`,
  `Order amount` and `Est. shares` above every fact about the company. Nothing is
  executed here; that slot goes to the conviction.
- **Watchlists and price alerts.** Stock Analysis puts `Watchlist` and `Alerts` in the
  chart's own button row. With one user and a `Recent` list, a watchlist is a second
  list to maintain.
- **Analyst price targets and consensus.** Fintel's forecast table is mostly
  `Click to Unlock`; Public shows a rating distribution; Stock Analysis prints
  `Price Target 253.67 (+66.71%)` in its stat grid. The project's own notes already
  record that sell-side targets are licensed. The `Targets` research tab is sample and
  should come out rather than ship invented.
- **Upgrade/downgrade history.** Finviz's 20-row table plus `Show Previous Ratings`. It
  is other people's opinions, dated, and the premise of this product is your own.
- **Insider trading and ownership tables.** Finviz's ~50 rows; Fintel's `Ownership` and
  `Shorts & Options` blocks. Not thesis-bearing.
- **Short interest, options chains, dilution.** Trading surfaces for a product with no
  trading.
- **A screener.** Koyfin advertises 5,900+ filters; TIKR thousands. A reader with eleven
  positions and five theses does not have a search problem.
- **Social features of every kind.** Simply Wall St's `Share`, `2 votes`,
  `Follow Fair Value 17`, comments, `Read more narratives` cards and author tiers;
  Composer's publish-and-remix; Savvy Trader's whole premise. One user, no audience.
- **FAQ and SEO prose blocks.** Public's `Frequently Asked Questions`,
  `How to buy NVIDIA stock on Public` and `NVIDIA Stock Earnings` all restate figures
  already on the page in sentences — duplication that gives every number two places to
  go stale, and it already has: two of those answers render `$undefined`.
- **Dashboards and layout customisation.** Koyfin's `My Dashboards`, Notion's per-database
  layouts. One reader with one discipline should get one layout, decided here.
- **Promo banners, app-install prompts, and newsletter signups.** Stock Analysis, Finviz,
  Fintel, Public and Composer all carry at least one; most sit above the subject of the
  page.
- **A notification centre or inbox.** Linear has one because other people act on your
  work. Nobody acts on this.
- **A correlation matrix at four names.** One sentence and one number instead.

---

## Things to avoid

Specific patterns observed that hurt clarity, each tied to where it was seen:

1. **A placeholder shaped like a number.** Public's live page shows a price of `$0.00` and
   two FAQ answers reading `$undefined`. This is the exact failure this product's data
   rules exist to prevent, observed in production on a major brokerage. An em dash and a
   sentence is always better than a zero.
2. **A label that contradicts its own timestamp.** Finviz labels the figure `Last Close`
   and stamps it `Nov 18 • 11:22 AM ET` during an open session. If the label and the
   stamp disagree, the reader trusts neither.
3. **Rows that exist and carry nothing.** Fintel's `Click to Unlock` forecast table and
   its blank price, market cap and target-low fields. A shorter table with values beats a
   long one with gaps.
4. **The business description at the bottom.** Finviz, below ~100 metrics, a ratings
   table, a news feed and an insider table. For a reader testing a thesis, how the
   company earns *is* the thesis.
5. **Testable assumptions filed under "Disclaimer".** Simply Wall St puts the revenue
   growth and margin figures that would falsify the thesis inside the disclaimer block,
   far below the thesis. A thesis separated from its falsifiers never gets tested.
6. **Current holdings answered in an FAQ.** Composer's `Tickers in this symphony` table
   carries no allocations; the actual positions appear only in a question further down.
7. **Prose that restates the numbers above it.** Public's FAQ and earnings paragraphs.
   Two sources of truth on one page is one too many.
8. **Four levels of navigation.** Fintel: global header, main menu, ~40-item per-ticker
   sub-menu, plus a repeated mobile copy — and a raw localisation key,
   `nav.options.options-flow-latest-day-stocks`, visible in the menu. Depth of navigation
   is how that kind of defect hides.
9. **Adjacent tabs whose names do not distinguish them.** Stock Analysis's `Statistics`
   and `Metrics`. Name a tab for the question it answers.
10. **One grid holding three different kinds of question.** Stock Analysis's 18-item stat
    grid runs scale → profitability → multiples → dividends → intraday trading mechanics
    → risk → consensus → calendar, all at the same weight. Koyfin's four named families
    is the fix.
11. **Everything at the same weight.** Finviz's ~100 identically-sized pairs. One element
    stands out only because the rest are quieter.
12. **A promo above the subject of the page.** Stock Analysis, Finviz and Composer all
    push the thing the reader came for down the screen.
13. **One slot holding two unrelated facts with a silent fallback between them.** The
    fourth tile on Conviction's own Securities page — `Fiscal year end` or a sample
    `P/E forward`, depending on what EDGAR returned, with nothing saying which you are
    looking at.

---

## Recommended page structure

### 1. Securities — the hero surface, in detail

This is the surface the other four inherit. It should be laid out as described below.

**Route.** `/` for the empty/landing state, `/[ticker]` for a security, `?section=` for
the research tab. The hero surface owns the root.

**Top band (full width, above both panes).**
- Left: section name, quiet, small.
- Centre-left: the search field, always present, always keeping its current selection.
  Typeahead rows: ticker, company name, and one line on what the company does — the same
  one-line business description already used in the comps table, which is the single
  cheapest comprehension win available.
- Right: nothing. No theme toggle, no navigation.

**Left pane (~58% of content width at 1440).**

1. **Identity group.** `h1` = ticker, largest type on the page. Beside or beneath it, in
   muted small type: company name · fund/ETF marker if applicable · industry · venues.
   One line, truncating rather than wrapping twice.
2. **Price and provenance.** Last price in the mono face at the second-largest size on
   the page. Directly under it, one muted line: percentage change · session or timestamp
   · the word `sample` if it is sample. Extended-hours price, where present, as a second
   muted line — never promoted to the main figure.
3. **The conviction slot.** This is the slot Public gives to its trade panel, and it is
   the most valuable space on the page. It holds: the conviction this ticker expresses
   (dot + name), the exposure it carries as a percentage of book, the weight of this
   position, and one line of what would change your mind. Before Convictions ships it
   holds its own empty state — "no conviction attached" plus a single secondary action,
   `Attach a thesis` — which is honest, useful, and teaches what the product is.
4. **Chart.** Segmented control of seven ranges above it, default 6M. The chart holds its
   height during loading. One caption line beneath: source and whether it is live or
   sample. On a failure, the caption's place is taken by a sentence distinguishing *the
   source failed* from *there are no bars for this symbol* from *no source is connected* —
   Conviction already writes these three sentences and they are better than anything
   observed elsewhere.
5. **Trading range.** 52-week low/high with the current price's position in it, plus
   volume. Three or four figures, not a block.
6. **Key figures, grouped by question, four to six total.** Two named groups rather than
   one grid — Koyfin's lesson. *How big is this business:* market cap (with its share
   count and the filing it came from as a footnote), and one scale figure. *What is my
   stake:* weight of book and position value, each carrying `sample` until the brokerage
   connection exists. Do not reinstate the mixed fourth tile.
7. **How this company earns.** A real `h3` and prose at 60–75 characters per line. This
   is the second thing the reader should take in after the price, and it currently reads
   as a footnote. Give it a heading, a rule above it, and reading measure.

**Right pane (~42%).**

8. **Research tabs.** A `nav` of text links with `aria-current="page"`, state in the URL,
   never buttons. `Filings` is the default because it is the only one that is live. Any
   tab carrying sample content announces that in a sentence at the **top** of its block,
   not the bottom.
9. **Filings list,** newest first. Each entry: form type and date in muted small type,
   the filing title as `h3`, then two controls — the **primary button** (`Biggest
   takeaways`, which is the one loud control on the page and the only thing that makes
   something new) and a **secondary button** (`Open on EDGAR`). Takeaways render into an
   accordion beneath, with the accession number and model named in the smallest type.
10. **One news headline, inline, at the top of the right pane** — Finviz's one genuinely
    good idea. A single line answering "is anything happening", with the conviction it
    bears on named, linking through to News. Not a feed.

**At 390.** Bottom navigation bar of five. Panes stack: identity → price → conviction slot
→ chart → trading range → key figures → how it earns → research tabs as a horizontally
scrolling segmented control → filings. Provenance lines sit under their figures.
Range control and research tabs both need 44px targets.

### 2. Portfolio — how it inherits the Securities pattern

Same three-zone shape, same provenance discipline, one level up. The identity group
becomes **book value** with its own provenance line (currently "Chase, 15 minutes
delayed" for data that is invented — this is the most dangerous sentence in the product
and must read `sample` until a connection exists). The price group becomes day P&L and
all-time, each carrying its own source. The **conviction slot becomes the page's second
block**: exposure per thesis as a single horizontal bar with dot-plus-name labels, which
is what makes this a Conviction portfolio rather than a brokerage screen. Then the
performance chart with the same seven-range segmented control. Then holdings at six
columns, each row carrying its conviction dot so the table and the exposure bar are
visibly the same fact. "What moved today and why" takes the right pane, as the filings
list does on Securities: one entry per theme, each naming the conviction it bears on.
Cash gets a row, not a tile. At 390, the exposure bar stays (it is the point) and the
holdings table becomes two-line stacked rows.

### 3. Convictions — the differentiated surface, inheriting the three zones

List → detail, master/detail at 1440, push at 390. The list is dot-plus-name, exposure
percentage, position count, and a badge where a thesis has no position or a position has
no thesis. `+ New` sits on the list, quiet, as the prototype already decided. An
`Unassigned` entry sits at the bottom of the list permanently, carrying the holdings with
no thesis — M1's `Received Securities`, made deliberate.

Detail, in Notion's three zones:
- **Pinned header:** name, exposure as a percentage of book, position count, one
  correlation figure, position badge. The same four figures on every conviction, so they
  compare at a glance.
- **Body at reading measure:** two headings, Composer's split — what I believe, and how
  it is expressed. Prose at 60–75 characters.
- **Right column aligned to the claims:** each claim's disconfirming figure at the claim's
  own vertical position, with the level when written beside the level now. This is the
  thing no studied product does and the reason this surface exists.
- Below: positions expressing the thesis, as a table with weights; correlation as one
  sentence and one number; and an `Updates` tab beside `Thesis` carrying the dated
  revision log. Editing a thesis is undoable through that log, not guarded by a modal.

### 4. News — inheriting the filings list

The filings list from the Securities right pane, promoted to a full surface and grouped
by conviction rather than by ticker. Each article: source and time in muted small type,
headline as `h3`, then **one line stating which conviction it bears on and why it
matters** — the "why" line is the whole surface and should be the same weight as the
headline, not a footnote. Filter as pills across the top, one per conviction plus "all",
state in the URL. No feed-infinite-scroll; a `Load more` button, as Stock Analysis uses.
Empty state when nothing bears on anything: say so plainly, which is a useful fact rather
than a failure.

### 5. Emerging tech — inheriting the news pattern, with a different axis

Same article/entry shape as News, ordered by **the thesis it would change** rather than
by date, because the premise is that these matter before they show up in a price. Each
milestone: what it is, which conviction it bears on, and what it would mean if it
happened — the same three-part shape as the `Debates` entries already built
(`Where it stands` / `Why it moves price` / `What to watch`), which is a good structure
and should be the template. A date, where there is one, is a secondary fact and should
be the smallest type on the row.

---

## Open decisions worth making deliberately

1. **Does hue mean conviction identity or direction of change?** It cannot mean both
   inside three hues, and the portfolio tiles and holdings table currently colour by
   direction while the conviction dots colour by identity.
2. **⌘K or `/`?** Linear and Koyfin independently split them: `/` finds a thing, ⌘K does
   a thing. Conviction overloads ⌘K for both.
3. **Does the rail carry `Recent`?** If it never holds more than five labels, 206px is
   too much and the right answer is a top bar.
4. **Five research tabs, or two?** Roic.ai offers `Summary` and `Financials`. Three of
   Conviction's five are sample-only, and `Debates` is the one name a stranger could not
   predict.
5. **Where is the sample marker — per figure, per group, or per tab?** Per tab is cheapest
   and the `Comps` sentence is the model; per figure is most honest and risks becoming
   the page.
6. **Does the `Held` tile ship at all while the book is invented?** It is the only figure
   on the page that asserts something about the reader's own money, and today it carries
   no provenance word.
7. **Does the conviction slot appear on the Securities page before Convictions ships?**
   An empty state that teaches, or nothing at all.
8. **Theme toggle: top bar, or ⌘K and settings?** Every product studied treats it as a
   once-set preference in a quiet place.
9. **Correlation as a sentence or a matrix?** `CorrelationMatrix.tsx` exists; at four
   names a sentence reads faster.
10. **Does `/` become Securities?** The hero surface owning the root costs one routing
    change and buys agreement between the rail, the palette, the URL and a bookmark.
11. **Bottom navigation bar or sheet at 390?** Five sections is exactly the bottom bar's
    limit, which makes it fit — but this is a desk product at night, and the phone case
    may not be worth designing at all.
