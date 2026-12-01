"use client";

import { useEffect, useMemo, useState } from "react";
import { readWatch, type Watch } from "@/lib/local/watchlist";
import type { NewsItem, NewsResult } from "@/lib/news";

const MAX = 25;

const when = (iso: string) => {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

/** News for what you hold and what you believe, filtered in the browser.
 *
 *  The tickers come from this browser's imported book and your own
 *  convictions. With neither, it reads the sample book's tickers and says so,
 *  so the page still demonstrates the feed with no personal data. */
export default function NewsFeed({ fallback }: { fallback: string[] }) {
  const [watch, setWatch] = useState<Watch | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [result, setResult] = useState<NewsResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setWatch(readWatch());
  }, []);

  const own = useMemo(
    () => (watch ? [...new Set([...watch.held, ...watch.convictions.flatMap((c) => c.tickers)])] : []),
    [watch],
  );
  const usingSample = watch !== null && own.length === 0;
  const tickers = (usingSample ? fallback : own).slice(0, MAX);

  useEffect(() => {
    if (!watch || tickers.length === 0) return;
    let live = true;
    setResult(null);
    setError(null);
    fetch(`/api/news?symbols=${encodeURIComponent(tickers.join(","))}`)
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as NewsResult & { error?: string };
        if (!res.ok) throw new Error(body.error ?? `News failed (${res.status}).`);
        if (live) setResult(body);
      })
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : "News failed."));
    return () => {
      live = false;
    };
    // The ticker list is derived from `watch`, which is read once.
  }, [watch]);

  const active =
    filter === "held"
      ? new Set(watch?.held ?? [])
      : filter.startsWith("c:")
        ? new Set(watch?.convictions.find((c) => `c:${c.id}` === filter)?.tickers ?? [])
        : null;
  const items: NewsItem[] = (result?.items ?? []).filter(
    (i) => !active || i.tickers.some((t) => active.has(t)),
  );

  return (
    <section className="pane" style={{ marginBottom: 16 }}>
      <header>
        <h2>Your news</h2>
        <span className="hint">
          {usingSample ? "sample book's tickers" : `${tickers.length} ticker${tickers.length === 1 ? "" : "s"} you follow`}
        </span>
      </header>

      <div className="pad">
        {usingSample && (
          <p className="fine" style={{ marginBottom: 10 }}>
            <span className="pill">sample tickers</span> Nothing imported and no convictions of your
            own in this browser, so this reads the sample book&rsquo;s tickers. The items themselves
            are real.
          </p>
        )}
        {watch && !usingSample && (
          <nav className="filters" aria-label="Filter news">
            <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
              Everything
            </button>
            {watch.held.length > 0 && (
              <button type="button" aria-pressed={filter === "held"} onClick={() => setFilter("held")}>
                Held
              </button>
            )}
            {watch.convictions
              .filter((c) => c.tickers.length > 0)
              .map((c) => (
                <button
                  type="button"
                  key={c.id}
                  aria-pressed={filter === `c:${c.id}`}
                  onClick={() => setFilter(`c:${c.id}`)}
                >
                  {c.short}
                </button>
              ))}
          </nav>
        )}
      </div>

      {!watch || (!result && !error) ? (
        <div className="art">
          <p className="fine">Reading filings and articles for {tickers.join(", ") || "your tickers"}…</p>
        </div>
      ) : error ? (
        <div className="art">
          <p className="fine" role="alert">
            {error}
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="art">
          <p className="fine">Nothing in the window for these tickers.</p>
        </div>
      ) : (
        items.map((a) => (
          <article className="art" key={a.id}>
            <div className="src">
              <span>{a.source}</span>
              <span>{when(a.at)}</span>
              <span>{a.kind === "filing" ? "filing" : "article"}</span>
              <span>{a.tickers.slice(0, 4).join(", ")}</span>
            </div>
            <h3>
              <a href={a.url} target="_blank" rel="noopener noreferrer">
                {a.title}
              </a>
            </h3>
            {a.summary && <p className="why">{a.summary}</p>}
          </article>
        ))
      )}

      {result && (
        <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
          {result.notes.map((n) => (
            <p className="fine" key={n}>
              {n}
            </p>
          ))}
          <p className="fine">Only ticker symbols are sent to the server to fetch this.</p>
        </div>
      )}
    </section>
  );
}
