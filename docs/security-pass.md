# Security pass

Conviction, 1 Dec 2026. Manual code review plus `curl` probes against a production
build — no scanner, SAST, dependency audit or pen test, and the project has no test
framework, so nothing below is regression-tested. **Scope:** `lib/ai/*`, the paid and
unpaid routes, `lib/local/saved.ts`, `backup.ts`, secret handling, the new Notion
route. **Out:** dependency CVEs, Vercel project settings.

## Threat model

- **No accounts, no login, no database.** Personal data lives in one browser's
  `localStorage`: no auth to break, no other user's data, no server-side records.
- **The real exposure is a public endpoint that spends the owner's money.** OpenAI is
  the only paid dependency; four POST routes reach it. Free-tier quota is second-order.
- **One credential is now in play, and it is the owner's own** — a Notion integration
  token, held client-side, never on the server. See *Notion sync*.
- Untrusted inputs: filing text, feed URLs, an imported backup, anything read out of `localStorage`.

## Found and fixed — four, all in `39f349c`, each reproduced before and after

| # | Finding | Fix |
|---|---|---|
| 1 | **Spend ceiling did not hold.** `ask()` read the counter, checked it, called, *then* recorded, so concurrent pulls all passed the same gate. Two of four paid routes had no limiter at all: 14 consecutive pulls, no 429. | Reserve before the call, release if it never bills, read-modify-write serialised through one promise chain. `MAX_IN_FLIGHT = 4`, 10 starts/min, and a dollar ceiling beside the call ceiling, since 25 calls is anywhere from $0.25 to $9.25. |
| 2 | **EDGAR fetched before the key and budget were checked.** A keyless request returned 501 in 1.47s *having pulled Apple's whole 10-K*, and again on every repeat — an unauthenticated way to make the server fetch EDGAR under the owner's real `SEC_USER_AGENT`. | Order is now cache → key → budget → network. The same request answers in ~1ms and fetches nothing. |
| 3 | **Limiters keyed on a header the client writes** — the *first* `x-forwarded-for` entry, so fourteen rotated addresses got fourteen pulls through a limit of ten. The table also called `hits.clear()` when full: 5,001 fake addresses wiped every real counter, so overflowing it *was* the bypass. | `x-vercel-forwarded-for` on Vercel, else the *last* `x-forwarded-for` hop, else one shared bucket. Evicts only expired entries; a full table 429s. |
| 4 | **No CSRF guard.** `content-type: text/plain` was accepted — a CORS simple request — so any page could have had its visitors spend the credits from their own addresses, around the per-address limiter entirely. | JSON content-type required, forcing a preflight this app never answers; `Sec-Fetch-Site: cross-site` refused; `Origin` must name a host we answer on. |

**Verified and holding:**

- Limiter and cross-site check now live in one module, `lib/ai/gate.ts`, not four copies.
- GET returns 405 on all four paid routes: no crawler or prefetch can bill.
- Model output caches against the filing's accession number, and filing text is declared a document, not instructions, in the prompt itself.
- `safeUrl()` admits absolute `http:`/`https:` only, imported backups included.
- No secret is in git history.

## Not fixed, and why

| Open item | Why it stands |
|---|---|
| Unpaid routes have no shared limiter | `api/news` runs the pre-fix pattern; `search` and `market/*` have none. Abuse costs free-tier quota, not money. Moving them to `gate.ts` is mechanical. |
| No security headers, no CSP, no `frame-ancestors 'none'` | No cookies or sessions to clickjack, so the value is defence in depth against an XSS — the same bet as the Notion residual risk below. |
| `/api/market/check` is ungated | Open GET, three uncached Alpaca calls, the one route still returning upstream error text; reveals whether keys are set. |
| `section` is half-validated | Allowlisted where it decides what renders, but interpolated unencoded into the `BRK.B` → `BRK-B` redirect. The path is fixed, so not an open redirect. |
| Result cache has no per-deployment namespace | Two deployments sharing one `CACHE_DIR` would share paid results and the spend counter. |
| No `.claude/settings.json` deny rule for `.env` | Gitignore covers the commit path, not an agent reading `.env.local` into a log. |

## Notion sync — design fixed, implementation landing

| What | Why |
|---|---|
| Why it exists | `localStorage` is the whole store and Safari evicts it after seven unvisited days, so there is now an optional sync to the owner's *own* Notion workspace: five databases, one per record type. It is the app's first credential-handling route. |
| The token lives in the owner's browser | In `localStorage` beside the data — not in Vercel's environment and not on the server. A token in server env would let every visitor to the public URL read and write the owner's Notion. |
| **`op` is a name, never a URL** | The route builds the `api.notion.com` address itself from a closed union: `discover`, `query`, `create`, `update`, `archive`. A proxy forwarding a caller-supplied URL would be a request-forgery hole pointed at everything inside the deployment's network. A new capability means a new union member, not a looser type. This is the sharpest decision in the feature. |
| The server hop learns nothing | Notion's API refuses browser calls, so `app/api/notion/route.ts` is unavoidable, but it is only a proxy: the token arrives in the request, is used once, and is never stored, cached or logged. Records are mapped to Notion properties in the browser, so the server does not know what a conviction is. POST-only (GET → 405), behind the same `rejectCrossSite` and `rejectRateLimited` from `lib/ai/gate.ts` as the paid routes. |
| **Status: unverified** | `lib/notion/contract.ts` fixes the token flow, the closed `op` union and the response shape in types, and states the no-logging rule the route has to keep; the route and the browser client are being written in parallel with this document and may already be merged by the time it is read. No Notion token exists in the repo or the development environment, so nothing here has been run against Notion — the first real Push is the first real test of the round trip. |
| **Residual risk** | A credential in the browser is exposed to anything that can run script in the page or read `localStorage`, so it rests on the app having no XSS — which is also the whole argument for the CSP listed above as open. One wager, counted twice. |

## Limits of this exercise

| Limit | Detail |
|---|---|
| The hard cap is a project spend limit in OpenAI's dashboard | The only ceiling that cannot be exceeded. |
| The in-app ceilings are a brake, not that cap | About $6 a day per instance, best-effort. The per-call figure in `openai.ts` is a budgeted allowance, not a measurement — a day of dense filing pulls averages more and trips the dollar ceiling before the call ceiling, which is the ceiling working. Both counters live in `CACHE_DIR` — `/tmp` on Vercel — so a cold start resets them, and N instances means up to N × the ceiling. A global ceiling needs a shared counter, infrastructure this project has deliberately not taken on. |
| A 200 from `/api/emerging` is not evidence of a bypassed limiter | 13 consecutive 200s were briefly read that way; all were `peek: true`, a branch above the limiter on purpose because it only reads the cache and cannot spend. Check which branch a probe reaches before calling a result a finding. |
| `rejectCrossSite()` is not authentication | A caller sending neither `Sec-Fetch-Site` nor `Origin` — curl, a script, a server — passes on content type alone by design, then meets the rate limiter and the spend ceiling. It stops a third-party *page*, not a person with a terminal. |
