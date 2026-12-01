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
import { rejectCrossSite, rejectRateLimited } from "@/lib/ai/gate";
import { articlesFor, cachedArticles } from "@/lib/ai/emerging";
import { MAX_FOCUS, MAX_LABEL } from "@/lib/local/categories";

export async function POST(request: Request) {
  // Both branches below, the free one included. A cross-site page has no
  // business reading this server's cache either.
  const notOurs = rejectCrossSite(request);
  if (notOurs) return notOurs;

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

  /* Six pulls a minute per caller. A pull is a paid call behind a button; this
   * is the backstop for a stuck finger, not the real ceiling — that is the
   * reservation in lib/ai/openai.ts. The limiter is shared with the other paid
   * routes now (lib/ai/gate.ts), which is also where the note on why it no
   * longer trusts the first entry of `x-forwarded-for` lives.
   *
   * Below the peek branch on purpose: selecting a category peeks, and reading
   * the cache is free. Limiting that would break switching between seven
   * categories in a minute for no saving at all. */
  const tooMany = rejectRateLimited(request, {
    bucket: "emerging",
    perWindow: 6,
    message: "Too many pulls. Wait a minute.",
  });
  if (tooMany) return tooMany;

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
