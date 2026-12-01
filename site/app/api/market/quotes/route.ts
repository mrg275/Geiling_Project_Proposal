/** Quotes for a list of symbols, for the imported book.
 *
 *  Symbols only. The portfolio page sends the tickers it needs priced and
 *  nothing else: no share counts, no costs, no values. Those stay in the
 *  browser that imported them, so this route cannot leak a book it never sees.
 *
 *  Each symbol goes through the same selector as the security page — Alpaca
 *  when a key is set, the sample generator otherwise, cached five minutes —
 *  and its provenance comes back with it so the page can say where every price
 *  came from.
 */
import { quoteFor } from "@/lib/market";
import { edgarSymbol } from "@/lib/market/symbols";
import { resolve, titleCase } from "@/lib/sec/tickers";

const MAX = 40;
const SYMBOL = /^[A-Z][A-Z.\-]{0,9}$/;

export async function GET(request: Request) {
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

  const entries = await Promise.all(
    symbols.map(async (symbol) => {
      const [quote, name] = await Promise.all([
        quoteFor(symbol).then(
          (q) => ({ quote: q, error: q ? null : "No price for this symbol." }),
          (e: unknown) => {
            // The upstream message can name the provider, its endpoint or the
            // request it refused. It goes to the server log, not the browser.
            console.error(`quotes: ${symbol}:`, e instanceof Error ? e.message : e);
            return { quote: null, error: "The price source is unavailable. Try again shortly." };
          },
        ),
        resolve(symbol).then(
          (r) => (r?.name ? titleCase(r.name) : null),
          () => null,
        ),
      ]);
      return [symbol, { ...quote, name }] as const;
    }),
  );

  return Response.json(
    { quotes: Object.fromEntries(entries) },
    { headers: { "Cache-Control": "private, max-age=60" } },
  );
}
