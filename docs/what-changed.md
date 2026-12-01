# What changed since v1

**In one line:** v1 proposed *Debate* — one agent, one ticker, find the arguments still moving
the price. v2 is *Conviction*: research on **any** of EDGAR's 10,400 registrants became the
product, and the debate finder is one tab inside it.

## The core functional change

v1 was a single-purpose tool. v2 is five surfaces, and **Securities** — the research page for
any ticker — is the home page.

| | v1 | v2 |
| --- | --- | --- |
| Coverage | One ticker at a time, hand-prepared | Search across 39,034 symbols; identity, filings and financials for any registrant |
| Research depth | A bull/bear debate | Five tabs: Valuation, Comps, Targets, Filings, Debates — **all five now read from a source** |
| Where numbers come from | Intended: a paid data vendor | EDGAR XBRL, free, with the `us-gaap` tag printed beside every figure |
| Your own positions | A database row | `localStorage`, never leaving the browser |
| Surfaces | One | Portfolio, Convictions, News, Emerging tech, Securities |

**The five research tabs are the substance of v2.** Each had to stop being sample data:

- **Valuation** — one fiscal year of statements for any registrant from EDGAR's XBRL company
  facts. The work was tag *choice*, not fetching: first-tag-wins puts Apple's FY2018 revenue on
  screen as current, because Apple's `Revenues` stops in 2018 while NVIDIA's contract-revenue tag
  stops in 2022. So the newest annual period is found across the whole tag chain first, and every
  figure is read at that one date.
- **Comps** — peers from EDGAR's own SIC grouping, intersected with the current ticker index
  (the raw listing is alphabetical and permanent, so the first three names under semiconductors
  are three dead companies). The page states what the set is and is not: same filing code, not
  necessarily the same business. The banks prove the point — UBS reports under IFRS and renders
  a row of em dashes, Mizuho files in yen and has its P/E blocked.
- **Targets** — **not** analyst price targets. Consensus estimates are licensed data, so rather
  than invent firms and ratings, this is a multiple ladder on the filed diluted EPS, the reverse
  reading of what today's price requires, and the real 52-week range. A loss-making filer gets a
  sentence, not a substituted revenue multiple.
- **Debates** — the open questions, written by a model from Item 1A and Item 7 of the company's
  own 10-K, behind a button, each citing the passage it came from.
- **Filings** — latest 10-K, 10-Q and earnings release with direct document URLs; the earnings
  8-K found by Item 2.02.

Other functional additions:

- **Four AI features**, all behind a button, all POST-only (GET returns 405), all cached before
  they return — filing results key on the accession number, so a pull costs once. Under a daily
  ceiling that is **about $6 per serving instance, best-effort, not a cap**; a project spend
  limit in OpenAI's dashboard is the hard one.
- **Emerging tech** replaced an arXiv feed with a cited web search, filtered against the URLs the
  search tool actually opened. Anything it did not open is dropped and counted. The page
  therefore cannot print a hallucinated link.
- **News** became a real feed — EDGAR filings plus Alpaca news for the tickers this browser knows
  — with Save/Saved replacing a "Held" filter. A save stores the whole story rather than an id,
  because the feed is a rolling window and a list of ids would quietly empty itself.
- **Convictions** — the pressure test now writes five questions against the specific claim
  instead of asking five fixed ones.
- **Export/import** — "Your data" at the foot of Portfolio writes all six storage slots as one
  JSON file and reads one back, validating every field before writing anything.
- **Security pass** on the paid routes: four ways to make this app spend, each reproduced before
  and after. See [security-pass.md](security-pass.md).

## What the stack lost

Supabase, Clerk and Equibles transcripts were all in the v1 proposal and none shipped. Alpha
Vantage remains a placeholder. Four runtime dependencies total: `next`, `react`, `react-dom`,
`openai` — no UI framework. v1's second direction, describing a view in plain English to get the
companies most exposed to it, is **not built**.

## Why browser storage is right for this app

Dropping Supabase was the largest architectural change, and it was a decision rather than a
casualty of the schedule.

**The data is the problem.** This app's personal records are *what I own and how much of it*,
built for one reader: a senior investment professional. His positions are precisely the thing
that should not sit in a hobby-tier Postgres, behind a public URL, deployed from a public repo.
With `localStorage` there is nothing to leak — the URL can be handed to anyone, and they see
nobody's book, because none exists server-side.

**A database buys things this app does not need.** Concurrent writers, multiple users, shared
access, server-side queries across accounts: all of it is overhead for an app with exactly one
user on one machine. The portfolio is small enough to read instantly and to hold in memory.

**It removes the bugs most likely to be shipped.** No accounts means no auth, no sessions, no
row-level-security policy to get subtly wrong, and no route that forgets to check who owns the
row — which is where serious bugs in this kind of app actually live. The security pass is one
page rather than six for the same reason: with no accounts and no server-side records, the threat
model collapses to a single question — can a stranger make this app spend money? That is why the
hardening work went entirely to the paid routes, and why it could be thorough there.

**It is also faster and simpler.** Reads are synchronous and local: no network round trip, no
connection pooling, no cold-start database connection on a serverless platform, and the personal
surfaces work with no connection at all.

**The cost, stated plainly.** The data lives in one browser, so there is no second device and no
history — a conviction overwrites its own past, which means the app cannot yet show how a view
drifted over time, arguably the most valuable thing it could show. And it is erasable: clearing
site data takes everything, and **Safari deletes `localStorage` for any site unvisited for seven
days**. Export/import is the mitigation that exists today; a sync to the owner's own Notion
workspace — token held in the browser, so the privacy property survives — is the one being
added. Both are deliberate acts, which protects the people who remember to use them.

## Still sample, or deliberately not built

- **Prices and the chart's ten-year history** without Alpaca keys — generated in
  `site/lib/prices.ts`, anchored on today's close, and labelled as sample everywhere they appear.
- **The book** — positions and day P&L in `site/lib/data.ts`, unless a CSV has been imported.
- **How each company earns** — hand-written for nineteen names; every other ticker offers to read
  it out of Item 1 of the 10-K instead.
- **Named price targets** (licensed, ~$75/month) and **a brokerage connection** (Chase has no
  public API, hence CSV import).
- **No tests and no lint.** `npm run typecheck` plus `npm run build` is the whole automated gate.

## Honest state of each surface

| Surface | State |
| --- | --- |
| **Securities** (home) | The finished one. Identity, filings, trading range, valuation, comps and targets live for any registrant; debates on a button press. Chart live with Alpaca keys, generated without. |
| **Portfolio** | Real on an imported CSV, sample book otherwise and marked as sample. Export/import lives here. |
| **Convictions** | Kept in this browser, scored against imported holdings, model-written pressure test, correlation from the same closes the charts draw. |
| **News** | Live EDGAR + Alpaca feed, filterable by holding or conviction, with Save/Saved. |
| **Emerging tech** | Live cited web search, per category, on a button press. Categories are your own. |

**The next real step is two files.** `site/lib/data.ts` and `site/lib/prices.ts` are what a real
data layer replaces, and nothing above them changes when it does.
