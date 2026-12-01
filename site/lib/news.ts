/** News for a set of tickers, from two free sources that say who they are.
 *
 *  1. **Alpaca news**, when the market-data key is set. The same key as the
 *     prices, no extra service. Articles carry their own source and author.
 *  2. **SEC EDGAR filings**, always. 8-Ks, 10-Qs, 10-Ks and the like, straight
 *     from the submissions endpoint the security page already uses. A filing
 *     is the primary source a news story is written from, and it needs no key.
 *
 *  Both are cached, so a page view costs nothing once warm: Alpaca for fifteen
 *  minutes per symbol set, EDGAR through the six-hour submissions cache. A
 *  source that fails is reported in `notes`, never dropped silently.
 */
import { HOUR, cached } from "@/lib/cache";
import { alpacaNews, hasAlpacaKeys } from "@/lib/market/alpaca";
import { company, type Filing } from "@/lib/sec/submissions";
import { resolve } from "@/lib/sec/tickers";

export interface NewsItem {
  id: string;
  /** "Benzinga via Alpaca", "SEC EDGAR". */
  source: string;
  kind: "article" | "filing";
  title: string;
  summary: string | null;
  url: string;
  /** ISO date or datetime. */
  at: string;
  tickers: string[];
}

export interface NewsResult {
  items: NewsItem[];
  /** One line per source that answered or failed, printed under the list. */
  notes: string[];
}

/** Filing forms worth reading as news. Insider Form 4s are left out: there
 *  are dozens a month per large company and they drown everything else. */
const NEWS_FORMS = new Set(["8-K", "10-K", "10-Q", "6-K", "20-F", "40-F", "DEF 14A", "S-1", "SC 13D", "SC 13D/A"]);

/** Days of filings to show. */
const FILING_WINDOW_DAYS = 45;

/** 8-K item codes, the reason a company filed. */
const ITEMS: Record<string, string> = {
  "1.01": "Material agreement",
  "1.02": "Agreement terminated",
  "2.01": "Acquisition or disposal completed",
  "2.02": "Results of operations",
  "2.03": "New financial obligation",
  "2.05": "Exit or restructuring costs",
  "2.06": "Impairment",
  "3.01": "Listing notice",
  "4.01": "Auditor change",
  "5.02": "Director or officer change",
  "5.03": "Charter or bylaw amendment",
  "5.07": "Shareholder vote results",
  "7.01": "Regulation FD disclosure",
  "8.01": "Other events",
};

const FORM_LABEL: Record<string, string> = {
  "10-K": "Annual report",
  "10-Q": "Quarterly report",
  "20-F": "Annual report (foreign issuer)",
  "40-F": "Annual report (Canadian issuer)",
  "6-K": "Report of foreign issuer",
  "DEF 14A": "Proxy statement",
  "S-1": "Registration statement",
  "SC 13D": "Stake above 5% disclosed",
  "SC 13D/A": "Stake above 5% amended",
};

export function filingTitle(f: Filing, ticker: string): string {
  if (f.form === "8-K") {
    const reasons = (f.items ?? "")
      .split(",")
      .map((i) => ITEMS[i.trim()])
      .filter(Boolean);
    return `${ticker} 8-K: ${reasons.length ? reasons.join("; ") : "current report"}`;
  }
  const label = FORM_LABEL[f.form] ?? f.form;
  return `${ticker} ${f.form}: ${label}${f.period ? `, period ending ${f.period}` : ""}`;
}

export function recentFilings(filings: Filing[], ticker: string, now = Date.now()): NewsItem[] {
  const cutoff = new Date(now - FILING_WINDOW_DAYS * 86_400_000).toISOString().slice(0, 10);
  return filings
    .filter((f) => NEWS_FORMS.has(f.form) && f.filed >= cutoff)
    .slice(0, 6)
    .map((f) => ({
      id: `sec:${f.accession}`,
      source: "SEC EDGAR",
      kind: "filing" as const,
      title: filingTitle(f, ticker),
      summary: null,
      url: f.indexUrl,
      at: f.filed,
      tickers: [ticker],
    }));
}

/** Alpaca's article, in this file's shape. Summaries come back with HTML
 *  entities and occasionally tags; those are stripped, never rendered. */
export function fromAlpaca(a: {
  id: number;
  headline: string;
  summary: string;
  url: string;
  created_at: string;
  symbols: string[];
  source: string;
  author: string;
}): NewsItem {
  const clean = (s: string) =>
    s
      .replace(/<[^>]*>/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/\s+/g, " ")
      .trim();
  const source = a.source ? a.source.charAt(0).toUpperCase() + a.source.slice(1) : "Alpaca";
  return {
    id: `alpaca:${a.id}`,
    source: `${source} via Alpaca${a.author ? `, ${clean(a.author)}` : ""}`,
    kind: "article",
    title: clean(a.headline),
    summary: a.summary ? clean(a.summary).slice(0, 400) : null,
    url: a.url,
    at: a.created_at,
    tickers: a.symbols ?? [],
  };
}

export async function newsFor(symbols: string[]): Promise<NewsResult> {
  const notes: string[] = [];
  const items: NewsItem[] = [];
  const key = [...symbols].sort().join(",");

  let articles: Promise<NewsItem[]>;
  if (hasAlpacaKeys()) {
    articles = cached(`news:alpaca:v1:${key}`, 15 * 60, async () =>
      (await alpacaNews(symbols)).map(fromAlpaca),
    ).then(
      (list) => {
        notes.push(`Articles: Alpaca news, ${list.length} in the latest 50 for these tickers.`);
        return list;
      },
      (e: unknown) => {
        notes.push(`Articles unavailable: ${e instanceof Error ? e.message : "Alpaca news failed."}`);
        return [];
      },
    );
  } else {
    notes.push("Articles: none. Alpaca news needs the market-data key, which is not set.");
    articles = Promise.resolve([]);
  }

  let failed = 0;
  const filings = Promise.all(
    symbols.map(async (ticker) => {
      try {
        const r = await resolve(ticker);
        if (!r) return [];
        const c = await company(r.cik);
        return recentFilings(c.recent, ticker);
      } catch {
        failed += 1;
        return [];
      }
    }),
  ).then((lists) => {
    const flat = lists.flat();
    notes.push(
      `Filings: SEC EDGAR, last ${FILING_WINDOW_DAYS} days, ${flat.length} found` +
        (failed ? `; ${failed} ticker${failed === 1 ? "" : "s"} could not be read from EDGAR.` : "."),
    );
    return flat;
  });

  const [a, f] = await Promise.all([articles, filings]);
  items.push(...a, ...f);
  items.sort((x, y) => y.at.localeCompare(x.at));
  return { items: items.slice(0, 80), notes };
}

export const NEWS_CACHE_SECONDS = HOUR / 4;
