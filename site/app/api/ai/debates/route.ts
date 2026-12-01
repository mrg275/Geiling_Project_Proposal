/** The open questions for one annual filing.
 *
 *  POST only, and only from a button press. There is deliberately no GET: a
 *  crawler, a link prefetch or a double render must not be able to spend
 *  credits, and a route that exports nothing but POST answers a GET with 405
 *  before any of this file runs.
 *
 *  `peek: true` is the free half — it answers from the cache and returns null
 *  when this filing has not been pulled, so the section can ask "is this one
 *  already paid for?" without spending and without a key configured.
 *
 *  The order of the checks is the expensive part of this file, and it is the
 *  same order the takeaways route settled on. Nothing that costs anything —
 *  a network fetch, a model call — happens until everything free has passed:
 *
 *    1. Is this request from this app at all?       (headers only)
 *    2. Is the body a valid cik and accession?      (no I/O)
 *    3. A peek? Answer from the cache and stop.     (cache only)
 *    4. Has this caller had its minute's worth?     (memory only)
 *    5. Has this filing already been paid for?      (cache only)
 *    6. Is there a key, and budget left?            (cache only)
 *    7. ... only now: EDGAR, and the model.
 *
 *  Step 6 before step 7 is the one that matters: it was once inside the model
 *  call, which is to say after the whole 10-K had been downloaded. The note in
 *  lib/ai/debates.ts says what that cost.
 */
import { cachedDebates, debatesFor } from "@/lib/ai/debates";
import { AiBudgetExceeded, AiUnavailable, assertCanSpend, spendToday } from "@/lib/ai/openai";
import { rejectCrossSite, rejectRateLimited } from "@/lib/ai/gate";
import { company, findFiling } from "@/lib/sec/submissions";
import { padCik } from "@/lib/sec/client";

/** The prompt is built around Item 1A and Item 7, which are annual-report
 *  headings. A 10-Q has a thinner MD&A and no risk factors worth the name, so
 *  it is refused here rather than pulled and found wanting. */
const ANNUAL = new Set(["10-K", "20-F", "40-F"]);

export async function POST(request: Request) {
  // Both branches below, the free one included. A cross-site page has no
  // business reading this server's cache either.
  const notOurs = rejectCrossSite(request);
  if (notOurs) return notOurs;

  let body: { cik?: unknown; accession?: unknown; peek?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const cik = typeof body.cik === "string" ? padCik(body.cik) : "";
  const accession = typeof body.accession === "string" ? body.accession.trim() : "";
  if (!/^\d{10}$/.test(cik) || !/^\d{10}-\d{2}-\d{6}$/.test(accession)) {
    return Response.json({ error: "A valid cik and accession are required." }, { status: 400 });
  }

  /* A peek only reads the cache, so it is not rate-limited and cannot spend.
   * It sits above the limiter on purpose: reading the cache is free, and
   * counting it against the allowance would make moving between tabs use up
   * the pulls for no saving at all. */
  if (body.peek === true) {
    try {
      const hit = await cachedDebates(cik, accession);
      return Response.json({ result: hit, cached: hit !== null });
    } catch {
      // A cache that cannot be read means "not pulled yet", not a broken page.
      return Response.json({ result: null, cached: false });
    }
  }

  /* Six pulls a minute per caller. A backstop for a stuck finger, not the real
   * ceiling — that is the reservation in lib/ai/openai.ts. */
  const tooMany = rejectRateLimited(request, {
    bucket: "debates",
    perWindow: 6,
    message: "Too many pulls. Wait a minute.",
  });
  if (tooMany) return tooMany;

  try {
    // A filing already pulled is free and stays free: answered from the cache
    // before the key is even looked at, which is what makes it safe to refuse
    // a keyless request below without taking the read path down with it.
    const done = await cachedDebates(cik, accession);
    if (done !== null) {
      return Response.json({ result: done, cached: true, spend: await spendToday() });
    }

    // Before `company()` — the first network call in the handler — so a
    // request that cannot produce an answer fetches nothing at all.
    await assertCanSpend();

    const profile = await company(cik);
    const filing = findFiling(profile, accession);
    if (!filing) {
      // What the page offered is what the button may pull: an arbitrary
      // accession cannot be posted in to have this server fetch it.
      return Response.json(
        { error: "That filing is not in this company's recent index." },
        { status: 404 },
      );
    }
    if (!ANNUAL.has(filing.form)) {
      return Response.json(
        { error: `The debates are read from an annual report. ${filing.form} is not one.` },
        { status: 400 },
      );
    }

    const result = await debatesFor(cik, filing, profile.name);
    const spend = await spendToday();
    return Response.json({ result, cached: false, spend });
  } catch (error) {
    if (error instanceof AiUnavailable) {
      return Response.json({ error: error.message }, { status: 501 });
    }
    if (error instanceof AiBudgetExceeded) {
      return Response.json({ error: error.message }, { status: 429 });
    }
    const message = error instanceof Error ? error.message : "The pull failed.";
    console.error("debates:", message);
    return Response.json({ error: message }, { status: 502 });
  }
}
