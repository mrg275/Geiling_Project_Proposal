"use client";

import { useCallback, useEffect, useState } from "react";
import type { DebatesResult } from "@/lib/ai/debates";

const day = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
};

type State =
  | { kind: "idle" }
  | { kind: "peeking" }
  | { kind: "ready"; result: DebatesResult; fresh: boolean }
  | { kind: "pulling" }
  | { kind: "error"; message: string };

/** The button that spends credits, and the only thing on this tab that does.
 *
 *  Two ways a paid pull gets on screen without being paid for twice. The
 *  server reads the cache while it renders, so a filing already pulled arrives
 *  as `initial` and paints with no round trip at all. And when it does not,
 *  this asks the route for a free peek on mount — which costs nothing, needs
 *  no key, and is what catches a pull finished in another tab since this page
 *  was rendered. Only pressing the button spends.
 */
export default function DebatesPull({
  cik,
  accession,
  symbol,
  initial,
  estimatedUsd,
}: {
  cik: string;
  accession: string;
  symbol: string;
  initial: DebatesResult | null;
  /** What a first pull is expected to cost, shown on the button. */
  estimatedUsd: number;
}) {
  const [state, setState] = useState<State>(
    initial ? { kind: "ready", result: initial, fresh: false } : { kind: "peeking" },
  );

  /** Free: this filing's questions if they have already been paid for. */
  const peek = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/debates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cik, accession, peek: true }),
      });
      const body = (await res.json()) as { result?: DebatesResult | null };
      setState(
        body.result ? { kind: "ready", result: body.result, fresh: false } : { kind: "idle" },
      );
    } catch {
      // A peek that cannot be made means "not pulled yet", not an error worth
      // showing: the button below still works.
      setState({ kind: "idle" });
    }
  }, [cik, accession]);

  useEffect(() => {
    if (initial) return;
    void peek();
  }, [initial, peek]);

  /** Paid: one model call, behind this button. */
  async function pull() {
    setState({ kind: "pulling" });
    try {
      const res = await fetch("/api/ai/debates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cik, accession }),
      });
      const body = (await res.json()) as { result?: DebatesResult; error?: string };
      if (!res.ok || !body.result) {
        throw new Error(body.error ?? "The pull failed (" + res.status + ").");
      }
      setState({ kind: "ready", result: body.result, fresh: true });
    } catch (e: unknown) {
      setState({
        kind: "error",
        message: e instanceof Error ? e.message : "Could not reach the server.",
      });
    }
  }

  const busy = state.kind === "pulling" || state.kind === "peeking";

  return (
    <>
      <div className="pad">
        <div className="pullbar">
          <button className="btn" type="button" onClick={pull} disabled={busy}>
            {state.kind === "pulling"
              ? "Reading the filing…"
              : state.kind === "ready"
                ? "Read it again"
                : "Read the open questions"}
          </button>
          <span className="fine">
            {state.kind === "pulling"
              ? "One model call against the risk factors and MD&A; 20–60 seconds."
              : state.kind === "ready"
                ? "Already paid for. Reading it again costs another pull."
                : `~$${estimatedUsd.toFixed(2)}, once per filing`}
          </span>
        </div>

        {state.kind === "idle" && (
          <p className="fine" style={{ marginTop: 10 }}>
            Nothing read for {symbol} yet. The questions are written from this filing on a
            button press, never on a page load.
          </p>
        )}

        {state.kind === "peeking" && (
          <p className="fine" style={{ marginTop: 10 }} role="status">
            Checking whether this filing has already been read…
          </p>
        )}

        {state.kind === "error" && (
          <p
            className="fine"
            role="alert"
            style={{ marginTop: 10, color: "var(--warn-ink)" }}
          >
            {state.message}
          </p>
        )}
      </div>

      {state.kind === "pulling" && (
        <div className="art">
          <p className="fine" role="status">
            Reading Item 1A and Item 7 of the filing. Nothing is on screen until the whole set
            comes back.
          </p>
        </div>
      )}

      {state.kind === "ready" &&
        state.result.questions.map((q) => (
          <article className="art deb" key={q.question}>
            <div className="src">
              <span>{q.label}</span>
            </div>
            <h3>{q.question}</h3>
            {q.stands && <p className="why">{q.stands}</p>}

            <div className="debsides">
              <div className="debside one">
                <p className="lbl">For</p>
                <p>{q.forCase}</p>
              </div>
              <div className="debside other">
                <p className="lbl">Against</p>
                <p>{q.against}</p>
              </div>
            </div>

            <p className="debsettle">
              <span className="lbl">Settled by</span> {q.settles}
            </p>
            {q.source && <p className="fine debsrc">From the filing: {q.source}</p>}
          </article>
        ))}

      {state.kind === "ready" && (
        <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
          <p className="fine">
            Read from {state.result.filing.form}
            {state.result.filing.period ? `, period ending ${state.result.filing.period}` : ""},
            filed {state.result.filing.filed} · accession {state.result.filing.accession} ·{" "}
            <a href={state.result.filing.url} target="_blank" rel="noopener noreferrer">
              the document on EDGAR
            </a>
          </p>
          <p className="fine">
            Sections sent: {state.result.read.join("; ")}
            {state.result.truncated && " · cut at the input limit"}. Every claim above should be
            findable in them; nothing else was in front of the model.
          </p>
          <p className="fine">
            {state.result.model} · ${state.result.usd.toFixed(2)} · pulled{" "}
            {day(state.result.at)}
            {state.fresh ? " · fresh" : " · from the cache for this filing, no new call"}
          </p>
        </div>
      )}
    </>
  );
}
