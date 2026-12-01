# What changed since v1

**In one line:** v1 proposed *Debate* — one agent, one ticker, the arguments still moving the
price. v2 is *Conviction*: research on **any** of EDGAR's 10,400 registrants, the debate finder
one tab inside it, and **Securities** — research on any ticker — as the home page, not Portfolio.

## The core functional change

| | v1 | v2 |
| --- | --- | --- |
| Coverage | One ticker, hand-prepared | Search across 39,034 symbols; identity, filings and financials for any registrant |
| Research depth | A bull/bear debate | Five tabs: Valuation, Comps, Targets, Filings, Debates — **all five now read from a source** |
| Numbers from | Intended: a paid vendor | EDGAR XBRL, free, with the `us-gaap` tag printed beside every figure |
| Your positions | A database row | `localStorage`, never leaving the browser |

**The five research tabs are the substance of v2.** Each had to stop being sample data:

- **Valuation** — a fiscal year of statements from EDGAR's XBRL company facts. The work was tag
  *choice*: Apple's `Revenues` stops in 2018, so first-tag-wins printed FY2018 as current. The
  newest annual period is found across the whole tag chain, and every figure read at that date.
- **Comps** — peers from EDGAR's SIC grouping, intersected with the live ticker index, since the
  listing is alphabetical and permanent and names dead companies first. Same code, not the same
  business: UBS files under IFRS and renders em dashes, Mizuho files in yen, P/E blocked.
- **Targets** — **not** analyst consensus, which is licensed data, but a multiple ladder on filed
  diluted EPS, what today's price implies read backwards, and the real 52-week range. No firm,
  rating or target appears anywhere; a loss-making filer gets a sentence, not a multiple.
- **Debates** — the open questions, written by a model from Item 1A and Item 7 of the company's
  own 10-K, behind a button, each citing the passage it came from.
- **Filings** — latest 10-K, 10-Q and earnings release, the earnings 8-K found by Item 2.02.

**Four AI features** sit behind buttons, POST-only, and cache on the filing's accession number
so a pull costs once. The ceiling is **about $6 a day per serving instance, best-effort, not a
cap**; a project spend limit in OpenAI's dashboard is now set, and that is the hard one.

## Why there is no database

- **It was a decision, not a casualty of the schedule.** These records are *what I own and how
  much of it*, for one reader, and should not sit in a hobby-tier Postgres behind a public URL
  deployed from a public repo. The URL can go to anyone: there is no book to see.
- **A database buys what this app does not need** — concurrent writers, multiple users, queries
  across accounts — and charges a round trip. Local reads are synchronous and work offline.
- **It removes the bugs most likely to be shipped.** No accounts means no auth, no sessions, no
  row-level-security policy to get subtly wrong, no route that forgets who owns the row. The
  threat model collapses to one question — can a stranger make this app spend money? — which is
  why [the security pass](security-pass.md) is one page and could be thorough where it mattered.
- **The cost, stated plainly.** One browser: no second device, and no history — a conviction
  overwrites its own past, so the app cannot show how a view drifted over time, arguably the most
  valuable thing it could show. And it is erasable: clearing site data takes everything, and
  **Safari deletes `localStorage` for any site unvisited for seven days**.

## Notion sync

Export/import — all six storage slots as one JSON file, every field validated on import — is the
mitigation that exists today. A Notion sync is the second, aimed at exactly those costs.

- **Five databases, one per record type** — convictions, seedlings, holdings, saved stories,
  emerging-tech categories — already exist in the owner's *own* workspace, field names and types
  mirroring `site/lib/local/`, seedling promotion a two-way Notion relation, not a copied id.
- **The token lives in the owner's browser**, not Vercel's environment: that is the privacy
  property. In server env, every visitor to the public URL could read and write that Notion.
- **The server hop stores and logs nothing.** Notion refuses browser calls, so a proxy is needed,
  but records map to properties in the browser: the server never learns what a conviction is.
- **What it buys:** durability against the seven-day eviction, cross-device *reading* in Notion,
  and, because Notion keeps page history, the start of the history browser storage cannot keep.

It is optional: with no token entered, the app behaves exactly as it does now. The design is
settled in `site/lib/notion/contract.ts` and the implementation sits behind that contract — if
Portfolio offers a Notion panel it landed, and if it does not, the wiring is still in flight.
Either way nobody has run it against a real Notion token: the first Push is the first real test.

## Still sample, not built, and the state of each surface

- **Prices and the chart's ten-year history** without Alpaca keys — generated in
  `site/lib/prices.ts`, anchored on today's close, labelled as sample wherever they appear.
- **The book** — positions and day P&L in `site/lib/data.ts`, unless a CSV has been imported.
  Those two files are what a real data layer replaces; nothing above them changes when it does.
- **How each company earns** is hand-written for nineteen names (every other ticker offers to
  read it out of Item 1 instead), **named price targets** are licensed at ~$75/month, and **a
  brokerage connection** is out — Chase has no public API, hence CSV import.
- **Supabase, Clerk and Equibles** were in the v1 proposal and none shipped; Alpha Vantage is
  still a placeholder. v1's second direction, plain-English exposure screening, is not built.
- **No tests and no lint.** `npm run typecheck` plus `npm run build` is the whole automated gate.

| Surface | State |
| --- | --- |
| **Securities** (home) | The finished one. Identity, filings, trading range, valuation, comps and targets live for any registrant; debates on a button press. Chart live with Alpaca keys, generated without. |
| **Portfolio** | Real on an imported CSV, sample book otherwise and marked as sample. Export/import lives here. |
| **Convictions** | Kept in this browser, scored against imported holdings, model-written pressure test, correlation from the same closes the charts draw. |
| **News** | Live EDGAR + Alpaca feed, filterable by holding or conviction; a save stores the whole story, because a rolling window would quietly empty a list of ids. |
| **Emerging tech** | Live cited web search, per category, filtered against the URLs the tool actually opened, so the page cannot print a hallucinated link. |
