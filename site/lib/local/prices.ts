/** Browser-side reads of the price routes. Symbols go out; nothing about the
 *  book does. */
import type { PriceHistory, Provenance, RangeId } from "@/lib/market/types";

export interface QuoteRow {
  quote: {
    price: number;
    dayPct: number;
    prevClose: number;
    at: string;
    provenance: Provenance;
  } | null;
  error: string | null;
  name: string | null;
}

export async function fetchQuotes(tickers: string[]): Promise<Record<string, QuoteRow>> {
  const out: Record<string, QuoteRow> = {};
  // The route takes 40 at a time.
  for (let i = 0; i < tickers.length; i += 40) {
    const chunk = tickers.slice(i, i + 40);
    const res = await fetch(`/api/market/quotes?symbols=${encodeURIComponent(chunk.join(","))}`);
    const body = (await res.json().catch(() => ({}))) as {
      quotes?: Record<string, QuoteRow>;
      error?: string;
    };
    if (!res.ok || !body.quotes) throw new Error(body.error ?? `Prices failed (${res.status}).`);
    Object.assign(out, body.quotes);
  }
  return out;
}

export async function fetchHistory(ticker: string, range: RangeId): Promise<PriceHistory | null> {
  const res = await fetch(
    `/api/market/history?symbol=${encodeURIComponent(ticker)}&range=${range}`,
  );
  if (!res.ok) return null;
  return (await res.json()) as PriceHistory;
}

/** Run `fn` over `items` a few at a time, so a 30-name book does not fire 30
 *  requests at once against a 200-a-minute plan. */
export async function mapLimited<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/** One line naming where a set of prices came from. */
export function describeSources(provenances: (Provenance | null)[], fromFile: number, unpriced: number): string {
  const parts: string[] = [];
  const alpaca = provenances.filter((p) => p?.source === "alpaca") as Provenance[];
  const sample = provenances.filter((p) => p?.source === "sample").length;
  if (alpaca.length) {
    const delayed = alpaca.some((p) => p.delayed);
    const iex = alpaca.some((p) => p.feed === "iex");
    parts.push(`Alpaca${iex ? " (IEX)" : ""}${delayed ? ", 15 minutes delayed" : ""}`);
  }
  if (sample) parts.push(`${sample} at sample prices, no market-data key`);
  if (fromFile) parts.push(`${fromFile} at the price in your CSV`);
  if (unpriced) parts.push(`${unpriced} unpriced`);
  return parts.join(" · ") || "No prices yet";
}
