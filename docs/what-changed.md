# What changed since v1

**The shift in one line:** v1 proposed *Debate* — one agent, one ticker, find the arguments still
moving the price. v2 is *Conviction*, a personal investing interface of five surfaces, with the
debate finder reduced to one tab inside it. Research on any security became the product.

## What that cost the proposal's stack

| Proposed in v1 | In v2 | Why |
| --- | --- | --- |
| Supabase | **No database at all** | Convictions, holdings, seedlings, categories and saved stories live in `localStorage` in one browser. The repo is public and the server shared, so the book never crosses the network. |
| Clerk | **No accounts** | Nothing is stored server-side, so there is no session to protect. |
| Equibles transcripts | Dropped | The 8-K carries the press release, never the call Q&A — and transcripts were the one real quota (100/day). |
| Alpha Vantage | Still unused | `ALPHAVANTAGE_KEY` is a placeholder in `.env.example` for consensus targets. Nothing reads it. |
| Next.js 16, Vercel, OpenAI, EDGAR, Alpaca | Kept | Four runtime dependencies total: `next`, `react`, `react-dom`, `openai`. No UI framework. |

v1's second direction — describe a view in plain English, get the companies most exposed to it via
EDGAR full-text search — is **not built**.

## New in v2

- **Five surfaces, all serving.** Securities (home page; research on any ticker), Portfolio,
  Convictions, News, Emerging tech. Four shipped during v2: each got real data, then its `ready`
  flag in `site/lib/nav.ts` was flipped. All five now read `ready: true` — nothing is left behind
  the coming-soon card.
- **Export/import.** "Your data" at the foot of Portfolio writes all six storage slots (convictions,
  seedlings, holdings, categories, saved stories, sample toggle) as one JSON file and reads one back,
  both ends in the browser. Export copies verbatim; import rebuilds every value field by field under
  its own cap and validates the whole file before writing anything. No database was the design
  decision; losing it all to a cleared cache was its obvious hole.
- **Four AI features**, all behind a button: filing takeaways, how a company earns, the conviction
  pressure test, the emerging-tech pull. Each is POST-only (GET returns 405) and cached before it
  returns — filing results key on the accession number, so a pull costs once and is free after — under
  a daily ceiling of 25 calls and a dollar ceiling derived from it, whichever binds first. That is
  **about $6 a day per serving instance, best-effort, not a cap**: the counter lives in `CACHE_DIR`,
  `/tmp` on Vercel, so a cold start resets it. The only hard stop is a project spend limit in OpenAI's
  own dashboard.
- **Security pass on the paid routes**, four ways to make this app spend, each reproduced before and
  after: two of the four paid routes had no rate limiter; the spend counter was written only after the
  call, so concurrent requests all passed the same gate; the limiters keyed on client-writable
  `x-forwarded-for`, and their table wiped every real caller's count when it filled; and
  `content-type: text/plain` was accepted, a CORS simple request, so any page could have had its
  visitors spend the credits. Separately, a keyless request used to pull a whole 10-K from EDGAR under
  the owner's real `SEC_USER_AGENT` before checking for a key. Order is now cache → key → budget →
  network.
- **Design.** Three clickable prototypes preceded the app (`prototypes/`; `b-terminal.html` taken
  forward). Ten more concepts were built in a design lab and the "Specimen" direction was adopted
  across all five surfaces, then the terminal visual layer was restored (dark default, DM Sans) while
  keeping the three provenance bugs Specimen's museum-label grammar had exposed. The ten concept pages
  stay in the repo behind `DESIGN_LAB`, 404 when unset.

## What became real that used to be sample

- **Ticker search** — 39,034 symbols from two EDGAR files (10,400 companies with names and exchanges;
  28,635 fund and ETF share classes with neither). Both are needed: VOO, QQQ and VTI are absent from
  the company file.
- **Company identity** — legal name, SIC industry, exchange, fiscal year end, CIK, any ticker.
- **Filings** — latest 10-K, 10-Q and earnings release with direct document URLs; the earnings 8-K is
  found by Item 2.02. Fixed during v2 for heavy filers, foreign issuers and funds.
- **52-week range, one-year change, average volume** — computed from the bars the chart already asked
  for, so they cost no extra call and work on any ticker.
- **Valuation, new in the last hours** — one fiscal year of statements for any registrant from EDGAR's
  XBRL company facts, and **every row prints the `us-gaap` tag and filing behind its figure**. The work
  was tag choice, not fetching: first-tag-wins puts Apple's FY2018 revenue on screen as current,
  because Apple's `Revenues` stops in 2018 while NVIDIA's contract-revenue tag stops in 2022. So the
  newest annual period is found across the whole chain first and every figure read at that one date.
  Degrades with the reason: funds file holdings not statements, IFRS filers say so, a non-USD filer
  blocks both price multiples, a loss blocks the P/E, and anything derived from a sample price is
  tagged as such. (`site/lib/sec/financials.ts`, `site/lib/sec/facts.ts`.)
- **Market cap** — needs a share count, free from EDGAR; three tags tried in order because no one tag
  covers every filer, with the count, its form and its date printed.
- **News** — a real feed: EDGAR filings plus Alpaca news for the tickers this browser knows. "Held"
  was replaced by Save/Saved. A save stores the whole story, not an id, because the feed is a rolling
  window (Alpaca ages out in days, EDGAR reaches back 45) and a list of ids would quietly empty itself.
- **Emerging tech** — the arXiv feed was replaced by a cited web search, filtered against the URLs the
  search tool actually opened. Anything it did not open is dropped and the count printed under the
  list; a category that comes back entirely uncited renders empty with the reason. The page therefore
  cannot print a hallucinated URL (`site/lib/ai/emerging.ts`).
- **Convictions** — the pressure test now writes its five questions against the specific claim rather
  than asking five fixed ones, falling back to the fixed five with the reason printed.
- **Portfolio** — CSV import in two broker formats, parsed and kept in the browser, priced by the
  market feed. Only ticker symbols leave the device; share counts and costs do not.
- **Prices** — live when two Alpaca paper keys are set, feed negotiated per endpoint, `adjustment=all`
  on every bar request. A failed live call degrades to the generator *with the failure in the
  provenance line*, never silently.

## Still sample, or deliberately not built

- **Prices and the ten-year chart history** with no Alpaca keys — `site/lib/prices.ts` generates them,
  anchored exactly on today's close, the day move and the trailing one-year return.
- **The book** — positions, weights, day P&L in `site/lib/data.ts`, unless a CSV has been imported.
- **How each company earns** — hand-written for the nineteen sample names. Every other ticker offers
  to read it out of Item 1 of the 10-K instead.
- **Comps, Targets and Debates** — landing in v2 and being wired to their own data sources as this is
  written. Until that lands they are the sample tabs behind `SHOW_SAMPLE_SECTIONS`, covering NVDA and
  saying so on every other ticker.
- **Named price targets** are licensed from ~$75/month and not publicly linkable at any price, so that
  section becomes a consensus band. **A brokerage connection**: Chase has no public API, hence CSV.
  **A peer list for comps**: no free API gives a good one and SIC 3674 lumps NVIDIA with analog
  chipmakers, so it stays curated.
- **No tests and no lint.** `npm run typecheck` plus `npm run build` is the whole automated gate.
- **The cache is the known gap before the AI surfaces go to production** — a directory on disk, `/tmp`
  on Vercel, which does not survive a cold start, so a pull can be paid for twice.

## Honest state of each surface

| Surface | State |
| --- | --- |
| **Securities** (home) | The finished one. Identity, filings, trading range and valuation live for any registrant; chart live with Alpaca keys, generated without. Comps, Targets, Debates still in motion. |
| **Portfolio** | Real on an imported CSV, sample book otherwise and marked as sample. Export/import lives here. |
| **Convictions** | Written and kept in this browser, scored against imported holdings, model-written pressure test, correlation from the same closes the charts draw. |
| **News** | Live EDGAR + Alpaca feed, filterable by holding or conviction, with Save/Saved. |
| **Emerging tech** | Live, cited web search, per category, on a button press. Categories are your own. |

Two files in the repo lag this by a commit or two: `site/README.md` still says "one section is
finished; the rest are behind glass" and "every figure on screen is invented", and `CLAUDE.md` still
says only Securities is finished. Neither holds as of this writing.

**The next real step is two files.** `site/lib/data.ts` and `site/lib/prices.ts` are what a real data
layer replaces, and the components above them do not change when it does.
