import NewsFeed from "@/components/news/NewsFeed";
import { book } from "@/lib/data";

export const metadata = { title: "News" };

/** Real news for the book in this browser.
 *
 *  This page used to carry a second, invented "Reading list" under the live
 *  feed — the same idea twice, the lower half made up, and 10,744px of page on
 *  a desktop and 14,862px on a phone. The live feed covers it: Alpaca's
 *  articles and EDGAR filings for the tickers you actually hold, filterable by
 *  company. The sample half is gone rather than collapsed, because a reader
 *  scrolling past a fold of real stories into invented ones has no way to tell
 *  where the boundary was.
 *
 *  The one list on this page that is not the live feed is Saved, and it earns
 *  that by being yours rather than invented: a story is only there because you
 *  pressed Save, and what is shown is the copy of it written to this browser
 *  at that moment. Nothing about it is kept on the server.
 */
export default function NewsPage() {
  // With nothing imported the feed falls back to the sample book's tickers so
  // the page still demonstrates itself — and says so, on screen.
  const fallback = [...new Set(book.positions.map((p) => p.ticker))];

  return <NewsFeed fallback={fallback} />;
}
