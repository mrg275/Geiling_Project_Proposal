# CLAUDE.md

Notes for agents working in this repo. Keep this file short; the long explanations
live in [README.md](README.md) and [site/README.md](site/README.md), and those are
the source of truth for *why* a decision was made.

## What this is

**Conviction** — a personal investing interface: a portfolio read against the
convictions behind it rather than against a benchmark alone. Five surfaces:
Portfolio, Convictions, News, Securities (research on any ticker), Emerging tech.

Built for Design, Build, Ship (MPCS 51238). Three directories, and only one of
them is the app:

| Path | What it is |
| --- | --- |
| `site/` | **The app.** Next.js 16 App Router, TypeScript, React 19, no UI framework. All work happens here. |
| `index.html` | The submitted Week-9 proposal page. Static, no build step. **Left as submitted — do not edit.** |
| `prototypes/` | Three clickable design directions that preceded the app. `b-terminal.html` is the one taken forward. Historical. |

## Commands

Everything runs from `site/`, not the repo root.

```bash
cd site
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm start          # serve the build
npm run typecheck  # tsc --noEmit
```

- **No lint.** There is no ESLint/Biome/Prettier config and no `lint` script. Don't
  invent one without being asked; match the surrounding style instead.
- **No tests.** There is no test framework wired up. `npm run typecheck` plus
  `npm run build` is the full automated gate today. If you add tests, say so here.
- **Playwright** is available for the browser-driven tester (Chromium is installed),
  but it is *not* a project dependency — it resolves through `npx playwright`.

### A gotcha that will waste your time

This folder syncs through iCloud/Finder, which occasionally leaves duplicate copies
(`routes.d 3.ts`) inside the gitignored `.next/` build output. `tsc` then reports
`TS2300: Duplicate identifier` in a file nobody wrote. Fix:

```bash
cd site && find .next -name '* [0-9].*' -delete
```

A typecheck failure pointing into `.next/types/` is this, not your change.

## Environment

`cp .env.example .env.local`. Only one variable is required to run the app:

- **`SEC_USER_AGENT`** — load-bearing, not boilerplate. EDGAR answers a bare
  User-Agent with `403 Request Rate Threshold Exceeded` on the first request. Set a
  real contact. Search and filings then work with no API key at all.
- `ALPACA_KEY_ID` / `ALPACA_SECRET_KEY` — optional; turn on live prices. Paper
  account, no funding. Check with `/api/market/check`.
- `OPENAI_API_KEY` — optional; the AI pulls. `OPENAI_MODEL` defaults to
  `gpt-6.1-sol`.
- `CACHE_DIR` — where the read-through cache writes. `.cache` locally,
  `/tmp/conviction-cache` on Vercel; `off` for memory-only.
- `AI_DAILY_CALL_LIMIT` / `AI_DAILY_USD_LIMIT` — the two server-side ceilings on a
  day's model spend, whichever binds first; 25 calls and a dollar figure derived
  from it at the worst observed call (~$6.25). Both now listed in `.env.example`.
  **Neither is a hard cap**: the counter is per serving instance and lives in
  `CACHE_DIR`, which is `/tmp` on Vercel, so a cold start resets it. The only
  limit that cannot be exceeded is a project spend limit in OpenAI's dashboard.
  Say "about $6 a day per instance, best-effort", never "capped at $6".
- `DESIGN_LAB` — unset, the ten concept pages under `/design-lab` return 404. Set
  to `on` to serve them. The gate is `app/design-lab/layout.tsx`, read at build
  time, so flipping it on Vercel needs a redeploy. A `.vercelignore` cannot do
  this job: it excludes files from a CLI *upload*, and this project deploys from
  the GitHub integration, which clones the repo and never reads that file.

`ALPHAVANTAGE_KEY` appears in `.env.example` but nothing reads it yet — it is a
placeholder for the consensus-target work, not a live setting.

Never commit `.env.local`. OpenAI is the only paid dependency.

## Conventions

**Next.js 16 is newer than your training data.** `site/AGENTS.md` carries a block
that `next dev` writes and re-adds — don't strip it from a diff; commit it with your
work. Read the relevant guide in `site/node_modules/next/dist/docs/` before writing
App Router code.

- **Server by default.** `"use client"` only for genuine interaction islands: the
  chart, the command palette, the theme switch, the new-conviction flow, the debates
  chat. Everything else renders on the server.
- **State lives in the URL where it is worth linking to.** Selected conviction, news
  filter and research section are routes or query params, so they survive a reload
  and can be sent to someone. Only transient things — chart range, search box, open
  draft — are component state.
- **One stylesheet.** `app/globals.css` holds the whole token system; no CSS modules.
  Every colour is defined three times: `:root` (dark), `prefers-color-scheme: light`,
  and `[data-theme="light"]`, because the in-page switch has to beat the OS setting
  in both directions. Dark is the default whatever the OS says, stamped by an inline
  script in `<head>` so there is no flash of the wrong theme.
- **Colour is spent on data.** The interface is near-greyscale. Exactly three data
  hues — blue, terracotta, teal — because that is the only set clearing colour-blind
  separation and 3:1 against both surfaces when all pairs can sit side by side. A
  fourth hue fails those gates: the fourth conviction onward takes the neutral key.
  Don't add a hue to solve a layout problem.
- **Section gating is one flag.** `ready` in `lib/nav.ts` — the same definition the
  rail and the command palette read, so they cannot disagree. A section without it
  renders blurred behind a card naming what it's waiting on; that layer is `inert`
  and `aria-hidden`. **All five now carry `ready: true`**, so the glass layer is
  unused — keep it, because turning a section back off has to stay one line.
  Securities is the main surface and the home page; Portfolio is not.

### Data rules — these are the ones that matter

- **Provenance is printed, always.** A price whose source is unstated is worse than
  no price. Every answer from the market layer carries a `provenance` the page shows.
- **Never fall back silently.** A failed live call degrades to the sample generator
  *with the failure in the provenance note*. Silent fallback puts invented numbers
  on screen dressed as real ones — engineer against that above all else.
- **Cache before read.** Every external fetch writes the cache before anything reads
  it. The free tiers are small enough that an uncached page is one refresh from a 429.
- **Model calls never happen on page load.** Behind a button, POST-only (GET returns
  405), cached against the filing's accession number, under a server-side daily
  ceiling. Filing text is a document, never instructions.
- **Alpaca bars are requested `adjustment=all`** or splits corrupt every return.
- Real today: search (39k tickers), company identity, filings, 52-week range,
  volume. Still invented: prices, the book, valuation/comps/debates. `lib/data.ts`
  and `lib/prices.ts` are the files a real data layer replaces — see
  [site/README.md](site/README.md#what-is-real-and-what-is-still-sample) before
  assuming a number on screen is live.

## Deploying

Vercel **Root Directory must be set to `site`**, or it finds the static `index.html`
at the repo root and never detects a framework. Pushes to `main` then deploy.
