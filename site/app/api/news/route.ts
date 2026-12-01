/** News for the tickers the page asks about.
 *
 *  Symbols only, like the quotes route: the browser sends the tickers it wants
 *  news for and nothing about how much of each it holds. Validated, capped at
 *  25, cached behind `lib/news.ts`, and rate-limited per client so a reload
 *  loop cannot spend the EDGAR or Alpaca budget.
 */
import { edgarSymbol } from "@/lib/market/symbols";
import { NEWS_CACHE_SECONDS, newsFor } from "@/lib/news";

const MAX = 25;
const SYMBOL = /^[A-Z][A-Z.\-]{0,9}$/;

/** Twenty requests a minute per client, per process. Enough for a person
 *  clicking filters; not enough for a loop. */
const WINDOW_MS = 60_000;
const PER_WINDOW = 20;
const hits = new Map<string, number[]>();

function limited(client: string): boolean {
  const now = Date.now();
  const recent = (hits.get(client) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(client, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > PER_WINDOW;
}

export async function GET(request: Request) {
  const client = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(client)) {
    return Response.json({ error: "Too many news requests. Wait a minute." }, { status: 429 });
  }

  const raw = new URL(request.url).searchParams.get("symbols") ?? "";
  const symbols = [...new Set(raw.split(",").map((s) => edgarSymbol(s)).filter(Boolean))];
  if (symbols.length === 0) {
    return Response.json({ error: "Pass symbols=AAPL,MSFT." }, { status: 400 });
  }
  if (symbols.length > MAX) {
    return Response.json({ error: `At most ${MAX} symbols per request.` }, { status: 400 });
  }
  const bad = symbols.filter((s) => !SYMBOL.test(s));
  if (bad.length) {
    return Response.json({ error: `Not a symbol: ${bad.slice(0, 3).join(", ")}` }, { status: 400 });
  }

  const result = await newsFor(symbols);
  return Response.json(result, {
    headers: { "Cache-Control": `private, max-age=${NEWS_CACHE_SECONDS}` },
  });
}
