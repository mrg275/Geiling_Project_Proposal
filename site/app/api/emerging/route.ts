/** Articles for one emerging-tech category.
 *
 *  POST only, and only from a button press. There is deliberately no GET that
 *  triggers a model call: a crawler, a prefetch or a double render must not be
 *  able to spend credits. This replaced a GET that read arXiv, which was free
 *  and so could be a GET; this one is not.
 *
 *  `peek: true` is the free half — it answers from the cache and returns null
 *  when today's pull has not been run, so selecting a category costs nothing
 *  and only the explicit "Pull" button spends.
 *
 *  Categories are the reader's own, kept in their browser, so the label and
 *  focus line arrive as untrusted text: capped here, and treated as subject
 *  matter rather than instructions in the prompt itself.
 */
import { AiBudgetExceeded, AiUnavailable, spendToday } from "@/lib/ai/openai";
import { articlesFor, cachedArticles } from "@/lib/ai/emerging";
import { MAX_FOCUS, MAX_LABEL } from "@/lib/local/categories";

/** Six pulls a minute per client, per process. A pull is a paid call behind a
 *  button; this is the backstop for a stuck finger, not the real ceiling —
 *  that is AI_DAILY_CALL_LIMIT, enforced server-side in lib/ai/openai.ts. */
const WINDOW_MS = 60_000;
const PER_WINDOW = 6;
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
  let body: { label?: unknown; focus?: unknown; peek?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const label = typeof body.label === "string" ? body.label.trim().slice(0, MAX_LABEL) : "";
  const focus = typeof body.focus === "string" ? body.focus.trim().slice(0, MAX_FOCUS) : "";
  const peek = body.peek === true;

  if (!label) {
    return Response.json({ error: "A category label is required." }, { status: 400 });
  }

  // A peek only reads the cache, so it is not rate-limited and cannot spend.
  if (peek) {
    try {
      const hit = await cachedArticles(label, focus);
      return Response.json({ result: hit, cached: hit !== null });
    } catch {
      return Response.json({ result: null, cached: false });
    }
  }

  const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(client)) {
    return Response.json({ error: "Too many pulls. Wait a minute." }, { status: 429 });
  }

  try {
    const result = await articlesFor(label, focus);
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
    console.error("emerging:", message);
    return Response.json({ error: message }, { status: 502 });
  }
}
