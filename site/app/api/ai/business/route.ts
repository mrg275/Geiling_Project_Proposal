import { businessFor, cachedBusiness } from "@/lib/ai/business";
import { AiBudgetExceeded, AiUnavailable, assertCanSpend, spendToday } from "@/lib/ai/openai";
import { rejectCrossSite, rejectRateLimited } from "@/lib/ai/gate";
import { company, findFiling } from "@/lib/sec/submissions";
import { padCik } from "@/lib/sec/client";

/** Read how a company makes money out of its 10-K.
 *
 *  POST only, like every paid route here. There is deliberately no GET that
 *  triggers a model call: a crawler, a prefetch or a double render must not be
 *  able to spend credits. The page reads the cache directly on the server, so a
 *  company already pulled costs nothing to display.
 *
 *  Same ordering as the takeaways route, for the same reason: cross-site check,
 *  rate limit, body validation, cache, key and budget — and only then EDGAR and
 *  the model. Nothing that costs money or bandwidth runs until every free check
 *  has passed.
 */
export async function POST(request: Request) {
  const notOurs = rejectCrossSite(request);
  if (notOurs) return notOurs;

  const tooMany = rejectRateLimited(request, {
    bucket: "business",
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
    // Already paid for: free, and answerable with no key configured.
    const done = await cachedBusiness(cik, accession);
    if (done !== null) return Response.json({ ...done, spend: await spendToday() });

    // Before the first network call, so a keyless or out-of-budget request
    // cannot make this server fetch an EDGAR document.
    await assertCanSpend();

    const profile = await company(cik);
    const filing = findFiling(profile, accession);
    if (!filing) {
      return Response.json(
        { error: "That filing is not in this company's recent index." },
        { status: 404 },
      );
    }

    const result = await businessFor(cik, filing, profile.name);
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
