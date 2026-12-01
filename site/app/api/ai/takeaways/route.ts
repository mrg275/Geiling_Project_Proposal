import { cachedTakeaways, takeawaysFor } from "@/lib/ai/takeaways";
import { AiBudgetExceeded, AiUnavailable, assertCanSpend, spendToday } from "@/lib/ai/openai";
import { rejectCrossSite, rejectRateLimited } from "@/lib/ai/gate";
import { company, findFiling } from "@/lib/sec/submissions";
import { padCik } from "@/lib/sec/client";

/** Pull the takeaways for one filing.
 *
 *  POST only, and only from a button press. There is deliberately no GET that
 *  triggers a model call: a crawler, a prefetch or a double render must not be
 *  able to spend credits. The page reads the cache directly on the server, so
 *  an already-pulled filing costs nothing to display.
 *
 *  The order of the checks below is the expensive part of this file, and it is
 *  deliberate. Nothing that costs anything — a network fetch, a model call —
 *  happens until everything that is free has passed:
 *
 *    1. Is this request from this app at all?       (headers only)
 *    2. Has this caller had its minute's worth?     (memory only)
 *    3. Is the body a valid cik and accession?      (no I/O)
 *    4. Has this filing already been paid for?      (cache only)
 *    5. Is there a key, and budget left?            (cache only)
 *    6. ... only now: EDGAR, and the model.
 *
 *  Step 5 used to happen inside the model call, which is to say after the
 *  whole 10-K had been downloaded. See the note in lib/ai/takeaways.ts.
 */
export async function POST(request: Request) {
  const notOurs = rejectCrossSite(request);
  if (notOurs) return notOurs;

  const tooMany = rejectRateLimited(request, {
    bucket: "takeaways",
    perWindow: 10,
    message: "Too many requests. Wait a minute.",
  });
  if (tooMany) return tooMany;

  let body: { cik?: string; accession?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const cik = body.cik ? padCik(body.cik) : "";
  const accession = (body.accession ?? "").trim();
  if (!/^\d{10}$/.test(cik) || !/^\d{10}-\d{2}-\d{6}$/.test(accession)) {
    return Response.json({ error: "A valid cik and accession are required." }, { status: 400 });
  }

  try {
    // A filing already pulled is free and stays free: answered from the cache
    // before the key is even looked at, which is what makes it safe to refuse
    // a keyless request further down without taking the read path with it.
    const done = await cachedTakeaways(cik, accession);
    if (done !== null) return Response.json({ ...done, spend: await spendToday() });

    // Before `company()` — the first network call in the handler — so a
    // request that cannot produce an answer fetches nothing at all.
    await assertCanSpend();

    const profile = await company(cik);
    const filing = findFiling(profile, accession);
    if (!filing) {
      return Response.json(
        { error: "That filing is not in this company's recent index." },
        { status: 404 },
      );
    }

    const result = await takeawaysFor(cik, filing, profile.name);
    const spend = await spendToday();
    return Response.json({ ...result, spend });
  } catch (error) {
    if (error instanceof AiUnavailable) {
      return Response.json({ error: error.message }, { status: 501 });
    }
    if (error instanceof AiBudgetExceeded) {
      return Response.json({ error: error.message }, { status: 429 });
    }
    const message = error instanceof Error ? error.message : "The pull failed.";
    return Response.json({ error: message }, { status: 502 });
  }
}
