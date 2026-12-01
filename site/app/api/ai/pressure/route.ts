/** Follow-up questions for one conviction.
 *
 *  POST only, and only from a button press, like the other two model routes:
 *  no GET can spend credits. The body carries the conviction sentence and
 *  nothing else — not the holdings, not the position size, not the answers.
 *  Those never leave the browser, and the form says so above the button.
 */
import { AiBudgetExceeded, AiUnavailable, spendToday } from "@/lib/ai/openai";
import { pressureTest } from "@/lib/ai/pressure";

/** A conviction is a sentence. Anything longer is a pasted document, which is
 *  both a worse question-generator and a bigger bill. */
const MAX_CLAIM = 600;

/** Ten a minute per client, per process — a backstop for a stuck button. The
 *  real ceiling is AI_DAILY_CALL_LIMIT, enforced in lib/ai/openai.ts. */
const WINDOW_MS = 60_000;
const PER_WINDOW = 10;
const hits = new Map<string, number[]>();

function limited(client: string): boolean {
  const now = Date.now();
  const recent = (hits.get(client) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(client, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > PER_WINDOW;
}

export async function POST(request: Request) {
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

  const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(client)) {
    return Response.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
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
