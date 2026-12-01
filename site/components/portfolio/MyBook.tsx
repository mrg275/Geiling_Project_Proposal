"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import PerformanceChart, { type CustomSeries } from "@/components/PerformanceChart";
import HideToggle from "@/components/portfolio/HideToggle";
import { direction, dollars, pct, usd0, usd2 } from "@/lib/format";
import type { StoredBook } from "@/lib/local/holdings";
import { describeSources, fetchHistory, fetchQuotes, mapLimited, type QuoteRow } from "@/lib/local/prices";
import type { PriceHistory } from "@/lib/market/types";

interface Row {
  ticker: string;
  name: string | null;
  shares: number;
  price: number | null;
  priceFrom: "alpaca" | "sample" | "file" | null;
  value: number | null;
  dayPct: number | null;
  dayDollars: number | null;
  cost: number | null;
  totalPct: number | null;
  error: string | null;
}

/** The imported book, priced by the same feed as the security pages. */
export default function MyBook({ book }: { book: StoredBook }) {
  const tickers = useMemo(() => book.holdings.map((h) => h.ticker), [book]);
  const [quotes, setQuotes] = useState<Record<string, QuoteRow> | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [history, setHistory] = useState<(PriceHistory | null)[] | null>(null);

  useEffect(() => {
    let live = true;
    setQuotes(null);
    setQuoteError(null);
    setHistory(null);
    fetchQuotes(tickers).then(
      (q) => {
        if (!live) return;
        setQuotes(q);
        // History only for names the source could price: asking for the rest
        // is a known 404 per name, and noise in the console.
        mapLimited(tickers.slice(0, 30), 4, (t) =>
          q[t]?.quote ? fetchHistory(t, "6m").catch(() => null) : Promise.resolve(null),
        ).then((h) => live && setHistory(h));
      },
      (e: unknown) => {
        if (!live) return;
        setQuoteError(e instanceof Error ? e.message : "Prices failed.");
        setHistory([]);
      },
    );
    return () => {
      live = false;
    };
  }, [tickers]);

  const rows: Row[] = book.holdings.map((h) => {
    const q = quotes?.[h.ticker];
    const live = q?.quote ?? null;
    const price = live?.price ?? h.filePrice ?? null;
    const value = price === null ? null : price * h.shares;
    const dayPct = live?.dayPct ?? null;
    return {
      ticker: h.ticker,
      name: q?.name ?? null,
      shares: h.shares,
      price,
      priceFrom: live ? live.provenance.source : h.filePrice !== null ? "file" : null,
      value,
      dayPct,
      dayDollars: value !== null && dayPct !== null ? value - value / (1 + dayPct / 100) : null,
      cost: h.cost,
      totalPct: value !== null && h.cost ? ((value - h.cost) / h.cost) * 100 : null,
      error: q?.error ?? null,
    };
  });

  const priced = rows.filter((r) => r.value !== null);
  const total = priced.reduce((a, r) => a + (r.value ?? 0), 0);
  const withDay = priced.filter((r) => r.dayDollars !== null);
  const day = withDay.reduce((a, r) => a + (r.dayDollars ?? 0), 0);
  const dayBase = withDay.reduce((a, r) => a + (r.value ?? 0), 0) - day;
  const withCost = priced.filter((r) => r.cost !== null);
  const cost = withCost.reduce((a, r) => a + (r.cost ?? 0), 0);
  const gain = withCost.reduce((a, r) => a + (r.value ?? 0), 0) - cost;

  const source = quotes
    ? describeSources(
        rows.map((r) => (r.priceFrom === "alpaca" || r.priceFrom === "sample" ? quotes[r.ticker]?.quote?.provenance ?? null : null)),
        rows.filter((r) => r.priceFrom === "file").length,
        rows.filter((r) => r.priceFrom === null).length,
      )
    : quoteError ?? "Fetching prices…";

  const sorted = [...rows].sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
  const chart = useMemo(() => bookSeries(book, history), [book, history]);

  return (
    <>
      <div className="tiles" style={{ marginBottom: 16 }}>
        <div className="tile">
          <div className="k">
            Book value <HideToggle />
          </div>
          <div className="v amt">{quotes ? usd0(total) : "—"}</div>
          <div className="d fine">{source}</div>
        </div>
        <div className="tile">
          <div className="k">Today</div>
          <div className={`v amt ${direction(day)}`}>{withDay.length ? dollars(day) : "—"}</div>
          <div className={`d ${direction(day)}`}>{withDay.length && dayBase ? pct((day / dayBase) * 100) : "no live quote"}</div>
        </div>
        <div className="tile">
          <div className="k">All time</div>
          <div className={`v amt ${direction(gain)}`}>{withCost.length ? dollars(gain) : "—"}</div>
          <div className={`d ${direction(gain)}`}>
            {withCost.length && cost ? pct((gain / cost) * 100) : "no cost in the file"}
          </div>
        </div>
        <div className="tile">
          <div className="k">Positions</div>
          <div className="v">{rows.length}</div>
          <div className="d fine">
            imported {new Date(book.importedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            {book.fileName ? ` · ${book.fileName}` : ""}
          </div>
        </div>
      </div>

      <div className="grid">
        {chart ? (
          <div>
            <PerformanceChart title="Performance, six months" customSeries={chart.series} labels={chart.labels} />
            <p className="fine pf-chart-note">{chart.note}</p>
          </div>
        ) : (
          <section className="pane">
            <header>
              <h2>Performance</h2>
            </header>
            <div className="pad-b">
              <p className="fine">
                {history === null ? "Loading six months of closes…" : "No price history for these holdings from the connected source."}
              </p>
            </div>
          </section>
        )}

        <section className="pane">
          <header>
            <h2>Holdings</h2>
            <span className="hint">{rows.length} positions · your import</span>
          </header>
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Position</th>
                  <th>Shares</th>
                  <th>Price</th>
                  <th>Value</th>
                  <th>Today</th>
                  <th>All time</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r) => (
                  <tr key={r.ticker}>
                    <td>
                      <Link className="cell" href={`/securities/${r.ticker}`}>
                        <span className="tk">{r.ticker}</span>
                        <span className="co">{r.name ?? ""}</span>
                      </Link>
                    </td>
                    <td className="n">
                      <span className="amt">{r.shares.toLocaleString("en-US", { maximumFractionDigits: 4 })}</span>
                    </td>
                    <td className="n">
                      {r.price === null ? "—" : usd2(r.price)}
                      {r.priceFrom === "file" && <span className="un">from CSV</span>}
                      {r.priceFrom === "sample" && <span className="un">sample</span>}
                      {r.priceFrom === null && quotes && <span className="un" title={r.error ?? undefined}>no price</span>}
                    </td>
                    <td className="n">
                      <span className="amt">{r.value === null ? "—" : usd0(r.value)}</span>
                      {r.value !== null && total > 0 && (
                        <span className="un">{((r.value / total) * 100).toFixed(1)}% of book</span>
                      )}
                    </td>
                    <td className={`n ${r.dayPct === null ? "" : direction(r.dayPct)}`}>
                      {r.dayPct === null ? "—" : pct(r.dayPct)}
                    </td>
                    <td className={`n ${r.totalPct === null ? "" : direction(r.totalPct)}`}>
                      {r.totalPct === null ? "—" : pct(r.totalPct)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
            <p className="fine">
              Held in this browser only. Prices: {source}. Share counts and costs never leave the
              device; the price route is sent ticker symbols and nothing else.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}

/** Today's share counts, held across six months of closes.
 *
 *  This is not your actual return — the import has no trade history — and the
 *  note under the chart says so. Points are kept only where every included
 *  holding has a close, so a gap in one name does not dent the line. */
function bookSeries(
  book: StoredBook,
  history: (PriceHistory | null)[] | null,
): { series: CustomSeries[]; labels: string[]; note: string } | null {
  if (!history) return null;
  const held = book.holdings.slice(0, 30);
  const usable = held
    .map((h, i) => ({ h, hist: history[i] }))
    .filter((x): x is { h: (typeof held)[number]; hist: PriceHistory } => Boolean(x.hist && x.hist.values.length > 1));
  if (usable.length === 0) return null;

  const spine = usable.reduce((a, b) => (b.hist.labels.length > a.hist.labels.length ? b : a)).hist;
  const maps = usable.map(({ h, hist }) => {
    const m = new Map<string, number>();
    hist.labels.forEach((l, i) => m.set(l, hist.values[i] * h.shares));
    return m;
  });

  const keep: number[] = [];
  spine.labels.forEach((label, i) => {
    if (maps.every((m) => m.has(label))) keep.push(i);
  });
  if (keep.length < 2) return null;

  const labels = keep.map((i) => spine.labels[i]);
  const raw = keep.map((i) => maps.reduce((a, m) => a + (m.get(spine.labels[i]) ?? 0), 0));
  const series: CustomSeries[] = [
    { key: "book", label: "Your holdings", color: "var(--c-port)", width: 2.2, raw },
  ];
  const bench = spine.benchmark;
  if (bench && bench.values.length === spine.labels.length) {
    series.push({
      key: "bench",
      label: bench.label,
      color: "var(--c-sp)",
      width: 1.4,
      raw: keep.map((i) => bench.values[i]),
    });
  }

  const missing = book.holdings.length - usable.length;
  const sampleShaped = usable.some(({ hist }) => hist.provenance.source === "sample");
  const note =
    "Today's share counts held over the window, not your trade history. " +
    (sampleShaped ? "Some lines use sample prices because no market-data key is set. " : `Closes from ${spine.provenance.source === "alpaca" ? "Alpaca" : "the sample generator"}. `) +
    (missing > 0 ? `${missing} holding${missing === 1 ? "" : "s"} had no history and are left out.` : "");
  return { series, labels, note };
}
