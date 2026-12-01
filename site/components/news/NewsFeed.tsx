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
 *  so the page still demonstrates the feed with no personal data.
 *
 *  Two filters, which compose: a group (everything / held / one conviction)
 *  and a single company picked from the book. The company list is the book
 *  itself, so "what has been written about this holding" is one choice rather
 *  than a scan down a feed of everything.
 */
export default function NewsFeed({ fallback }: { fallback: string[] }) {
  const [watch, setWatch] = useState<Watch | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [company, setCompany] = useState<string>("all");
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
  const tickers = useMemo(
    () => (usingSample ? fallback : own).slice(0, MAX),
    [usingSample, fallback, own],
  );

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

  const group =
    filter === "held"
      ? new Set(watch?.held ?? [])
      : filter.startsWith("c:")
        ? new Set(watch?.convictions.find((c) => `c:${c.id}` === filter)?.tickers ?? [])
        : null;

  const all: NewsItem[] = result?.items ?? [];

  // How many stories mention each holding, so the picker says which names have
  // anything to read before you choose one.
  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const item of all) {
      for (const t of item.tickers) {
        if (tickers.includes(t)) out[t] = (out[t] ?? 0) + 1;
      }
    }
    return out;
  }, [all, tickers]);

  const items = all.filter((i) => {
    if (group && !i.tickers.some((t) => group.has(t))) return false;
    if (company !== "all" && !i.tickers.includes(company)) return false;
    return true;
  });

  // Highest-traffic names first; the rest still listed, marked as having none.
  const options = [...tickers].sort(
    (a, b) => (counts[b] ?? 0) - (counts[a] ?? 0) || a.localeCompare(b),
  );

  return (
    <section className="pane" style={{ marginBottom: 16 }}>
      <header>
        <h2>Your news</h2>
        <span className="hint">
          {usingSample ? "" : `${tickers.length} ticker${tickers.length === 1 ? "" : "s"}`}
        </span>
      </header>

      <div className="pad">
        {usingSample && (
          <p className="fine" style={{ marginBottom: 10 }}>
            <span className="pill">sample tickers</span> Import a book on{" "}
            <a href="/portfolio">Portfolio</a> to read news for your own holdings.
          </p>
        )}

        {watch && tickers.length > 0 && (
          <div className="newsbar">
            <label className="pick">
              <span>Company</span>
              <select value={company} onChange={(e) => setCompany(e.target.value)}>
                <option value="all">All {options.length} companies</option>
                {options.map((t) => (
                  <option key={t} value={t}>
                    {t}
                    {counts[t] ? ` — ${counts[t]}` : " — none"}
                  </option>
                ))}
              </select>
            </label>

            {!usingSample && (
              <nav className="filters" aria-label="Filter news">
                <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
                  Everything
                </button>
                {watch.held.length > 0 && (
                  <button
                    type="button"
                    aria-pressed={filter === "held"}
                    onClick={() => setFilter("held")}
                  >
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
        )}
      </div>

      {!watch || (!result && !error) ? (
        <div className="art">
          <p className="fine">Loading…</p>
        </div>
      ) : error ? (
        <div className="art">
          <p className="fine" role="alert">
            {error}
          </p>
        </div>
      ) : items.length === 0 ? (
        <div className="art">
          <p className="fine">
            {all.length === 0
              ? "Nothing in the window for these tickers."
              : company !== "all"
                ? `Nothing in the window mentions ${company}.`
                : "Nothing in the window matches that filter."}
          </p>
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
        </div>
      )}
    </section>
  );
}
