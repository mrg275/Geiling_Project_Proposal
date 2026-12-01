/** The tickers this browser cares about, for filtering news.
 *
 *  Read straight from the keys the Portfolio import and the conviction flow
 *  write ("conviction-holdings", "conviction-user-convictions"), so the News
 *  page works whichever of those has landed. Only the tickers are read; share
 *  counts and costs are not touched. Runs in the browser.
 */

export interface Watch {
  /** Held tickers, from an imported book. */
  held: string[];
  /** Your own convictions and the tickers linked to each. */
  convictions: { id: string; short: string; tickers: string[] }[];
}

const TICKER = /^[A-Z][A-Z0-9.\-]{0,9}$/;
const clean = (list: unknown): string[] =>
  Array.isArray(list)
    ? [...new Set(list.map((t) => String(t).toUpperCase()).filter((t) => TICKER.test(t)))]
    : [];

export function readWatch(): Watch {
  const out: Watch = { held: [], convictions: [] };
  try {
    const book = JSON.parse(localStorage.getItem("conviction-holdings") ?? "null") as {
      holdings?: { ticker?: unknown }[];
    } | null;
    out.held = clean(book?.holdings?.map((h) => h?.ticker));
  } catch {
    // Unreadable: treat as nothing imported.
  }
  try {
    const list = JSON.parse(localStorage.getItem("conviction-user-convictions") ?? "null") as
      | { id?: unknown; short?: unknown; title?: unknown; tickers?: unknown }[]
      | null;
    out.convictions = (Array.isArray(list) ? list : [])
      .filter((c) => c && typeof c.id === "string")
      .map((c) => ({
        id: String(c.id),
        short: String(c.short ?? c.title ?? c.id).slice(0, 60),
        tickers: clean(c.tickers),
      }));
  } catch {
    // Unreadable: no convictions.
  }
  return out;
}
