import { MINUS, multiple as asMultiple, pct, usd2 } from "@/lib/format";
import { tradingStats } from "@/lib/market";
import type { TradingStats } from "@/lib/market/types";
import { financials, priceRatios, type Figure, type Financials } from "@/lib/sec/financials";
import { ladder, placeInRange, reverse } from "@/lib/sec/implied";

/** The Targets tab: what the current price implies about the filed figures,
 *  and what a range of multiples implies about the price.
 *
 *  **It is not analyst consensus, and that is the point.** The obvious content
 *  for a tab with this name is "Morgan Stanley, $180, Overweight", and the
 *  sample version printed exactly that. Real consensus targets are licensed
 *  data sitting behind a paid feed this project does not have, and every way of
 *  getting them without one — scraping a broker, guessing, asking a model to
 *  recall them — ends with a real firm's name beside a number that firm never
 *  published. So there is no analyst anywhere in this file, not even as a
 *  placeholder, and the first thing the section says on screen is that there
 *  is not.
 *
 *  What is here instead is the half of a price target that can be done
 *  honestly. A target is a multiple applied to an earnings figure: the
 *  multiple is an opinion, the earnings are a fact. The facts come from
 *  `lib/sec/financials.ts` — one filed fiscal year, with the XBRL tag behind
 *  every figure — and the arithmetic from `lib/sec/implied.ts`. The opinion is
 *  left to the reader, which is why the ladder shows a range of multiples and
 *  recommends none of them.
 *
 *  Three readings, in the order a reader needs them:
 *
 *  1. **The ladder.** What round multiples imply for the price, with the
 *     company's own multiple inserted and marked so today's row is visible
 *     rather than something to work out.
 *  2. **The reverse.** What today's price asks of the earnings — the same
 *     division with the unknown moved to the other side.
 *  3. **The 52-week range.** The one band on this tab that is not arithmetic
 *     at all: real daily bars from the market layer, which is why it is the
 *     only context here that holds whatever the filings say.
 */

interface Props {
  /** The registrant's CIK, or null when there is nothing to query: a fund, or
   *  a symbol that is not an EDGAR filer. */
  cik: string | null;
  symbol: string;
  /** Last trade, from the market layer. Null when no source answered. */
  price: number | null;
  /** True when the price is the sample generator's, not a live quote.
   *
   *  It has to travel with the price, and it matters more here than anywhere
   *  else on the page. Every row of the ladder is a multiple *of a price*, so
   *  an invented price makes each one hypothetical twice over: an illustrative
   *  multiple on a number no market produced. The section says so rather than
   *  printing eleven decimal-accurate dollar figures that look researched. */
  priceSample: boolean;
  /** Shares outstanding, from `lib/sec/facts.ts`. Not divided into anything
   *  here — it is what lets `priceRatios` cross-check the per-share figure
   *  against net income, which is the check that stops a Class A EPS being
   *  divided into a Class B price. */
  shares: number | null;
  /** An ETF, mutual fund or trust: it files holdings, not statements. */
  fundLike: boolean;
}

/** "$8.98", "€1.24". Per-share figures want their cents, and the currency is
 *  the filer's: a few hundred registrants report in euros or Canadian dollars
 *  using us-gaap tags. */
function perShare(n: number, currency: string): string {
  const out = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
  return out.replace("-", MINUS);
}

/** The tag that fixed a figure, and the filing when it is not the one the
 *  block header names. Same idiom as the Valuation tab, for the same reason:
 *  tag choice is the judgement, so it should be auditable from the screen. */
function cite(f: Figure, periodFiled: string): string {
  const tag = f.from ?? f.tag;
  return f.filed && f.filed !== periodFiled ? `${tag} · ${f.form} filed ${f.filed}` : tag;
}

export default async function TargetsSection({
  cik,
  symbol,
  price,
  priceSample,
  shares,
  fundLike,
}: Props) {
  if (!cik) {
    return (
      <Unavailable
        symbol={symbol}
        reason={
          fundLike
            ? "A fund files the securities it holds, not revenue and earnings of its own. There is no per-share earnings figure to put a multiple on, so there is nothing here to compute — the multiple you would want is the one on each company inside it."
            : "Not an SEC registrant, so there are no filed earnings to read a multiple against."
        }
      />
    );
  }

  let data: Financials;
  try {
    data = await financials(cik);
  } catch (error) {
    // Stated, not swallowed. A blank panel here is indistinguishable from a
    // company whose earnings cannot support a multiple, and those are
    // different sentences.
    console.error(`targets: ${cik}:`, error instanceof Error ? error.message : error);
    return (
      <div className="pad">
        <p className="fine" role="status">
          EDGAR did not answer, so there is no filed earnings figure to work from and nothing below
          would mean anything. Reload in a minute, or read the{" "}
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
          // SPY is this branch rather than the one above: it is a unit
          // investment trust, which EDGAR files in the *company* index, so it
          // arrives with a CIK and no earnings behind it.
          fundLike
            ? "A fund or trust: it files the securities it holds, not earnings of its own, so there is no per-share figure for a multiple to be a multiple of."
            : (data.reason ?? "No financial statements in EDGAR's XBRL data for this filer.")
        }
      />
    );
  }

  // The 52-week range is the only figure on this tab that is not arithmetic on
  // a filing, and the only one that survives a missing EPS — so it is fetched
  // whatever the rest of the section can do. The page already asked for the
  // same stats for the header track, so this is a cache read, not a second
  // call to the market.
  //
  // Null means the source has nothing for this symbol; "failed" means it was
  // asked and did not answer. Two different sentences on screen, so they stay
  // two different values here.
  const year = await tradingStats(symbol).catch((error: unknown) => {
    console.error(`targets stats: ${symbol}:`, error instanceof Error ? error.message : error);
    return "failed" as const;
  });
  const stats = year === "failed" ? null : year;

  // `priceRatios` rather than a division of my own: it already refuses the
  // three cases where price ÷ EPS is not a multiple of anything — a foreign
  // filer reporting in its own currency, a per-share figure that does not
  // reconcile with net income (Berkshire's Class A EPS against a Class B
  // price), and a missing price. Reproducing that logic here would be a second
  // place for it to be wrong.
  const ratios = priceRatios(data, price, shares);
  const eps = data.eps;
  const rungs = ratios.pe !== null && eps && price !== null ? ladder(price, eps.value) : null;
  const rev = rungs && eps && price !== null ? reverse(price, eps.value, rungs) : null;

  const epsLabel = data.epsBasic ? "basic EPS" : "diluted EPS";
  const sampled = priceSample && price !== null;
  const tag = sampled ? <span className="dtag">sample</span> : null;

  // What the ladder's span looks like against the real year's range: the one
  // place on the tab where arithmetic meets a figure that is not arithmetic.
  // Computed here rather than in the JSX because `stats` is reassigned above
  // and does not narrow inside a closure.
  const band =
    rungs && stats
      ? {
          low: rungs.rungs[0].price,
          high: rungs.rungs[rungs.rungs.length - 1].price,
          outside: rungs.rungs.filter((r) => r.price > stats.high52 || r.price < stats.low52)
            .length,
          total: rungs.rungs.length,
        }
      : null;

  // Why there is no ladder, when there is none — and in this order, not
  // `priceRatios.blocked`'s.
  //
  // That field answers for three ratios at once and reports the first thing
  // missing for any of them, which is the wrong answer here more often than it
  // looks: a filer with no per-share tag and no share count in EDGAR has
  // `blocked` set to "no share count to size the company by", and a P/E needs
  // no share count at all. Sending a reader to look for a figure that would
  // not have helped is its own small dishonesty. So the price and the earnings
  // are checked here, in the order they are divided, and `blocked` answers only
  // for the two cases it is the authority on: a foreign reporting currency, and
  // a per-share figure that does not reconcile with net income.
  //
  // The filing is checked before the price, which is the opposite of the order
  // they are divided in, and deliberately. A loss-making filer with no price
  // has two reasons for having no ladder, and only one of them goes away: say
  // "no price" and the sentence implies that a working market feed would give
  // this company a P/E. It would not. The reason that holds whatever the market
  // does is the one to print, and the missing price is already stated in the
  // tile above it.
  const why: { kind: "price" | "loss" | "no-eps" | "unknown" } | { kind: "other"; note: string } =
    !eps
      ? { kind: "no-eps" }
      : eps.value <= 0
        ? { kind: "loss" }
        : price === null
          ? { kind: "price" }
          : ratios.blocked
            ? { kind: "other", note: ratios.blocked }
            : { kind: "unknown" };

  return (
    <>
      {/* First thing on the tab, before any number. A reader arriving at a tab
          called Targets is expecting analyst targets; they have to be told they
          are not looking at them before they read a dollar figure, not after. */}
      <div className="pad-b tgt-lead">
        <p className="fine">
          <b>These are not analyst price targets.</b> Analyst consensus is licensed data and this
          build has no feed for it, so no firm, rating or target appears anywhere below: none was
          consulted and none is quoted. What follows is arithmetic on the figures {symbol} filed
          with the SEC — what a range of multiples implies for the price, and what today&apos;s
          price implies about earnings. The multiples are illustrative, chosen around the one the
          shares trade at today. None of them is a forecast, and none of them is a view on what the
          shares are worth.
        </p>
      </div>

      <div className="kv">
        <div className={sampled ? "uncertain" : undefined}>
          <div className="k">Price{tag}</div>
          <div className="v">{price === null ? "—" : usd2(price)}</div>
          <div className="det cite">
            {price === null
              ? "no market-data source answered"
              : sampled
                ? "generated by the sample price source; no market feed answered"
                : "last trade from the market layer"}
          </div>
        </div>

        <div>
          <div className="k">FY{period.fy} {epsLabel}</div>
          <div className="v">{eps ? perShare(eps.value, currency) : "—"}</div>
          <div className="det cite">
            {eps
              ? cite(eps, period.filed)
              : // Berkshire is this row: it reports earnings per Class A and
                // per Class B share, and both facts carry dimensions, so
                // neither reaches us undimensioned.
                "no undimensioned per-share earnings tag in this filing"}
          </div>
        </div>

        <div className={sampled && ratios.pe !== null ? "uncertain" : undefined}>
          <div className="k">Multiple today{ratios.pe !== null && tag}</div>
          <div className="v">{asMultiple(ratios.pe)}</div>
          <div className="det cite">
            {ratios.pe !== null
              ? `price ÷ FY${period.fy} ${epsLabel}`
              : why.kind === "loss"
                ? `FY${period.fy} was a loss`
                : why.kind === "no-eps"
                  ? "no per-share earnings to divide into"
                  : why.kind === "price"
                    ? "no price to divide in"
                    : why.kind === "other"
                      ? why.note
                      : "no multiple, and no reason given — a bug"}
          </div>
        </div>
      </div>

      {/* The filing the whole tab stands on, said once. Same line as the
          Valuation tab, because it is the same fiscal year read out of the same
          derivation — two tabs quoting one filing two ways would be two places
          to disagree. */}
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
            style={{ flex: "none", whiteSpace: "nowrap" }}
          >
            On EDGAR →
          </a>
        </div>
        {period.stale && (
          <p className="fine" style={{ marginTop: 8 }} role="status">
            This is the newest annual report EDGAR holds for {symbol}, and it is over eighteen
            months old. Every multiple below is read against earnings that old.
          </p>
        )}
        {data.rescaled && (
          <p className="fine" style={{ marginTop: 8 }} role="status">
            {symbol} filed this same period earlier ({data.rescaled}) with the same digits and a
            different number of zeros, so the scale of the earnings figure is in doubt — and a
            multiple inherits that doubt whole. Which of the two filings is right cannot be told
            from the filing data.
          </p>
        )}
      </div>

      {rungs && rev && eps && price !== null ? (
        <>
          <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
            <div className="m2">
              <span>What a multiple implies for the price{tag}</span>
              <span>
                on {perShare(eps.value, currency)} a share
              </span>
            </div>

            <table className="tgt">
              <thead>
                <tr>
                  <th scope="col">Multiple</th>
                  <th scope="col">Implied price</th>
                  <th scope="col">vs today</th>
                </tr>
              </thead>
              <tbody>
                {rungs.rungs.map((rung) => (
                  <tr key={rung.multiple} className={rung.now ? "tgt-now" : undefined}>
                    <th scope="row" className="m">
                      {asMultiple(rung.multiple)}
                      {rung.now && <span className="tgt-tag">today</span>}
                    </th>
                    <td className="n">{usd2(rung.price)}</td>
                    {/* Deliberately uncoloured. Red and green on this page mean
                        a price moved; nothing moved here, and tinting a
                        hypothesis the colour of a real gain is the one thing
                        this section is most trying not to do. */}
                    <td className="n tgt-d">{rung.now ? "—" : pct(rung.fromPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="fine" style={{ marginTop: 10 }}>
              Each row is {asMultiple(rungs.step)} apart, chosen around {symbol}&apos;s own{" "}
              {asMultiple(rungs.now)} rather than from a fixed list — a 10/15/20/25 ladder is five
              rows of nothing for a company trading at {asMultiple(rungs.now)}. The marked row is
              the multiple the shares trade at today; the others are arithmetic on the same filed
              earnings, not estimates of where the price is going.
              {sampled && (
                <>
                  {" "}
                  <b>
                    And the price they are measured against is generated, not quoted
                  </b>
                  , so every figure in this column is hypothetical twice over: an illustrative
                  multiple on a price no market produced.
                </>
              )}
            </p>
          </div>

          <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
            <div className="m2">
              <span>What today&apos;s price asks of the earnings{tag}</span>
            </div>
            <p className="fine">
              At {usd2(price)}, {symbol} trades at {asMultiple(rev.now)} the{" "}
              {perShare(eps.value, currency)} of FY{period.fy} {epsLabel} it filed. Read the other
              way: at that multiple, each additional dollar of annual earnings per share carries
              about {usd2(rev.perDollar)} of price.
            </p>
            <p className="fine" style={{ marginTop: 8 }}>
              For today&apos;s price to be {asMultiple(rev.reference)} earnings — the lowest rung
              above, a round number rather than a judgement about this company — FY{period.fy}{" "}
              {epsLabel} would have had to be {perShare(rev.epsNeeded, currency)} instead of{" "}
              {perShare(eps.value, currency)}, {pct(rev.move)} on the figure {symbol} actually
              filed. That is what the price is asking of the earnings. Whether they get there is
              the judgement this tab leaves to you.
            </p>
          </div>
        </>
      ) : (
        <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
          <div className="m2">
            <span>No multiple to build a ladder on</span>
          </div>
          <p className="fine">
            {why.kind === "loss" && eps ? (
              <>
                FY{period.fy} was a loss: {symbol} filed {perShare(eps.value, currency)} a share (
                {cite(eps, period.filed)}). A multiple of negative earnings implies a negative
                price, so there is no ladder here and no range of multiples below. Nothing is
                substituted for it either — a multiple of revenue would divide cleanly and answer a
                different question, what the market pays for sales rather than for earnings, so
                printing one under this heading would be the mislabelling the tab exists to avoid.
              </>
            ) : why.kind === "no-eps" ? (
              <>
                {symbol}&apos;s filing carries no undimensioned per-share earnings tag, so there is
                no earnings figure for a multiple to be a multiple of; filers reporting per share
                class land here. Nothing is substituted for it — a multiple of revenue is a
                different measure, and printing one under this heading would be the mislabelling the
                tab exists to avoid.
              </>
            ) : why.kind === "price" ? (
              <>
                {/* The earnings are there and the price is not: a different
                    problem with a different fix, so it reads differently.
                    Sending a reader to look for a filing that is already on
                    screen above would be the wrong direction entirely. */}
                The filed earnings are above; what is missing is the other half of the division. No
                market-data source answered for {symbol}, and the ladder and the reading under it
                are both price ÷ earnings, so neither can be drawn until a price can be.
              </>
            ) : why.kind === "other" ? (
              <>
                A multiple cannot honestly be taken here: {why.note}. The filed figures above stand
                — they are what {symbol} reported — but dividing a price into them would produce a
                number that looks like a multiple and is not one.
              </>
            ) : (
              <>There is no multiple to show, and no stated reason for it — treat that as a bug.</>
            )}
          </p>
        </div>
      )}

      {/* Real data, from real bars, and the only thing on the tab that is not
          division. It stays even when the ladder cannot be drawn: a
          loss-making company still has a year of prices, and that is context a
          reader can use. */}
      <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
        {stats ? (
          <RealRange stats={stats} price={price} band={band} currency={currency} />
        ) : (
          <>
            <div className="m2">
              <span>52-week range</span>
            </div>
            <p className="fine" role="status">
              {year === "failed"
                ? "The market-data source did not answer, so the year's range cannot be shown. It is the one figure on this tab that is not arithmetic, and inventing a band in its place would be worse than leaving the space empty."
                : `No daily bars for ${symbol} from any connected source, so there is no range to place the price in.`}
            </p>
          </>
        )}
      </div>

      {/* What the tab does not claim, once more at the end, because the top of
          the panel is scrolled off by the time a reader reaches the figures on
          a phone. */}
      <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
        <p className="fine">
          Nothing above is a price target, a recommendation, or an estimate of future earnings.
          Every filed figure is read from {symbol}&apos;s own XBRL data at the fiscal year named
          above, with the tag that fixed it printed beside it; everything else on this tab is one
          division of those figures by a multiple chosen for being round. Real consensus targets
          would need a licensed estimates feed, and until there is one this tab will keep showing
          the arithmetic instead of guessing at the opinions.
        </p>
      </div>
    </>
  );
}

/** Where the price sits in its year, from the market layer's daily bars, plus
 *  what the ladder's span looks like against it.
 *
 *  Deliberately a repeat of the header's range track rather than a shared
 *  component: the header answers "where is this price", and this answers "is
 *  the ladder above asking for a price this stock has never traded at", which
 *  needs the ladder. */
function RealRange({
  stats,
  price,
  band,
  currency,
}: {
  stats: TradingStats;
  price: number | null;
  band: { low: number; high: number; outside: number; total: number } | null;
  currency: string;
}) {
  const at = placeInRange(price, stats.low52, stats.high52);
  const sample = stats.provenance.source === "sample";

  return (
    <>
      <div className="m2">
        <span>
          {stats.partial ? `Range over ${stats.sessions} sessions` : "52-week range"}
          {stats.intraday ? "" : " (closes)"}
          {sample && <span className="dtag">sample</span>}
        </span>
        <span>{at === null ? "" : `${at.toFixed(0)}% of the way up`}</span>
      </div>
      <div className="rng">{at !== null && <i style={{ left: `${at}%` }} />}</div>
      <div className="m2">
        <span>{usd2(stats.low52)}</span>
        <span>{usd2(stats.high52)}</span>
      </div>
      <p className="fine" style={{ marginTop: 8 }}>
        {/* The band comparison only holds when the two are the same currency:
            a euro-filed EPS times a multiple is not comparable to a dollar
            range, and `priceRatios` has already blocked the ladder in that
            case — so if there is a band here, the currencies match. */}
        {band && currency === "USD" && (
          <>
            The ladder above spans {usd2(band.low)} to {usd2(band.high)}
            {band.outside === 0
              ? ", every row of it inside that range"
              : band.outside === band.total
                ? ", every row of it outside that range"
                : `, ${band.outside} of its ${band.total} rows outside that range`}
            .{" "}
          </>
        )}
        {sample
          ? `The range itself is generated: ${stats.provenance.note} It is the figure on this tab that would otherwise be real, and with no feed connected it is not.`
          : `${stats.provenance.note}. Drawn from ${stats.sessions} daily bars — real prices, whatever the filings say.`}
      </p>
    </>
  );
}

/** Nothing to compute, and why. Not an error: a fund has no earnings per share
 *  to put a multiple on, which is an answer. */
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
        <b>These are not analyst price targets</b>, here or anywhere on this tab — this build has
        no consensus feed and does not invent one.
      </p>
      <p className="fine" style={{ marginTop: 8 }}>
        And there is no arithmetic to put in their place for {symbol}. {reason}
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

/** The streaming fallback. The same company-facts document the Valuation tab
 *  reads, which runs to several megabytes for a large filer — the rest of the
 *  page is painted by then, so this says what is coming rather than leaving a
 *  gap. */
export function TargetsSkeleton() {
  return (
    <div className="pad">
      <p className="fine" role="status">
        Reading the filed earnings from EDGAR…
      </p>
    </div>
  );
}
