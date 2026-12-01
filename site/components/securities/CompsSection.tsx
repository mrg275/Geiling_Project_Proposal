import Link from "next/link";
import { MINUS, marketCap, multiple, pct } from "@/lib/format";
import { comps, type PricedComps, type PricedPeer } from "@/lib/sec/peers";
import { grossMargin, revenueGrowth, type Figure } from "@/lib/sec/financials";

/** The Comps tab: the subject company beside five other filers EDGAR groups
 *  with it, every column read from a filing.
 *
 *  The honesty problem this section has and the Valuation tab does not is the
 *  peer set itself. A figure can be cited to a tag; "these are its peers"
 *  cannot be cited to anything, because nobody filed it. What EDGAR actually
 *  knows is narrower and duller: which registrants it has filed under the same
 *  SIC code. So that is what the table is, and the line above it says exactly
 *  that in words — same code, not necessarily the same business — because a
 *  reader who takes an industry code for a curated comparison set will trust a
 *  number this page never claimed.
 *
 *  Each row carries its own fiscal period. Peers do not share a fiscal
 *  calendar — NVIDIA's year ends in January and Texas Instruments' in
 *  December — and a table that printed one period in its header would be
 *  claiming a comparability it does not have.
 *
 *  A column with no tag for a filer is an em dash and a reason, never a zero
 *  and never an estimate. See `lib/sec/peers.ts` for how the set is drawn and
 *  what it costs.
 */

interface Props {
  /** Null for a fund and for anything not in EDGAR's registrant index. */
  cik: string | null;
  symbol: string;
  fundLike: boolean;
}

/** "$478.8B", "€32.7B". Currency-aware because a peer may file in another
 *  one: `financials.ts` reads whatever the filer reports in, and an unlabelled
 *  euro in a column of dollars is a wrong number. */
function money(n: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  })
    .format(n)
    .replace("-", MINUS);
}

function perShare(n: number, currency: string): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .format(n)
    .replace("-", MINUS);
}

/** A level, unsigned: a margin is not a direction. Same rule as the Valuation
 *  tab, where the reasoning is written out. */
function level(n: number): string {
  const magnitude = Math.abs(n).toFixed(1);
  return (Number(magnitude) === 0 ? "" : n < 0 ? MINUS : "") + magnitude + "%";
}

/** The tag that fixed a figure, or the subtraction that produced it. */
const cite = (f: Figure) => f.from ?? f.tag;

/** One cell: a figure, or an em dash with the reason underneath it. The reason
 *  is not optional — a blank cell is indistinguishable from a zero, and this
 *  whole tab exists to keep those two apart. */
function Cell({ value, note, tone }: { value: string | null; note: string; tone?: string }) {
  return (
    <td className={`n ${value === null ? "" : (tone ?? "")}`}>
      <span style={value === null ? { color: "var(--faint)" } : undefined}>{value ?? "—"}</span>
      <span className="un">{note}</span>
    </td>
  );
}

function Row({ peer }: { peer: PricedPeer }) {
  const { fin, ratios } = peer;
  const period = fin.period;
  const currency = fin.currency;
  const amount = (n: number) => money(n, currency ?? "USD");

  const growth = revenueGrowth(fin);
  const margin = grossMargin(fin);

  return (
    <tr className={peer.subject ? "me" : undefined}>
      <td>
        <Link className="cell" href={`/securities/${peer.ticker}`}>
          <span className="tk">{peer.ticker}</span>
          <span className="co">{peer.name}</span>
          <span className="un">
            {period
              ? `FY${period.fy} · ${period.form} · year ended ${period.end}`
              : (fin.reason ?? "no filed statements in EDGAR's XBRL data")}
          </span>
        </Link>
      </td>

      <Cell
        value={ratios.marketCap === null ? null : marketCap(ratios.marketCap / 1e9)}
        note={
          ratios.marketCap !== null && peer.shares
            ? `${peer.priceSample ? "sample price" : "price"} × ${peer.shares.tag.replace(/^.*:/, "")}`
            : peer.price === null
              ? "no price answered"
              : "no share count in EDGAR"
        }
      />

      <Cell
        value={multiple(ratios.pe)}
        note={
          ratios.pe !== null && fin.eps
            ? `on FY${period?.fy} ${fin.epsBasic ? "basic" : "diluted"} EPS ${perShare(fin.eps.value, currency ?? "USD")}`
            : (ratios.blocked ??
              (fin.eps && fin.eps.value <= 0
                ? "the year was a loss"
                : "no per-share earnings tagged"))
        }
      />

      <Cell
        value={fin.revenue ? amount(fin.revenue.value) : null}
        note={fin.revenue ? cite(fin.revenue) : "no revenue tag for this year"}
      />

      <Cell
        value={growth === null ? null : pct(growth)}
        tone={growth === null ? undefined : growth > 0 ? "up" : growth < 0 ? "down" : "flat"}
        note={
          growth !== null && fin.priorRevenue
            ? `on ${amount(fin.priorRevenue.value)} a year earlier`
            : "no prior year under the same tag"
        }
      />

      <Cell
        value={margin === null ? null : level(margin)}
        note={
          margin !== null && fin.grossProfit
            ? `${amount(fin.grossProfit.value)} · ${cite(fin.grossProfit)}`
            : "no GrossProfit or CostOfRevenue tag"
        }
      />
    </tr>
  );
}

/** What the set is, and what it is not. The most important paragraph on the
 *  tab: everything below it is arithmetic, and this is the only claim. */
function Provenance({ data, symbol }: { data: PricedComps; symbol: string }) {
  const peers = data.rows.length - 1;
  const code = data.industry ? `${data.sic} (${data.industry})` : data.sic;

  return (
    <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
      <p className="fine">
        {peers > 0 ? (
          <>
            Peers are {peers} of the other 10-K filers EDGAR files under SIC {code}
            {data.filers !== null && (
              <>
                {" "}
                — {data.partial ? "at least " : ""}
                {data.filers.toLocaleString("en-US")} filers in all, of which {data.listed} still
                carry a ticker in EDGAR&apos;s company index
              </>
            )}
            . <strong>Same code, not necessarily the same business.</strong> EDGAR assigns the code,
            not this page; the five shown are the largest of those by position in EDGAR&apos;s own
            company index, which is a ranking and not a figure.
          </>
        ) : (
          (data.note ?? `No peer group for ${symbol}.`)
        )}{" "}
        {data.listingUrl && (
          <a href={data.listingUrl} target="_blank" rel="noopener noreferrer">
            The whole listing on EDGAR →
          </a>
        )}
      </p>

      <p className="fine" style={{ marginTop: 8 }}>
        Every figure is read from that filer&apos;s own XBRL data at its own latest annual period,
        which is printed in its row: the fiscal years do not line up, and nothing here is restated
        to a common calendar. Revenue, gross profit and EPS carry the us-gaap tag that answered.
        Market cap is a live price times a share count from EDGAR, so it is the one column that is
        not filed{data.anySample ? ", and no market-data source answered — those prices, and the P/E and market cap built on them, are samples" : ""}.
        Nothing is estimated and there are no forward figures.
      </p>

      {data.dropped.length > 0 && (
        <p className="fine" style={{ marginTop: 8 }} role="status">
          {data.dropped.length} peer{data.dropped.length === 1 ? "" : "s"} dropped:{" "}
          {data.dropped.map((d) => `${d.ticker} (${d.why})`).join("; ")}. The rows above are the
          ones EDGAR answered for.
        </p>
      )}
    </div>
  );
}

export default async function CompsSection({ cik, symbol, fundLike }: Props) {
  if (!cik) {
    return (
      <div className="pad">
        <p className="fine">
          No peer set for {symbol}.{" "}
          {fundLike
            ? "A fund has no peer group of this kind: EDGAR groups registrants by industry code, " +
              "and a fund's CIK belongs to the trust that files for it rather than to the fund, so " +
              "there is no industry grouping to read."
            : "This symbol is not an SEC registrant, so EDGAR has not grouped it with anything."}
        </p>
      </div>
    );
  }

  let data: PricedComps;
  try {
    data = await comps(cik, symbol);
  } catch (error) {
    // Stated, not swallowed: a silent blank here is indistinguishable from an
    // industry with no other filers in it.
    console.error(`comps: ${cik}:`, error instanceof Error ? error.message : error);
    return (
      <div className="pad">
        <p className="fine" role="status">
          EDGAR did not answer, so no peer figures can be shown. Reload in a minute, or read{" "}
          <a
            href={`https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${Number(
              cik,
            )}&type=10-K&dateb=&owner=include&count=10`}
            target="_blank"
            rel="noopener noreferrer"
          >
            the filings themselves
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="tw comps">
        <table>
          <thead>
            <tr>
              <th>Company</th>
              <th>Market cap</th>
              <th>P/E</th>
              <th>Revenue</th>
              <th>Revenue growth</th>
              <th>Gross margin</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((peer) => (
              <Row key={peer.cik} peer={peer} />
            ))}
          </tbody>
        </table>
      </div>
      <Provenance data={data} symbol={symbol} />
    </>
  );
}

/** The streaming fallback. Six company-facts documents is the slowest read on
 *  this page by a distance, and the rest of it is already painted. */
export function CompsSkeleton() {
  return (
    <div className="pad">
      <p className="fine" role="status">
        Reading peer filings from EDGAR…
      </p>
    </div>
  );
}
