# Security pass

Conviction, 1 Dec 2026. Manual review of the diff and the resulting code, plus `curl`
probes against a production build. No scanner, SAST, dependency audit or pen test was
run — see [Limits](#limits-of-this-exercise).

## Threat model

- **No accounts, no login, no database.** Holdings, convictions, saved stories and
  categories live in one browser's `localStorage` and never cross the network. There is
  no authentication to break, no other user's data to reach, no server-side records to
  steal.
- **The real exposure is a public endpoint that spends the owner's money.** OpenAI is
  the only paid dependency. Four POST routes can reach the model, and the app is
  deployed publicly. That is where the pass spent its time.
- **Second-order exposure is free-tier quota**, not money: EDGAR throttles the contact
  in `SEC_USER_AGENT`, Alpaca allows 200 requests/minute.
- Untrusted inputs are: a filing's text, a news feed's URLs, a backup file off a disk,
  and anything read back out of `localStorage` (another tab, an older build, a hand edit).

## Scope

- `site/lib/ai/*` and the four paid routes: `app/api/ai/{takeaways,business,pressure}`
  and `app/api/emerging`.
- The unpaid routes: `api/search`, `api/news`, `api/market/{quotes,history,check}`.
- Local-data entry points: `lib/local/saved.ts`, `lib/local/backup.ts`.
- Secret handling: `.gitignore` at both levels, `site/.env.example`, git history.
- Out of scope: dependency CVEs, the Vercel project's own settings, the client bundle
  beyond the routes above.

## Findings

Four were found and closed, all in `39f349c` ("Close four ways the paid routes could be
made to spend"), merged as `75b0014`. All four were reproduced against the running app
before and after.

| # | Finding | Severity | Status | Fixed in |
|---|---|---|---|---|
| 1 | **Spend ceiling did not hold.** `ask()` read the counter, checked it, called the model, then recorded the call — so concurrent pulls all read the same pre-call count and all passed the same gate. Two of the four paid routes had no rate limiter at all: fourteen consecutive pulls, no 429. | High | Fixed | `site/lib/ai/openai.ts` |
| 2 | **EDGAR was fetched before the key and budget were checked.** With no key set, a request returned 501 in 1.47s *having pulled Apple's whole 10-K*, and pulled it again on every repeat — an unauthenticated way to make the server fetch arbitrary EDGAR documents under the owner's real `SEC_USER_AGENT` contact. | High | Fixed | `app/api/ai/takeaways/route.ts`, `app/api/ai/business/route.ts`, `assertCanSpend()` in `openai.ts` |
| 3 | **Every limiter was defeated by a header the client writes.** They keyed on the *first* entry of `x-forwarded-for`; rotating it through fourteen made-up addresses got fourteen pulls through a limit of ten. The counter table also called `hits.clear()` when it filled, so 5,001 made-up addresses wiped every real caller's counter — overflowing the table *was* the bypass. | High | Fixed | `site/lib/ai/gate.ts` |
| 4 | **No CSRF guard.** `content-type: text/plain` was accepted, which is a CORS simple request, so any page could have had its visitors spend the owner's credits from their own addresses — around the per-address limiter entirely. | High | Fixed | `rejectCrossSite()` in `site/lib/ai/gate.ts` |

What each fix is, concretely:

1. The ceiling is **reserved before the call** and released if the call never bills.
   The read-modify-write is serialised through one promise chain, so within an instance
   it is genuinely atomic. `MAX_IN_FLIGHT = 4` and 10 starts/minute stop a flood turning
   into simultaneous spend — 500 parallel requests on one instance start four calls. A
   **dollar** ceiling now sits beside the call ceiling, because 25 calls is anywhere
   between $0.25 and $9.25 and the intent was about $6.
2. Order is now cache → key → budget → network. The same keyless request answers in
   about a millisecond and fetches nothing.
3. Forwarding headers are read only where something trustworthy writes them:
   `x-vercel-forwarded-for` when `process.env.VERCEL` is set, else the *last*
   `x-forwarded-for` hop, else one shared `"local"` bucket. The table now evicts only
   expired entries; a table full of live callers refuses new ones with a 429 instead of
   forgetting the ones it has.
4. JSON content-type required (which forces a preflight this app never answers),
   `Sec-Fetch-Site: cross-site` refused, `Origin` must name a host we answer on. The
   app's own fetches already sent JSON and were unaffected.

Structural: the limiter and cross-site check now live in **one** module, `lib/ai/gate.ts`,
not four copies. Two of the four copies were the ones that were missing.

Verification recorded in the commit: `npm run typecheck` and `npm run build` pass; GET
still 405s on all four routes; `text/plain` and form encodings 403; rotating
`x-forwarded-for` now 429s after ten; twelve simultaneous pulls get four reservations
rather than twelve; a keyless pull leaves the SEC cache untouched.

### Verified and holding — not new findings

- **No GET can spend.** All four paid routes export `POST` only; GET returns 405. A
  crawler, a prefetch or a double render cannot bill.
- **Model output is cached against the filing's accession number**, which is immutable,
  so a filing costs once and is free forever. The page reads that cache on the server.
- **Filing text is a document, never instructions** — stated in the prompt itself
  (`lib/ai/takeaways.ts`), and the input is capped at 180k tokens.
- **`safeUrl()`** (`lib/local/saved.ts:90`) admits absolute `http:`/`https:` only, which
  is what keeps a `javascript:` or `data:` URL out of an `href` — React's escaping does
  not stop either. Over-long URLs are rejected, not truncated, because a cut URL is a
  different destination. `lib/local/backup.ts` runs imported stories through the same
  function, so a `javascript:` link cannot reach storage by way of a backup file.
- **No secret has ever been committed.** `.env*.local` is ignored at the repo root and
  in `site/`; `site/.env.example` is the only env file in history.

## Not fixed, and why

Identified in this pass, left open deliberately. All verified against the current code.

- **The unpaid routes have no shared limiter.** `app/api/news/route.ts` still runs the
  *pre-fix* pattern — keyed on the first `x-forwarded-for` entry, `hits.clear()` at
  5,000 — and `search`, `market/quotes`, `market/history` and `market/check` have no
  limiter at all. None of them can spend money and all are cached; the cost of abuse is
  free-tier quota. They should move to `gate.ts`, which is a mechanical change.
- **No security headers and no CSP.** `site/next.config.ts` has no `headers()` and there
  is no `middleware.ts`, so there is no `frame-ancestors 'none'` and the app can be
  framed. With no cookies, no session and no auth there is nothing to clickjack a
  visitor into; the value is defence in depth against an XSS that does not currently
  exist. Cheap, and next up.
- **`poweredByHeader` is not set to `false`**, so `X-Powered-By: Next.js` is served.
  Framework disclosure only.
- **`/api/market/check` is ungated.** An open GET that makes three Alpaca calls per
  request, uncached and unlimited, and returns the upstream error text on failure — the
  one route that still does, after `2920e0b` scrubbed upstream text elsewhere. It never
  echoes a key, but it does reveal whether keys are set and which feeds were negotiated.
  It is a diagnostic for the owner and should require a token or be removed from
  production.
- **The `section` query param is only half-validated.** It is allowlisted where it
  decides what renders (`SECTIONS.some(...)`, `app/securities/[ticker]/page.tsx:90`) but
  interpolated unencoded into the `BRK.B` → `BRK-B` redirect at line 58. Not an open
  redirect — the path is fixed — but it should be encoded.
- **The result cache has no per-deployment namespace.** One flat directory; filenames
  are a slugged key plus a SHA-1 of the full key, so collisions and traversal are not
  the issue. Cached filings, cached model output and the daily spend counter share it.
  Harmless on the Vercel default (`/tmp` is per-instance), but two deployments pointed at
  one `CACHE_DIR` would share paid results *and* the spend counter.
- **No `.claude/settings.json` deny rule for `.env`.** The repo has no settings file at
  all, so nothing stops an agent with file tools reading `.env.local` and echoing a key
  into a diff or a log. Gitignore covers the commit path; it does not cover this one.
- **Documentation nit, flagged because the numbers carry the argument:**
  `WORST_CALL_USD = 0.25` is described in `openai.ts` as "the worst single call measured
  by hand", while the note on `ASSUMED_USD` gives $0.37 as the most expensive call
  measured. The arithmetic is deliberate ($6.25 binds before 25 × $0.37 = $9.25); the
  wording is wrong.

## Limits of this exercise

- **Method was manual code review plus targeted `curl` probes** against `npm run build`
  / `npm start`. No scanner, no SAST, no dependency audit, no pen test. The project has
  no test framework: `npm run typecheck` plus `npm run build` is the entire automated
  gate, so none of this is regression-tested. Probe numbers quoted above are from the
  hardening commit's own before/after record.
- **The spend ceilings are best-effort, not caps: about $6 a day per instance.** Both
  counters are per serving instance and live in `CACHE_DIR`, which is `/tmp` on Vercel,
  so a cold start resets them. N instances serving traffic means up to N × the ceiling,
  and nobody here knows what N is. **The only limit that genuinely cannot be exceeded is
  a project spend limit in OpenAI's dashboard** — a setting outside this repo, which no
  code in it can substitute for. Whether one is set cannot be verified from here. Making
  the ceiling global needs a shared counter (Postgres, Upstash, Edge Config), which is
  infrastructure this project has deliberately not taken on.
- **A 200 from `/api/emerging` is not evidence of a bypassed limiter.** During this pass
  13 consecutive 200s were briefly read that way; they were all `peek: true`, a branch
  that sits above the limiter on purpose because it only reads the cache and cannot
  spend. Check which branch a probe reaches before calling the result a finding.
- **The cross-site check is not authentication.** A caller that sends neither
  `Sec-Fetch-Site` nor `Origin` — curl, a script, a server — passes on the content type
  alone, by design, and then meets the rate limiter and the spend ceiling. There is
  nothing in it a motivated person with a terminal cannot send; it defends against a
  third-party *page*, not against a person.
- **Everything per-instance is exactly true for one Node process and nothing more:** the
  in-flight count, the burst window and the limiter table are all in memory. Off Vercel
  (`npm start`, or any host this project has not met) every caller is `"local"` and the
  per-caller limiter degrades to a per-process one — refusing too much rather than
  refusing nothing, which is the safe direction.
