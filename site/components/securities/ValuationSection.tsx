import { MINUS, marketCap, multiple, pct, usd2 } from "@/lib/format";
import {
  financials,
  grossMargin,
  netMargin,
  operatingMargin,
  priceRatios,
  revenueGrowth,
  type Figure,
  type Financials,
} from "@/lib/sec/financials";

/** The Valuation tab: one fiscal year of statements from EDGAR's XBRL, and the
 *  two multiples a live price can be divided into them.
 *
 *  Real for every registrant, which is the point — the sample book in
 *  `lib/data.ts` carries one ticker, and a research tab that works for one
 *  ticker is a screenshot, not a feature.
 *
 *  Every row prints the us-gaap tag it came from. That is more than a citation:
 *  tag choice is where this can go wrong (see `lib/sec/financials.ts` for the
 *  three filers whose stale tags produced wrong figures), so the tag on screen
 *  is what lets a reader check the derivation against the filing rather than
 *  take it on trust. A row with no tag to print shows no figure.
 */

interface Props {
  /** The registrant's CIK, or null when there is nothing to query: a fund, or
   *  a symbol that is not an EDGAR filer. */
  cik: string | null;
  symbol: string;
  /** Last trade, from the market layer. Null when no source answered. */
  price: number | null;
  /** True when that price came from the sample generator rather than a market
   *  feed.
   *
   *  It has to travel with the price. The filed figures below are real whatever
   *  the market layer did, but a multiple is only as real as its numerator, and
   *  a P/E built on an invented price is an invented P/E. The header tile says
   *  "sample" over the price; these three say it over the ratios. */
  priceSample: boolean;
  /** Shares outstanding, from `lib/sec/facts.ts`. */
  shares: number | null;
  /** The share-count citation the market-cap tile in the header already
   *  prints, reused verbatim so the same figure is never sourced two ways on
   *  one page. */
  capNote: string;
  /** An ETF, mutual fund or trust: it files holdings, not statements. */
  fundLike: boolean;
}

/** "$478.8B", "€32.7B", "−$8.2B". Compact, because a column of
 *  475,000,000,000 is unreadable, and currency-aware because ASML files in
 *  euros. */
function money(n: number, currency: string): string {
  const out = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
  return out.replace("-", MINUS);
}

/** "$8.98". Per-share figures are small and want their cents. */
function perShare(n: number, currency: string): string {
  const out = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
  return out.replace("-", MINUS);
}

/** A level, unsigned: "71.1%", not "+71.1%".
 *
 *  `pct()` signs everything, which is right for a change and wrong here. A
 *  margin is a level — "+71.1% gross margin" claims a direction the figure does
 *  not carry — but the sign is real when the level is below zero, which
 *  Rivian's gross margin has been. A level that rounds to zero prints unsigned,
 *  for the same reason `pct` does. */
function level(n: number): string {
  const magnitude = Math.abs(n).toFixed(1);
  return (Number(magnitude) === 0 ? "" : n < 0 ? MINUS : "") + magnitude + "%";
}

/** The tag that fixed a figure, plus the filing when it is not the one named
 *  in the block header — a 10-K/A can restate a single line, and the row then
 *  says which document it is quoting. */
function cite(f: Figure, periodFiled: string): string {
  const tag = f.from ?? f.tag;
  return f.filed && f.filed !== periodFiled ? `${tag} · ${f.form} filed ${f.filed}` : tag;
}

interface Row {
  label: string;
  /** Null renders an em dash; `note` then has to say why. */
  value: string | null;
  note: string;
  /** Colours the value, for the one row where a sign carries meaning. */
  tone?: "up" | "down" | "flat";
}

function statementRows(f: Financials, shares: number | null): Row[] {
  const period = f.period;
  const currency = f.currency;
  if (!period || !currency) return [];

  const amount = (n: number) => money(n, currency);
  const rows: Row[] = [];

  const growth = revenueGrowth(f);
  rows.push({
    label: "Revenue",
    value: f.revenue ? amount(f.revenue.value) : null,
    note: f.revenue
      ? [
          cite(f.revenue, period.filed),
          growth !== null && f.priorRevenue
            ? `${pct(growth)} on ${amount(f.priorRevenue.value)} a year earlier`
            : "no comparable prior year under the same tag",
        ].join(" · ")
      : "no annual revenue tagged for this year",
  });

  const gm = grossMargin(f);
  rows.push({
    label: "Gross margin",
    value: gm !== null ? level(gm) : null,
    note:
      gm !== null && f.grossProfit
        ? `${amount(f.grossProfit.value)} · ${cite(f.grossProfit, period.filed)}`
        : // Constellation is this row: no gross-profit line and no total
          // cost-of-revenue tag, and the partial cost tags that would fill it
          // are not the same measure. See financials.ts.
          "neither a GrossProfit nor a CostOfRevenue tag in this filing",
  });

  const om = operatingMargin(f);
  rows.push({
    label: "Operating margin",
    value: om !== null ? level(om) : null,
    note:
      om !== null && f.operatingIncome
        ? `${amount(f.operatingIncome.value)} · ${cite(f.operatingIncome, period.filed)}`
        : "no OperatingIncomeLoss tag in this filing",
  });

  const nm = netMargin(f);
  rows.push({
    label: "Net income",
    value: f.netIncome ? amount(f.netIncome.value) : null,
    // Only a loss takes a colour. A profit is not "up" — up and down are this
    // interface's words for a change, and spending a hue on every profitable
    // company would say nothing while making the column louder.
    tone: f.netIncome && f.netIncome.value < 0 ? "down" : undefined,
    note: f.netIncome
      ? [cite(f.netIncome, period.filed), nm !== null ? `${level(nm)} of revenue` : null]
          .filter(Boolean)
          .join(" · ")
      : "no NetIncomeLoss tag in this filing",
  });

  rows.push({
    label: f.epsBasic ? "Basic EPS" : "Diluted EPS",
    value: f.eps ? perShare(f.eps.value, currency) : null,
    note: f.eps
      ? cite(f.eps, period.filed)
      : // Berkshire is this row: it reports earnings per Class A and per Class
        // B share, and the XBRL frames API serves only facts carrying no
        // dimensions, so neither reaches us.
        "no undimensioned per-share tag — filers reporting per share class land here",
  });

  rows.push({
    label: "Book value",
    value: f.equity ? amount(f.equity.value) : null,
    note: f.equity
      ? [
          cite(f.equity, period.filed),
          f.equityWithMinorities ? "includes minority interests" : null,
          shares ? `${perShare(f.equity.value / shares, currency)} per share` : null,
        ]
          .filter(Boolean)
          .join(" · ")
      : "no StockholdersEquity tag in this filing",
  });

  rows.push({
    label: "Cash and equivalents",
    value: f.cash ? amount(f.cash.value) : null,
    note: f.cash ? cite(f.cash, period.filed) : "no cash tag in this filing",
  });

  rows.push({
    label: "Long-term debt",
    value: f.longTermDebt ? amount(f.longTermDebt.value) : null,
    note: f.longTermDebt
      ? cite(f.longTermDebt, period.filed)
      : // Palantir reads this way and has essentially none; Ford reads this
        // way and tags its debt per segment. The two are not distinguishable
        // from here, so the row says what it knows: nothing was tagged.
        "no long-term-debt tag in this filing",
  });

  rows.push({
    label: "Total assets",
    value: f.assets ? amount(f.assets.value) : null,
    note: f.assets ? cite(f.assets, period.filed) : "no Assets tag in this filing",
  });

  return rows;
}

export default async function ValuationSection({
  cik,
  symbol,
  price,
  priceSample,
  shares,
  capNote,
  fundLike,
}: Props) {
  if (!cik) {
    return (
      <Unavailable
        symbol={symbol}
        reason={
          fundLike
            ? "A fund: it reports the securities it holds, not revenue and earnings of its own."
            : "Not an SEC registrant, so there are no filed statements to read."
        }
      />
    );
  }

  let data: Financials;
  try {
    data = await financials(cik);
  } catch (error) {
    // The failure is stated, not swallowed. A page that quietly showed nothing
    // here would be indistinguishable from a company that reports nothing.
    console.error(`valuation: ${cik}:`, error instanceof Error ? error.message : error);
    return (
      <div className="pad">
        <p className="fine" role="status">
          EDGAR did not answer, so no figures can be shown. Reload in a minute, or read the{" "}
          <a
            href={`https://www.sec.gov/cgi-bin/viewer?action=view&cik=${Number(cik)}&type=10-K`}
            target="_blank"
            rel="noopener noreferrer"
          >
            filings themselves
          </a>
          .
        </p>
      </div>
    );
  }

  const { period, currency } = data;
  if (!period || !currency) {
    return (
      <Unavailable
        symbol={symbol}
        cik={cik}
        reason={
          fundLike
            ? "A fund or trust: it files its holdings, not statements EDGAR tags as revenue and earnings."
            : (data.reason ?? "No financial statements in EDGAR's XBRL data for this filer.")
        }
      />
    );
  }

  const ratios = priceRatios(data, price, shares);
  const rows = statementRows(data, shares);

  // Marks a price-derived tile when the price under it is invented — the same
  // idiom as the Held tile in the header: greyed value, tagged label. Taken
  // per tile, and only where there is a figure to qualify: an em dash labelled
  // "sample" says a number was invented when there is no number.
  const sampled = priceSample && price !== null;
  const mark = (shown: boolean) => (sampled && shown ? "uncertain" : undefined);
  const tag = sampled ? <span className="dtag">sample</span> : null;
  const priceLine =
    price === null
      ? null
      : sampled
        ? `at ${usd2(price)} — a sample price; no market-data source answered`
        : `at ${usd2(price)}`;

  return (
    <>
      {/* What the market says the company is worth, and the only three figures
          on this tab that mix a live price with a filed one. Each carries the
          fiscal year it divides into, because a trailing multiple is as old as
          its denominator. */}
      <div className="kv">
        <div className={mark(ratios.marketCap !== null)}>
          <div className="k">Market cap{ratios.marketCap !== null && tag}</div>
          <div className="v">{marketCap(ratios.marketCap === null ? null : ratios.marketCap / 1e9)}</div>
          <div className="det cite">{capNote}</div>
          {priceLine && <div className="det cite">{priceLine}</div>}
        </div>

        <div className={mark(ratios.pe !== null)}>
          <div className="k">P/E{ratios.pe !== null && tag}</div>
          <div className="v">{multiple(ratios.pe)}</div>
          <div className="det cite">
            {ratios.pe !== null && data.eps
              ? `on FY${period.fy} ${data.epsBasic ? "basic" : "diluted"} EPS of ${perShare(
                  data.eps.value,
                  currency,
                )}`
              : (ratios.blocked ??
                (data.eps && data.eps.value <= 0
                  ? `FY${period.fy} was a loss; a multiple of negative earnings says nothing`
                  : "no per-share earnings to divide into"))}
          </div>
          {ratios.pe !== null && priceLine && <div className="det cite">{priceLine}</div>}
        </div>

        <div className={mark(ratios.priceToBook !== null)}>
          <div className="k">Price / book{ratios.priceToBook !== null && tag}</div>
          <div className="v">{multiple(ratios.priceToBook)}</div>
          <div className="det cite">
            {ratios.priceToBook !== null
              ? `on FY${period.fy} equity${ratios.bookPerShare !== null ? ` of ${perShare(ratios.bookPerShare, currency)} a share` : ""}`
              : (ratios.blocked ??
                (data.equity && data.equity.value <= 0
                  ? "book value is negative; the ratio inverts and misleads"
                  : "no equity figure to divide into"))}
          </div>
          {ratios.priceToBook !== null && priceLine && <div className="det cite">{priceLine}</div>}
        </div>
      </div>

      {/* Said once for the whole block, because every row below is read out of
          this one filing at this one date — that is the rule the derivation
          enforces, and the reason a figure from any other period is dropped
          rather than mixed in. */}
      <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
        <div className="m2">
          <span>
            FY{period.fy} · {period.form}
            {period.filed ? ` filed ${period.filed}` : ""} · year ended {period.end}
          </span>
          <a
            href={`https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${Number(
              cik,
            )}&type=${period.form.startsWith("10-K") ? "10-K" : period.form}&dateb=&owner=include&count=10`}
            target="_blank"
            rel="noopener noreferrer"
            /* Two words and an arrow: at 390px the flex row gave this the
               leftovers and broke it after "On". */
            style={{ flex: "none", whiteSpace: "nowrap" }}
          >
            On EDGAR →
          </a>
        </div>
        {period.stale && (
          <p className="fine" style={{ marginTop: 8 }} role="status">
            This is the newest annual report EDGAR holds for {symbol}, and it is over eighteen
            months old. Read the figures below as history.
          </p>
        )}
        {currency !== "USD" && (
          <p className="fine" style={{ marginTop: 8 }}>
            Reported in {currency}. The figures below are as filed and are not converted.
          </p>
        )}
        {data.rescaled && (
          <p className="fine" style={{ marginTop: 8 }} role="status">
            Treat the scale below with suspicion. {symbol} reported this same period in an earlier
            filing ({data.rescaled}) with the same digits and a different number of zeros, so one of
            the two filings has a scaling error. The figures shown are the ones most recently
            filed; which of the two is right cannot be told from the filing data.
          </p>
        )}
      </div>

      <div className="pad-b" style={{ paddingTop: 0 }}>
        {rows.map((row, i) => (
          <div
            key={row.label}
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1fr) auto",
              gap: "3px 16px",
              padding: "12px 0",
              borderTop: i ? "1px solid var(--line)" : undefined,
            }}
          >
            <div style={{ fontWeight: 500 }}>{row.label}</div>
            <div
              className={`m ${row.value === null ? "" : (row.tone ?? "")}`}
              style={{ textAlign: "right", color: row.value === null ? "var(--faint)" : undefined }}
            >
              {row.value ?? "—"}
            </div>
            <p className="fine cite" style={{ gridColumn: "1 / -1", margin: 0 }}>
              {row.note}
            </p>
          </div>
        ))}
      </div>

      {/* What this tab does not claim. The three sections still carrying a
          dagger are sample content; this one is not, and the line between them
          has to be legible from the page itself. */}
      <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
        <p className="fine">
          Every figure above is read from {symbol}&apos;s own XBRL filing data, or computed from two
          figures that are — the tag on each row says which. Nothing here is estimated, and there
          are no forward figures: the multiples are trailing, on the last completed fiscal year, not
          on next year&apos;s consensus.
        </p>
      </div>
    </>
  );
}

/** No statements to show, and the reason. Not an error — a fund has none to
 *  file — so it reads as an answer rather than a failure. */
function Unavailable({
  symbol,
  reason,
  cik,
}: {
  symbol: string;
  reason: string;
  cik?: string;
}) {
  return (
    <div className="pad">
      <p className="fine">
        No valuation for {symbol}. {reason}
        {cik && (
          <>
            {" "}
            <a
              href={`https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${Number(
                cik,
              )}&owner=include&count=40`}
              target="_blank"
              rel="noopener noreferrer"
            >
              What it does file
            </a>
          </>
        )}
      </p>
    </div>
  );
}

/** The streaming fallback. EDGAR's company-facts document runs to several
 *  megabytes, so the first uncached read of a large filer takes a moment; the
 *  rest of the page is already painted by then and this says what is coming
 *  rather than leaving a gap. */
export function ValuationSkeleton() {
  return (
    <div className="pad">
      <p className="fine" role="status">
        Reading XBRL financial data from EDGAR…
      </p>
    </div>
  );
}
