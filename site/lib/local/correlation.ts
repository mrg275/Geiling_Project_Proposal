/** Correlation of daily returns, from the same closes the charts draw. */

export interface ReturnSeries {
  ticker: string;
  labels: string[];
  values: number[];
}

/** Pearson correlation of two equal-length arrays; null if either is flat. */
export function pearson(a: number[], b: number[]): number | null {
  const n = Math.min(a.length, b.length);
  if (n < 3) return null;
  let sa = 0;
  let sb = 0;
  for (let i = 0; i < n; i++) {
    sa += a[i];
    sb += b[i];
  }
  const ma = sa / n;
  const mb = sb / n;
  let cov = 0;
  let va = 0;
  let vb = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - ma;
    const db = b[i] - mb;
    cov += da * db;
    va += da * da;
    vb += db * db;
  }
  if (va === 0 || vb === 0) return null;
  return cov / Math.sqrt(va * vb);
}

/** Matrix over the dates every series shares, so a gap in one name does not
 *  shift the others out of step. */
export function correlationMatrix(series: ReturnSeries[]): {
  tickers: string[];
  values: (number | null)[][];
  sessions: number;
  mean: number | null;
} {
  const shared = series.reduce<Set<string> | null>((acc, s) => {
    const own = new Set(s.labels);
    return acc ? new Set([...acc].filter((l) => own.has(l))) : own;
  }, null);
  const dates = series.length ? series[0].labels.filter((l) => shared?.has(l)) : [];

  const returns = series.map((s) => {
    const at = new Map(s.labels.map((l, i) => [l, s.values[i]]));
    const closes = dates.map((d) => at.get(d) ?? NaN);
    const r: number[] = [];
    for (let i = 1; i < closes.length; i++) r.push(closes[i] / closes[i - 1] - 1);
    return r;
  });

  const values = returns.map((a, i) => returns.map((b, j) => (i === j ? 1 : pearson(a, b))));
  const pairs: number[] = [];
  for (let i = 0; i < values.length; i++)
    for (let j = i + 1; j < values.length; j++) {
      const v = values[i][j];
      if (v !== null) pairs.push(v);
    }

  return {
    tickers: series.map((s) => s.ticker),
    values,
    sessions: Math.max(dates.length - 1, 0),
    mean: pairs.length ? pairs.reduce((a, b) => a + b, 0) / pairs.length : null,
  };
}
