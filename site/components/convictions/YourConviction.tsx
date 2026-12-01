"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Score from "@/components/Score";
import { direction, pct, usd0 } from "@/lib/format";
import { correlationMatrix } from "@/lib/local/correlation";
import { CONVICTIONS_EVENT, convictionById, deleteConviction, type UserConviction } from "@/lib/local/convictions";
import { HOLDINGS_EVENT, loadBook, type StoredBook } from "@/lib/local/holdings";
import { describeSources, fetchHistory, fetchQuotes, mapLimited, type QuoteRow } from "@/lib/local/prices";
import type { PriceHistory } from "@/lib/market/types";

/** Labels for the five standard pressure-test answers, in question order.
 *  Only used for convictions saved before the questions were written against
 *  the claim; anything saved since carries its own questions and labels. */
const ANSWER_LABELS = ["Horizon", "Who pays", "Who keeps the margin", "If right, shows up as", "Falsified by"];

/** Correlation is drawn for at most this many names: a matrix wider than that
 *  is unreadable at 390px and costs a history call per name. */
const MAX_CORR = 8;

export default function YourConviction({ id }: { id: string }) {
  const router = useRouter();
  const [c, setC] = useState<UserConviction | null | undefined>(undefined);
  const [book, setBook] = useState<StoredBook | null>(null);
  const [quotes, setQuotes] = useState<Record<string, QuoteRow> | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [history, setHistory] = useState<(PriceHistory | null)[] | null>(null);

  useEffect(() => {
    const read = () => {
      setC(id ? convictionById(id) : null);
      setBook(loadBook());
    };
    read();
    window.addEventListener(CONVICTIONS_EVENT, read);
    window.addEventListener(HOLDINGS_EVENT, read);
    return () => {
      window.removeEventListener(CONVICTIONS_EVENT, read);
      window.removeEventListener(HOLDINGS_EVENT, read);
    };
  }, [id]);

  const heldShares = useMemo(() => new Map(book?.holdings.map((h) => [h.ticker, h]) ?? []), [book]);
  const tickers = c?.tickers ?? [];
  const toPrice = useMemo(
    () => [...new Set([...(book?.holdings.map((h) => h.ticker) ?? []), ...tickers])],
    [book, tickers.join(",")],
  );
  const corrTickers = tickers.slice(0, MAX_CORR);

  useEffect(() => {
    if (!c || toPrice.length === 0) return;
    let live = true;
    setQuotes(null);
    setHistory(null);
    fetchQuotes(toPrice).then(
      (q) => {
        if (!live) return;
        setQuotes(q);
        mapLimited(corrTickers, 4, (t) =>
          q[t]?.quote ? fetchHistory(t, "6m").catch(() => null) : Promise.resolve(null),
        ).then((h) => live && setHistory(h));
      },
      (e: unknown) => live && setQuoteError(e instanceof Error ? e.message : "Prices failed."),
    );
    return () => {
      live = false;
    };
  }, [c?.id, toPrice.join(",")]);

  if (c === undefined) {
    return (
      <section className="pane">
        <div className="pad-b">
          <p className="fine">Loading…</p>
        </div>
      </section>
    );
  }
  if (c === null) {
    return (
      <section className="pane">
        <header>
          <h2>Not found</h2>
        </header>
        <div className="pad">
          <p className="sub">
            Not stored in this browser.
          </p>
          <div className="btns" style={{ marginTop: 12 }}>
            <Link className="btn sec" href="/convictions">
              Back to convictions
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const valueOf = (t: string) => {
    const h = heldShares.get(t);
    const price = quotes?.[t]?.quote?.price ?? h?.filePrice ?? null;
    return h && price !== null ? h.shares * price : null;
  };
  const bookTotal = book ? book.holdings.reduce((a, h) => a + (valueOf(h.ticker) ?? 0), 0) : 0;
  const behind = tickers.reduce((a, t) => a + (valueOf(t) ?? 0), 0);
  const heldCount = tickers.filter((t) => heldShares.has(t)).length;

  const series = (history ?? [])
    .map((h, i) => (h ? { ticker: corrTickers[i], labels: h.labels, values: h.values } : null))
    .filter((s): s is { ticker: string; labels: string[]; values: number[] } => s !== null);
  const matrix = series.length >= 2 ? correlationMatrix(series) : null;
  const historySample = (history ?? []).some((h) => h?.provenance.source === "sample");
  const bin = (v: number | null) =>
    v === null ? 1 : v >= 0.95 ? 5 : v >= 0.8 ? 4 : v >= 0.7 ? 3 : v >= 0.6 ? 2 : 1;

  const source = quotes
    ? describeSources(
        toPrice.map((t) => quotes[t]?.quote?.provenance ?? null),
        toPrice.filter((t) => !quotes[t]?.quote && heldShares.get(t)?.filePrice != null).length,
        0,
      )
    : quoteError ?? "Fetching prices…";

  return (
    <div className="grid">
      <section className="pane">
        <header>
          <h2>{c.short}</h2>
          <span className="hint">yours · added {c.added}</span>
        </header>
        <div className="pad">
          <h3 className="ph">{c.title}</h3>
          <dl className="dl" style={{ marginTop: 14 }}>
            <dt>Conviction</dt>
            <dd>
              <Score value={c.score} />
            </dd>
            {c.answers.map((a, i) =>
              a.trim() ? (
                <div key={i} style={{ display: "contents" }}>
                  {/* The question itself is the title, so the summary stays a
                      list of short labels and the full wording is one hover
                      away rather than lost. */}
                  <dt title={c.asked?.[i]?.question ?? undefined}>
                    {c.asked?.[i]?.label ?? ANSWER_LABELS[i] ?? `Answer ${i + 1}`}
                  </dt>
                  <dd>{a}</dd>
                </div>
              ) : null,
            )}
            {c.challenge && (
              <>
                <dt>The case against</dt>
                <dd style={{ color: "var(--muted)" }}>{c.challenge}</dd>
              </>
            )}
            <dt>Exposure</dt>
            <dd>
              {!book ? (
                <>
                  No holdings imported. <Link href="/portfolio">Import them</Link> to see how much of
                  the book stands behind this.
                </>
              ) : tickers.length === 0 ? (
                "No tickers linked."
              ) : !quotes ? (
                "Pricing…"
              ) : (
                <>
                  {bookTotal > 0 ? ((behind / bookTotal) * 100).toFixed(1) : "0.0"}% of your book (
                  <span className="amt">{usd0(behind)}</span>), {heldCount} of {tickers.length} linked
                  ticker{tickers.length === 1 ? "" : "s"} held.
                </>
              )}
            </dd>
            <dt>Correlation</dt>
            <dd>
              {matrix?.mean != null
                ? `Mean pairwise ${matrix.mean.toFixed(2)} over ${matrix.sessions} sessions of daily returns.`
                : tickers.length < 2
                  ? "Needs two or more linked tickers."
                  : history === null
                    ? "Reading six months of closes…"
                    : "Not enough shared price history to compute."}
            </dd>
          </dl>
          <div className="btns" style={{ marginTop: 16 }}>
            <button
              type="button"
              className="btn sec"
              onClick={() => {
                if (window.confirm("Delete this conviction from this browser?")) {
                  deleteConviction(c.id);
                  router.push("/convictions");
                }
              }}
            >
              Delete
            </button>
          </div>
        </div>
      </section>

      <section className="pane">
        <header>
          <h2>Tickers behind it</h2>
          <span className="hint">{source}</span>
        </header>
        <div className="tw">
          <table style={{ minWidth: 420 }}>
            <thead>
              <tr>
                <th>Ticker</th>
                <th>Value</th>
                <th>Today</th>
                <th>Held</th>
              </tr>
            </thead>
            <tbody>
              {tickers.length === 0 && (
                <tr>
                  <td colSpan={4} className="fine" style={{ padding: "16px 18px" }}>
                    No tickers linked to this conviction.
                  </td>
                </tr>
              )}
              {tickers.map((t) => {
                const q = quotes?.[t];
                const v = valueOf(t);
                const day = q?.quote?.dayPct ?? null;
                return (
                  <tr key={t}>
                    <td>
                      <Link className="cell" href={`/securities/${t}`}>
                        <span className="tk">{t}</span>
                        <span className="co">{q?.name ?? ""}</span>
                      </Link>
                    </td>
                    <td className="n">
                      <span className="amt">{v === null ? "—" : usd0(v)}</span>
                      {v !== null && bookTotal > 0 && (
                        <span className="un">{((v / bookTotal) * 100).toFixed(1)}% of book</span>
                      )}
                    </td>
                    <td className={`n ${day === null ? "" : direction(day)}`}>{day === null ? "—" : pct(day)}</td>
                    <td className="n">{heldShares.has(t) ? "yes" : "not held"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {matrix && (
        <section className="pane">
          <header>
            <h2>Correlation between them</h2>
            <span className="hint">{matrix.sessions} sessions</span>
          </header>
          <div className="pad">
            <div className="tw">
              <table className="cm">
                <thead>
                  <tr>
                    <th />
                    {matrix.tickers.map((t) => (
                      <th key={t} scope="col">
                        {t}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrix.tickers.map((rowT, i) => (
                    <tr key={rowT}>
                      <td className="h">{rowT}</td>
                      {matrix.tickers.map((colT, j) => (
                        <td className={`c b${bin(matrix.values[i][j])}`} key={colT}>
                          {i === j ? "—" : matrix.values[i][j] === null ? "n/a" : matrix.values[i][j]!.toFixed(2)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="fine" style={{ marginTop: 14 }}>
              {historySample ? <span className="dtag" style={{ marginLeft: 0 }}>sample</span> : "Alpaca closes."}
              {tickers.length > MAX_CORR ? ` First ${MAX_CORR} tickers only.` : ""}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
