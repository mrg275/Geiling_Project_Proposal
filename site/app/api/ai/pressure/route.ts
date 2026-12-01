/** Follow-up questions for one conviction.
 *
 *  POST only, and only from a button press, like the other two model routes:
 *  no GET can spend credits. The body carries the conviction sentence and
 *  nothing else — not the holdings, not the position size, not the answers.
 *  Those never leave the browser, and the form says so above the button.
 */
import { AiBudgetExceeded, AiUnavailable, spendToday } from "@/lib/ai/openai";
import { rejectCrossSite, rejectRateLimited } from "@/lib/ai/gate";
import { pressureTest } from "@/lib/ai/pressure";

/** A conviction is a sentence. Anything longer is a pasted document, which is
 *  both a worse question-generator and a bigger bill. */
const MAX_CLAIM = 600;

export async function POST(request: Request) {
  const notOurs = rejectCrossSite(request);
  if (notOurs) return notOurs;

  /* Ten a minute per caller — a backstop for a stuck button, not the real
   * ceiling, which is the reservation in lib/ai/openai.ts. The limiter itself
   * now lives in lib/ai/gate.ts: this route and the emerging one had a local
   * copy each, both of them keyed on the first entry of `x-forwarded-for`,
   * which is the one value in that header the caller writes. Rotating it
   * through fourteen made-up addresses got fourteen pulls through a limit of
   * ten. One shared helper, so there is one place to be wrong. */
  const tooMany = rejectRateLimited(request, {
    bucket: "pressure",
    perWindow: 10,
    message: "Too many requests. Wait a minute.",
  });
  if (tooMany) return tooMany;

  let body: { claim?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const claim = typeof body.claim === "string" ? body.claim.trim().slice(0, MAX_CLAIM) : "";
  if (claim.length < 12) {
    return Response.json(
      { error: "Write the conviction as a sentence first — there is nothing to argue with yet." },
      { status: 400 },
    );
  }

  try {
    const result = await pressureTest(claim);
    const spend = await spendToday();
    return Response.json({ result, spend });
  } catch (error) {
    if (error instanceof AiUnavailable) {
      return Response.json({ error: error.message }, { status: 501 });
    }
    if (error instanceof AiBudgetExceeded) {
      return Response.json({ error: error.message }, { status: 429 });
    }
    const message = error instanceof Error ? error.message : "The questions could not be written.";
    console.error("pressure:", message);
    return Response.json({ error: message }, { status: 502 });
  }
}
