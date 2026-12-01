/** The gate in front of every route that can spend money.
 *
 *  Four POST routes can reach the model: the two filing pulls, the conviction
 *  pressure test and the emerging-tech pull. Everything that has to be true
 *  before one of them is allowed to spend lives here rather than in four
 *  copies, because four copies of a limiter is four chances to fix three of
 *  them — which is exactly what had happened: two routes had a limiter and two
 *  had none at all.
 *
 *  Two checks, and what each is for:
 *
 *    1. `rejectCrossSite` — the request came from this app, not from somebody
 *       else's page. A POST carrying `content-type: text/plain` is a "simple
 *       request" in CORS terms: the browser sends it with no preflight, so any
 *       website in the world could put a hidden form on a page and have its
 *       visitors spend the owner's OpenAI credits from their own addresses.
 *       That routes around a per-address limiter entirely, so the limiter
 *       alone was never enough.
 *
 *    2. `rejectRateLimited` — one caller cannot hold the button down. Per
 *       address, per process, as a backstop for a stuck finger or a loop in a
 *       script.
 *
 *  Neither of these is the spend ceiling, and neither should be mistaken for
 *  one: the ceiling is the reservation in `openai.ts`, and its own limits are
 *  written down there. These two just make the ceiling harder to reach.
 */

/** Is there infrastructure in front of us whose forwarding headers mean
 *  anything?
 *
 *  This is the question the old limiter never asked, and it is the whole bug.
 *  A forwarding header is a claim, and a claim is worth exactly as much as the
 *  thing that wrote it: on Vercel it is written by Vercel's edge, and on a
 *  machine answering requests directly it is written by whoever typed the curl
 *  command. So the headers are read when the app is running on Vercel and
 *  ignored when it is not.
 *
 *  Anywhere else — `npm start` on a laptop, or a host this project has not met
 *  — every caller is "local" and the per-caller limiter becomes a per-process
 *  limiter. That is a real loss of precision and it is the safe direction to
 *  lose it in: one shared allowance refuses too much, a forgeable identity
 *  refuses nothing. A deployment behind some other proxy should add its own
 *  trusted header here rather than reinstate a guess.
 */
const behindTrustedProxy = Boolean(process.env.VERCEL);

/** Who is asking, as well as this process can honestly know.
 *
 *  This used to read the FIRST entry of `x-forwarded-for`, which is the one
 *  value in the whole chain that the caller writes itself. Rotating that
 *  header through fourteen made-up addresses defeated the limiter completely:
 *  fourteen requests, fourteen fresh counters, not one 429. Every request
 *  looked like a different person, so nobody was ever over their limit.
 *
 *  What is read now, in order:
 *
 *    1. `x-vercel-forwarded-for`. Vercel's edge writes this and replaces any
 *       copy the caller sent, so on Vercel it is the caller's real address and
 *       page script cannot touch it.
 *    2. The LAST entry of `x-forwarded-for`. Proxies append, so the final entry
 *       is the hop added nearest to us and the earlier ones are hearsay. Only
 *       consulted when something trustworthy is known to be in front.
 *    3. "local", for everything else.
 */
export function clientId(request: Request): string {
  if (!behindTrustedProxy) return "local";

  const vercel = request.headers.get("x-vercel-forwarded-for");
  if (vercel) {
    const edge = vercel.split(",")[0]?.trim();
    if (edge) return edge;
  }
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((hop) => hop.trim())
      .filter(Boolean);
    const nearest = hops[hops.length - 1];
    if (nearest) return nearest;
  }
  return "local";
}

/** One minute, for every bucket. Long enough that a held button is caught,
 *  short enough that a 429 clears itself while the person is still reading it. */
const WINDOW_MS = 60_000;

/** How many distinct callers one process will track per bucket.
 *
 *  The number matters less than what happens when it is reached. The previous
 *  version called `hits.clear()`, which is a loaded gun: 5,001 made-up
 *  addresses wiped every legitimate caller's counter along with the attacker's,
 *  so overflowing the table was itself the way to get unlimited pulls. Now the
 *  table only ever drops entries that have already expired, and when it is
 *  genuinely full of live callers it stops admitting new ones instead of
 *  forgetting the ones it has.
 */
const MAX_CLIENTS = 5_000;

interface Bucket {
  /** Caller -> the timestamps of its recent requests. */
  hits: Map<string, number[]>;
  /** When expired entries were last swept out, so a quiet route does not pay
   *  for a sweep on every request. */
  swept: number;
}

const buckets = new Map<string, Bucket>();

function bucketFor(name: string): Bucket {
  const existing = buckets.get(name);
  if (existing) return existing;
  const fresh: Bucket = { hits: new Map(), swept: Date.now() };
  buckets.set(name, fresh);
  return fresh;
}

/** Drop the callers whose last request has fallen out of the window.
 *
 *  Only expired entries go. An entry still inside its window is somebody's
 *  live counter and deleting it is handing them a fresh allowance.
 */
function sweep(bucket: Bucket, now: number): void {
  for (const [client, times] of bucket.hits) {
    const last = times[times.length - 1] ?? 0;
    if (now - last >= WINDOW_MS) bucket.hits.delete(client);
  }
  bucket.swept = now;
}

export interface LimitOptions {
  /** Which counter this route uses. Routes do not share one: a pull on one
   *  page should not use up the allowance on another. */
  bucket: string;
  /** Requests allowed per minute per caller. */
  perWindow: number;
  /** What the person sees when they hit it. */
  message: string;
}

/** A 429 when this caller has had its minute's worth, or null to carry on. */
export function rejectRateLimited(request: Request, options: LimitOptions): Response | null {
  const bucket = bucketFor(options.bucket);
  const client = clientId(request);
  const now = Date.now();

  if (now - bucket.swept >= WINDOW_MS) sweep(bucket, now);

  const known = bucket.hits.get(client);
  if (!known && bucket.hits.size >= MAX_CLIENTS) {
    // Sweep on demand before refusing: the table may be full of ghosts.
    sweep(bucket, now);
    if (bucket.hits.size >= MAX_CLIENTS) {
      return Response.json(
        {
          error:
            "More separate callers in the last minute than this server will track, so paid " +
            "pulls are refused until it quietens down. Nothing was spent.",
        },
        { status: 429 },
      );
    }
  }

  const recent = (known ?? []).filter((at) => now - at < WINDOW_MS);
  recent.push(now);
  bucket.hits.set(client, recent);

  return recent.length > options.perWindow
    ? Response.json({ error: options.message }, { status: 429 })
    : null;
}

/** Every host name that counts as "this app", for comparing against `Origin`.
 *
 *  `request.url` is rewritten by the framework and does not always carry the
 *  host the browser actually asked for, so the forwarded host and the `Host`
 *  header are both accepted. All three are set by our own infrastructure on
 *  Vercel; a caller cannot name a host we do not answer on and have the
 *  request reach us.
 */
function ownHosts(request: Request): Set<string> {
  const hosts = new Set<string>();
  for (const header of ["x-forwarded-host", "host"]) {
    const value = request.headers.get(header);
    if (value) hosts.add(value.trim().toLowerCase());
  }
  try {
    hosts.add(new URL(request.url).host.toLowerCase());
  } catch {
    // An unparseable request URL leaves the header values to do the work.
  }
  return hosts;
}

const forbidden = (error: string) => Response.json({ error }, { status: 403 });

/** A 403 when the request did not come from this app, or null to carry on.
 *
 *  Three signals, cheapest first, none of them requiring the body to be read:
 *
 *    - The content type must be JSON. This is the load-bearing one. `text/plain`,
 *      `application/x-www-form-urlencoded` and `multipart/form-data` are the
 *      three types a cross-site form can send without the browser asking our
 *      permission first; requiring JSON forces a preflight that this app never
 *      answers, so the cross-site form never arrives. Every fetch in the app
 *      already sends `application/json`, so nothing here changes for a real
 *      visitor.
 *    - `Sec-Fetch-Site` is set by the browser itself and cannot be written by
 *      page script. `cross-site` is refused; `same-origin`, `same-site` and
 *      `none` (an address typed in, or a non-browser caller) are allowed.
 *    - `Origin`, where the browser sent one, must name a host we answer on.
 *
 *  A caller that sends neither `Sec-Fetch-Site` nor `Origin` — curl, a script,
 *  a server — is allowed through on the content type alone, and then meets the
 *  rate limiter and the spend ceiling. That is deliberate: those two are the
 *  defences against a determined caller, and this check is the defence against
 *  a page quietly spending a visitor's goodwill. It is not an authentication
 *  check and there is nothing here that a motivated person with a terminal
 *  cannot send.
 */
export function rejectCrossSite(request: Request): Response | null {
  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (type !== "application/json") {
    return forbidden(
      "This route takes a JSON body and only accepts content-type: application/json. " +
        "It spends the owner's OpenAI credits, so it does not accept the content types a " +
        "cross-site form can send.",
    );
  }

  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site") {
    return forbidden(
      "Refused: this request came from another site. This route spends the owner's OpenAI " +
        "credits and only this app may call it.",
    );
  }

  const origin = request.headers.get("origin");
  if (origin && origin !== "null") {
    let host: string;
    try {
      host = new URL(origin).host.toLowerCase();
    } catch {
      return forbidden("Refused: the Origin header is not a URL.");
    }
    if (!ownHosts(request).has(host)) {
      return forbidden(
        "Refused: the Origin header names another site. This route spends the owner's " +
          "OpenAI credits and only this app may call it.",
      );
    }
  }

  return null;
}
