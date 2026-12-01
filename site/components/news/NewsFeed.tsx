"use client";

import { useEffect, useMemo, useState } from "react";
import { readWatch, type Watch } from "@/lib/local/watchlist";
import {
  MAX_SAVED,
  SAVED_EVENT,
  loadSaved,
  safeUrl,
  saveArticle,
  unsaveArticle,
  type SavedArticle,
} from "@/lib/local/saved";
import type { NewsItem, NewsResult } from "@/lib/news";

const MAX = 25;

const when = (iso: string) => {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

/** The fields a story needs to be rendered, whichever side it came from.
 *  Both a live `NewsItem` and a stored `SavedArticle` satisfy it, so the feed
 *  and the Saved view share one piece of markup instead of two that drift. */
type Story = {
  id: string;
  source: string;
  kind: string;
  title: string;
  summary: string | null;
  url: string;
  at: string;
  tickers: string[];
};

/** News for what you hold and what you believe, filtered in the browser.
 *
 *  The tickers come from this browser's imported book and your own
 *  convictions. With neither, it reads the sample book's tickers and says so,
 *  so the page still demonstrates the feed with no personal data.
 *
 *  Two filters, which compose: a group (everything / one conviction) and a
 *  single company picked from the book. The company list is the book itself,
 *  so "what has been written about this holding" is one choice rather than a
 *  scan down a feed of everything.
 *
 *  Saved sits in the same row as a third group, so keeping a story and reading
 *  it back are the same interaction as every other filter here. It is not
 *  really a filter, though, and the difference is the point: the feed is a
 *  rolling window, so the Saved view renders from the copy of each story that
 *  was written to this browser when you pressed Save, not from whatever the
 *  feed is carrying today. It is therefore the one view that still works when
 *  the feed is down — so it is drawn outside the loading and error gates
 *  below, and carries its own provenance line rather than the feed's.
 */
export default function NewsFeed({ fallback }: { fallback: string[] }) {
  const [watch, setWatch] = useState<Watch | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [company, setCompany] = useState<string>("all");
  const [result, setResult] = useState<NewsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedArticle[]>([]);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setWatch(readWatch());
  }, []);

  // Read once, then on every write — from this component, from another tab, or
  // from anything else that touches the key.
  useEffect(() => {
    const read = () => setSaved(loadSaved());
    read();
    window.addEventListener(SAVED_EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(SAVED_EVENT, read);
      window.removeEventListener("storage", read);
    };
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

  const showingSaved = filter === "saved";

  const group = filter.startsWith("c:")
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

  const savedIds = useMemo(() => new Set(saved.map((a) => a.id)), [saved]);

  function toggleSave(story: Story) {
    try {
      if (savedIds.has(story.id)) unsaveArticle(story.id);
      else saveArticle(story);
      setSaveError(null);
    } catch (e: unknown) {
      setSaveError(e instanceof Error ? e.message : "That story could not be saved.");
    }
  }

  /** One story, from the feed or from the saved copy. */
  function render(story: Story) {
    const isSaved = savedIds.has(story.id);
    // Re-checked here as well as on the way into storage: the live feed has
    // not been through that gate, and an href is the one place where a string
    // from someone else's server becomes something a click obeys.
    const href = safeUrl(story.url);
    return (
      <article className="art" key={story.id}>
        <div className="src">
          <span>{story.source}</span>
          {story.at && <span>{when(story.at)}</span>}
          <span>{story.kind === "filing" ? "filing" : "article"}</span>
          {story.tickers.length > 0 && <span>{story.tickers.slice(0, 4).join(", ")}</span>}
          {href ? (
            <button
              type="button"
              className="save"
              aria-pressed={isSaved}
              aria-label={`${isSaved ? "Unsave" : "Save"}: ${story.title}`}
              onClick={() => toggleSave(story)}
            >
              {isSaved ? "Saved" : "Save"}
            </button>
          ) : (
            <span className="save-none">no usable link</span>
          )}
        </div>
        <h3>
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {story.title}
            </a>
          ) : (
            story.title
          )}
        </h3>
        {story.summary && <p className="why">{story.summary}</p>}
      </article>
    );
  }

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
            {/* The book's companies do not describe the saved list — a story
                kept last month can name a ticker that has since left the book —
                so the picker is not offered against it. */}
            {!showingSaved && (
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
            )}

            {/* Everything and Saved show whichever book is in play. The
                conviction buttons list nothing in the sample case by
                definition, since sample means no conviction has a ticker. */}
            <nav className="filters" aria-label="Filter news">
              <button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
                Everything
              </button>
              <button
                type="button"
                aria-pressed={showingSaved}
                onClick={() => setFilter("saved")}
              >
                Saved{saved.length > 0 ? ` — ${saved.length}` : ""}
              </button>
              {!usingSample &&
                watch.convictions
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
          </div>
        )}

        {saveError && (
          <p className="fine" role="alert" style={{ marginTop: 10 }}>
            {saveError}
          </p>
        )}
      </div>

      {showingSaved ? (
        saved.length === 0 ? (
          <div className="art">
            <p className="fine">
              Nothing saved yet. Press Save on a story and the whole of it is written to this
              browser — headline, link, source and summary — so it is still here to read after
              the feed has moved on.
            </p>
          </div>
        ) : (
          saved.map(render)
        )
      ) : !watch || (!result && !error) ? (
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
        items.map(render)
      )}

      {showingSaved ? (
        <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
          <p className="fine">
            {saved.length} of {MAX_SAVED} saved, kept in this browser only — not on the server,
            and not in another browser. Each story is the copy taken when you saved it, with the
            source it came from; the feed above is not consulted, so this list reads the same
            whether or not the feed loaded.
          </p>
        </div>
      ) : (
        result && (
          <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
            {result.notes.map((n) => (
              <p className="fine" key={n}>
                {n}
              </p>
            ))}
          </div>
        )
      )}
    </section>
  );
}
