# Security pass

Conviction, 1 Dec 2026. Manual code review plus `curl` probes against a production
build. No scanner, SAST, dependency audit or pen test.

## Threat model

- **No accounts, no login, no database.** Personal data lives in one browser's
  `localStorage` and never crosses the network. No auth to break, no other user's data
  to reach, no server-side records to steal.
- **The real exposure is a public endpoint that spends the owner's money.** OpenAI is
  the only paid dependency; four POST routes reach the model. That is where the pass
  spent its time.
- Second-order: free-tier quota (EDGAR, Alpaca), not money.
- Untrusted inputs: filing text, feed URLs, a backup file off a disk, anything read
  back out of `localStorage`.

**Scope:** `lib/ai/*` and the four paid routes; the unpaid routes; `lib/local/saved.ts`
and `backup.ts`; secret handling. **Out:** dependency CVEs, Vercel project settings.

## Found and fixed

Four, all in `39f349c`, each reproduced before and after.

| # | Finding | Fix |
|---|---|---|
| 1 | **Spend ceiling did not hold.** `ask()` read the counter, checked it, called, *then* recorded — so concurrent pulls all passed the same gate. Two of four paid routes had no limiter at all: 14 consecutive pulls, no 429. | Reserve before the call, release if it never bills; read-modify-write serialised through one promise chain. `MAX_IN_FLIGHT = 4`, 10 starts/min. A dollar ceiling added beside the call ceiling, since 25 calls is anywhere from $0.25 to $9.25. |
| 2 | **EDGAR fetched before the key and budget were checked.** Keyless request returned 501 in 1.47s *having pulled Apple's whole 10-K*, and again on every repeat — an unauthenticated way to make the server fetch EDGAR documents under the owner's real `SEC_USER_AGENT`. | Order is now cache → key → budget → network. The same request answers in ~1ms and fetches nothing. |
| 3 | **Limiters keyed on a header the client writes** — the *first* `x-forwarded-for` entry. Fourteen rotated addresses got fourteen pulls through a limit of ten. The table also called `hits.clear()` when full, so 5,001 fake addresses wiped every real counter: overflowing the table *was* the bypass. | `x-vercel-forwarded-for` when on Vercel, else the *last* `x-forwarded-for` hop, else one shared bucket. Evicts only expired entries; a full table 429s instead of forgetting. |
| 4 | **No CSRF guard.** `content-type: text/plain` was accepted — a CORS simple request — so any page could have had its visitors spend the credits from their own addresses, around the per-address limiter entirely. | JSON content-type required (forcing a preflight this app never answers), `Sec-Fetch-Site: cross-site` refused, `Origin` must name a host we answer on. |

Structurally, the limiter and cross-site check now live in **one** module, `lib/ai/gate.ts`,
not four copies — two of which were the ones missing.

**Verified and holding:** GET returns 405 on all four paid routes, so no crawler or
prefetch can bill. Model output caches against the filing's accession number. Filing
text is declared a document, not instructions, in the prompt itself. `safeUrl()` admits
absolute `http:`/`https:` only, and imported backups run through the same function, so a
`javascript:` URL cannot reach storage by way of a file. No secret is in git history.

## Not fixed, and why

- **The unpaid routes have no shared limiter.** `api/news` still runs the pre-fix
  pattern; `search` and `market/*` have none. None can spend money — the cost of abuse
  is free-tier quota. Moving them to `gate.ts` is mechanical.
- **No security headers, no CSP, no `frame-ancestors 'none'`.** With no cookies,
  session or auth there is nothing to clickjack a visitor into; the value is defence in
  depth against an XSS that does not currently exist.
- **`/api/market/check` is ungated** — an open GET making three Alpaca calls, uncached,
  and the one route still returning upstream error text. Reveals whether keys are set.
  Should take a token or leave production.
- **`section` is half-validated** — allowlisted where it decides what renders, but
  interpolated unencoded into the `BRK.B` → `BRK-B` redirect. Not an open redirect (the
  path is fixed), but it should be encoded.
- **The result cache has no per-deployment namespace.** Filenames are slug + SHA-1, so
  collisions and traversal are not the issue; two deployments sharing one `CACHE_DIR`
  would share paid results and the spend counter.
- **No `.claude/settings.json` deny rule for `.env`.** Gitignore covers the commit path,
  not an agent reading `.env.local` into a log.
- **Doc nit:** `WORST_CALL_USD = 0.25` is described as the worst call measured, while the
  `ASSUMED_USD` note gives $0.37. The arithmetic is deliberate — $6.25 binds before
  25 × $0.37 — but the wording is wrong.

## Limits of this exercise

- **A project spend limit is now set in OpenAI's dashboard.** That is the hard cap, and
  it is the only one that cannot be exceeded.
- **The in-app ceilings are a brake, not that cap: about $6 a day per instance,
  best-effort.** Both counters live in `CACHE_DIR` — `/tmp` on Vercel — so a cold start
  resets them, and N instances means up to N × the ceiling. Making the ceiling global
  needs a shared counter, which is infrastructure this project has deliberately not
  taken on. The dashboard limit is what stands in for it.
- **No regression testing.** The project has no test framework; `npm run typecheck` plus
  `npm run build` is the entire automated gate, so none of the above is guarded against
  reintroduction.
- **A 200 from `/api/emerging` is not evidence of a bypassed limiter.** During this pass
  13 consecutive 200s were briefly read that way; all were `peek: true`, a branch above
  the limiter on purpose because it only reads the cache and cannot spend. Check which
  branch a probe reaches before calling the result a finding.
- **The cross-site check is not authentication.** A caller sending neither
  `Sec-Fetch-Site` nor `Origin` — curl, a script, a server — passes on content type
  alone by design, then meets the rate limiter and the spend ceiling. It defends against
  a third-party *page*, not against a person with a terminal.
