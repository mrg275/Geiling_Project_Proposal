"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CATEGORIES_EVENT,
  MAX_FOCUS,
  MAX_LABEL,
  addCategory,
  loadCategories,
  removeCategory,
  resetCategories,
  type Category,
} from "@/lib/local/categories";
import type { ArticlesResult } from "@/lib/ai/emerging";

const date = (iso: string) => {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

type State =
  | { kind: "idle" }
  | { kind: "peeking" }
  | { kind: "ready"; result: ArticlesResult; fresh: boolean }
  | { kind: "pulling" }
  | { kind: "error"; message: string };

/** Recent, readable coverage of whatever you have told it to watch.
 *
 *  Two deliberate frictions. Selecting a category only reads the cache, so
 *  moving around the page is free; the model runs when you press Pull, which
 *  is the same bargain the filings takeaways make on a security page. And the
 *  categories are yours — kept in this browser, added and removed here — so
 *  the page is not a fixed set of someone else's interests.
 */
export default function ArticleFeed() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [active, setActive] = useState<string>("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const [managing, setManaging] = useState(false);
  const [label, setLabel] = useState("");
  const [focus, setFocus] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const read = () => setCategories(loadCategories());
    read();
    window.addEventListener(CATEGORIES_EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(CATEGORIES_EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);

  // Keep a valid selection as the list changes underneath it.
  useEffect(() => {
    if (!categories) return;
    if (categories.length === 0) {
      setActive("");
      return;
    }
    if (!categories.some((c) => c.id === active)) setActive(categories[0].id);
  }, [categories, active]);

  const current = categories?.find((c) => c.id === active) ?? null;

  /** Free: today's pull if it has already been run, nothing otherwise. */
  const peek = useCallback(async (category: Category) => {
    setState({ kind: "peeking" });
    try {
      const res = await fetch("/api/emerging", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ label: category.label, focus: category.focus, peek: true }),
      });
      const body = (await res.json()) as { result: ArticlesResult | null };
      setState(
        body.result
          ? { kind: "ready", result: body.result, fresh: false }
          : { kind: "idle" },
      );
    } catch {
      setState({ kind: "idle" });
    }
  }, []);

  useEffect(() => {
    if (!current) {
      setState({ kind: "idle" });
      return;
    }
    void peek(current);
  }, [current?.id, peek]);

  /** Paid: one model call, behind this button. */
  async function pull(category: Category) {
    setState({ kind: "pulling" });
    try {
      const res = await fetch("/api/emerging", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ label: category.label, focus: category.focus }),
      });
      const body = (await res.json()) as { result?: ArticlesResult; error?: string };
      if (!res.ok || !body.result) {
        throw new Error(body.error ?? "The pull failed (" + res.status + ").");
      }
      setState({ kind: "ready", result: body.result, fresh: true });
    } catch (e: unknown) {
      setState({ kind: "error", message: e instanceof Error ? e.message : "The pull failed." });
    }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    try {
      const next = addCategory(label, focus);
      setLabel("");
      setFocus("");
      setFormError(null);
      setActive(next.id);
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : "That could not be added.");
    }
  }

  return (
    <section className="pane" style={{ marginBottom: 16 }}>
      <header>
        <h2>Emerging tech</h2>
        <span className="hint">web search · cited</span>
      </header>

      <div className="pad">
        {categories === null ? (
          <p className="fine">Loading…</p>
        ) : (
          <>
            <div className="newsbar">
              <nav className="filters" aria-label="Category">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={c.id === active}
                    onClick={() => setActive(c.id)}
                  >
                    {c.label}
                  </button>
                ))}
                {categories.length === 0 && (
                  <span className="fine">No categories. Add one, or restore the starters.</span>
                )}
              </nav>

              <button type="button" className="btn gh" onClick={() => setManaging((v) => !v)}>
                {managing ? "Done" : "Edit categories"}
              </button>
            </div>

            {managing && (
              <div className="catedit">
                <form onSubmit={submit}>
                  <label className="pick">
                    <span>Name</span>
                    <input
                      type="text"
                      value={label}
                      maxLength={MAX_LABEL}
                      placeholder="Grid and interconnect"
                      onChange={(e) => setLabel(e.target.value)}
                    />
                  </label>
                  <label className="pick grow">
                    <span>What counts</span>
                    <input
                      type="text"
                      value={focus}
                      maxLength={MAX_FOCUS}
                      placeholder="Transformer lead times, interconnection queues, HVDC."
                      onChange={(e) => setFocus(e.target.value)}
                    />
                  </label>
                  <button type="submit" className="btn sec">
                    Add
                  </button>
                </form>

                {formError && (
                  <p className="fine" role="alert" style={{ marginTop: 8 }}>
                    {formError}
                  </p>
                )}

                <ul className="catlist">
                  {categories.map((c) => (
                    <li key={c.id}>
                      <span>
                        <b>{c.label}</b>
                        {c.focus ? " — " + c.focus : ""}
                      </span>
                      <button
                        type="button"
                        className="btn gh"
                        onClick={() => removeCategory(c.id)}
                        aria-label={"Remove " + c.label}
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>

                <p className="fine" style={{ marginTop: 10 }}>
                  Kept in this browser only.{" "}
                  <button type="button" className="lnk" onClick={() => resetCategories()}>
                    Restore the starters
                  </button>
                  .
                </p>
              </div>
            )}

            {current && (
              <div className="pullbar">
                <button
                  type="button"
                  className="btn"
                  disabled={state.kind === "pulling" || state.kind === "peeking"}
                  onClick={() => void pull(current)}
                >
                  {state.kind === "pulling"
                    ? "Searching the web…"
                    : state.kind === "ready"
                      ? "Pull again"
                      : "Pull latest articles"}
                </button>
                <span className="fine">
                  {state.kind === "pulling"
                    ? "One model call with web search; this takes a few seconds."
                    : "~$0.03, once a day per category"}
                </span>
              </div>
            )}

            {current?.focus && <p className="fine catfocus">{current.focus}</p>}
          </>
        )}
      </div>

      {state.kind === "error" && (
        <div className="art">
          <p className="fine" role="alert">
            {state.message}
          </p>
        </div>
      )}

      {state.kind === "idle" && current && (
        <div className="art">
          <p className="fine">
            Nothing pulled for {current.label} today. Press Pull latest articles.
          </p>
        </div>
      )}

      {(state.kind === "pulling" || state.kind === "peeking") && (
        <div className="art">
          <p className="fine">{state.kind === "pulling" ? "Searching…" : "Loading…"}</p>
        </div>
      )}

      {state.kind === "ready" && state.result.articles.length === 0 && (
        <div className="art">
          <p className="fine">Nothing citable came back for {state.result.category}.</p>
        </div>
      )}

      {state.kind === "ready" &&
        state.result.articles.map((a) => (
          <article className="art" key={a.url}>
            <div className="src">
              <span>{a.source}</span>
              {a.published && <span>{date(a.published)}</span>}
            </div>
            <h3>
              <a href={a.url} target="_blank" rel="noopener noreferrer">
                {a.title}
              </a>
            </h3>
            {a.summary && <p className="why">{a.summary}</p>}
            {a.why && (
              <p className="why" style={{ color: "var(--muted)" }}>
                <b>Why it matters:</b> {a.why}
              </p>
            )}
          </article>
        ))}

      {state.kind === "ready" && (
        <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
          {state.result.notes.map((n) => (
            <p className="fine" key={n}>
              {n}
            </p>
          ))}
          <p className="fine">
            Pulled {date(state.result.at.slice(0, 10))}
            {state.fresh ? "" : " · from today's cache, no new call"}. Every link above was
            opened by the search; anything the model could not cite was dropped.
          </p>
        </div>
      )}
    </section>
  );
}
