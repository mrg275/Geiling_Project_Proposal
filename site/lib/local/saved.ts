/** The news stories you kept, in this browser.
 *
 *  Same rule as holdings, convictions and the emerging-tech categories: there
 *  is no database by design, so what you keep stays on the device and nothing
 *  personal crosses the network.
 *
 *  What is different here is *what* gets stored. The obvious shape for a saved
 *  list is a set of article ids, resolved against the feed on load — and it is
 *  wrong. The feed is a rolling window: Alpaca's articles age out in days and
 *  the EDGAR filing list only reaches back 45 days. A list of ids would read
 *  back as a page that quietly empties itself over a week, with no way to tell
 *  a story you unsaved from one the window dropped. So a save keeps the whole
 *  story — headline, link, source, date, summary, tickers — and the Saved view
 *  renders from that copy alone. It never asks the feed anything.
 *
 *  Keeping the source alongside the story is not padding. Provenance is
 *  printed on every other number on this site, and a story read back a month
 *  later has more need of it than one still on the feed, not less.
 *
 *  Everything read back out of localStorage is treated as untrusted: another
 *  tab, an older version of this code or a hand-edited key could have written
 *  anything. Each entry is re-typed and re-capped on read, and a story whose
 *  link is not plain http(s) is dropped rather than rendered.
 *
 *  The functions here touch localStorage, so they run in the browser only.
 */

export interface SavedArticle {
  /** The feed's own id — "alpaca:<id>" or "sec:<accession>". Both are stable
   *  across refreshes, which is what makes "is this one saved?" answerable. */
  id: string;
  title: string;
  /** Validated http(s) only, normalised by URL. */
  url: string;
  /** Where it came from: "Benzinga via Alpaca", "SEC EDGAR". */
  source: string;
  kind: "article" | "filing";
  /** Published: ISO date or datetime, as the feed gave it. May be empty. */
  at: string;
  summary: string | null;
  tickers: string[];
  /** When you pressed Save, ISO. The list is held newest-first by this. */
  savedAt: string;
}

/** What a caller hands in. Deliberately structural rather than an import of
 *  `NewsItem`: the stored schema is this file's business and must not drift
 *  every time the wire type changes shape. */
export interface SavableArticle {
  id: string;
  title: string;
  url: string;
  source: string;
  kind: string;
  at: string;
  summary: string | null;
  tickers: string[];
}

const KEY = "conviction-saved-news";
export const SAVED_EVENT = "conviction-saved-news";

/** Caps. localStorage is about 5 MB for the whole origin, and this is one of
 *  five keys sharing it, so the arithmetic matters: the per-field limits below
 *  put a worst-case story at roughly 1.5 KB of JSON, so MAX_SAVED stories is
 *  about 150 KB — a few per cent of the budget, with the book, the convictions
 *  and the price cache all still fitting beside it. The count is also an
 *  editorial limit: this is a reading list, not an archive. */
export const MAX_SAVED = 100;
export const MAX_ID = 120;
export const MAX_TITLE = 200;
export const MAX_SUMMARY = 400;
export const MAX_URL = 500;
export const MAX_SOURCE = 60;
export const MAX_TICKERS = 8;

const TICKER = /^[A-Z][A-Z0-9.\-]{0,9}$/;

/** The one gate every link passes, on the way in and on the way out again.
 *
 *  A story's url comes from an upstream feed, so it is untrusted input that
 *  ends up in an href: `javascript:` and `data:` are the reason this exists,
 *  and React's escaping does not stop either of them. Anything that is not an
 *  absolute http(s) URL returns null and the caller renders no link.
 *
 *  An over-long url is rejected, never truncated — a cut URL is a different
 *  destination, and sending someone somewhere they did not ask for is worse
 *  than showing them no link at all.
 */
export function safeUrl(raw: unknown): string | null {
  const text = String(raw ?? "").trim();
  if (!text || text.length > MAX_URL) return null;
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

/** One stored entry, re-typed and re-capped. Null if it cannot be rendered:
 *  no id, no headline, or no usable link. */
function entry(raw: unknown): SavedArticle | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  const id = String(r.id ?? "").trim().slice(0, MAX_ID);
  const title = String(r.title ?? "").trim().slice(0, MAX_TITLE);
  const url = safeUrl(r.url);
  if (!id || !title || !url) return null;

  const summary = typeof r.summary === "string" && r.summary.trim();

  return {
    id,
    title,
    url,
    source: String(r.source ?? "").trim().slice(0, MAX_SOURCE) || "source not stated",
    kind: r.kind === "filing" ? "filing" : "article",
    at: typeof r.at === "string" ? r.at.slice(0, 40) : "",
    summary: summary ? summary.slice(0, MAX_SUMMARY) : null,
    tickers: Array.isArray(r.tickers)
      ? [
          ...new Set(
            r.tickers.map((t) => String(t).toUpperCase()).filter((t) => TICKER.test(t)),
          ),
        ].slice(0, MAX_TICKERS)
      : [],
    savedAt: typeof r.savedAt === "string" ? r.savedAt.slice(0, 40) : "",
  };
}

function read(): SavedArticle[] | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    const out: SavedArticle[] = [];
    const seen = new Set<string>();
    for (const item of parsed.slice(0, MAX_SAVED)) {
      const clean = entry(item);
      if (!clean || seen.has(clean.id)) continue;
      seen.add(clean.id);
      out.push(clean);
    }
    return out;
  } catch {
    return null;
  }
}

function write(list: SavedArticle[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    throw new Error("This browser blocked local storage, so the story could not be kept.");
  }
  // Same contract as the category list: anything showing saved stories re-reads
  // on this event, so a save in one place updates the page without a reload.
  window.dispatchEvent(new Event(SAVED_EVENT));
}

/** The stored list, newest save first. An empty list is a real answer. */
export function loadSaved(): SavedArticle[] {
  return read() ?? [];
}

export function isSaved(list: SavedArticle[], id: string): boolean {
  return list.some((a) => a.id === id);
}

/** Keep a story. Saving one that is already kept is a no-op, so a double
 *  press cannot duplicate it or move it up the list.
 *
 *  Throws at the cap rather than dropping the oldest story to make room: a
 *  list that silently forgets what you asked it to keep is the same failure as
 *  a list that empties when the feed rotates. The caller prints the message.
 */
export function saveArticle(article: SavableArticle): SavedArticle {
  const clean = entry({ ...article, savedAt: new Date().toISOString() });
  if (!clean) {
    throw new Error("That story has no usable headline or link, so it cannot be saved.");
  }
  const list = loadSaved();
  const already = list.find((a) => a.id === clean.id);
  if (already) return already;
  if (list.length >= MAX_SAVED) {
    throw new Error(
      `That is ${MAX_SAVED} saved stories, which is as many as this browser keeps. Unsave one first.`,
    );
  }
  write([clean, ...list]);
  return clean;
}

export function unsaveArticle(id: string) {
  write(loadSaved().filter((a) => a.id !== id));
}
