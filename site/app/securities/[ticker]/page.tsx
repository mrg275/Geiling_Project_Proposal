import TabStrip from "@/components/TabStrip";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import BusinessModel from "@/components/securities/BusinessModel";
import TradingRange from "@/components/securities/TradingRange";
import FilingsSection, { NoFilings } from "@/components/securities/FilingsSection";
import PriceChart from "@/components/securities/PriceChart";
import SecuritySearch from "@/components/securities/SecuritySearch";
import ValuationSection, { ValuationSkeleton } from "@/components/securities/ValuationSection";
import CompsSection, { CompsSkeleton } from "@/components/securities/CompsSection";
import TargetsSection, { TargetsSkeleton } from "@/components/securities/TargetsSection";
import DebatesSection from "@/components/securities/DebatesSection";
import {
  REAL_SECTIONS,
  SECTIONS,
  type SectionId,
} from "@/components/securities/SecuritySections";
import { book } from "@/lib/data";
import { direction, marketCap, pct, shareCount, usd0, usd2 } from "@/lib/format";
import { isLive, priceHistory, quoteFor, tradingStats } from "@/lib/market";
import { edgarSymbol } from "@/lib/market/symbols";
import { positionFor, weight } from "@/lib/portfolio";
import { sharesOutstanding } from "@/lib/sec/facts";
import { company, type Company } from "@/lib/sec/submissions";
import { isFund, resolve } from "@/lib/sec/tickers";
import { brokerNames, securityName } from "@/lib/securities/name";

export async function generateMetadata({ params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = await params;
  const symbol = edgarSymbol(ticker);
  // The same resolver the body uses. EDGAR's fund index carries no names, so
  // `registrant.name` is "" for an ETF — and `?? ` keeps an empty string,
  // which titled VOO's page "VOO" while the page itself said "Vanguard S&P
  // 500 ETF".
  const [registrant, broker] = await Promise.all([
    resolve(symbol).catch(() => null),
    brokerNames(),
  ]);
  const name = securityName({
    ticker: symbol,
    edgar: registrant?.name,
    broker: broker[symbol],
    fund: isFund(registrant),
  });
  return { title: name ? `${symbol} · ${name}` : symbol };
}

/** Vercel's default function ceiling is well under what a cold Comps read
 *  costs: the peer table is several multi-megabyte EDGAR documents, and the
 *  first reader of a large filer pays for all of them. Sixty seconds is the
 *  most a Hobby deployment will grant, and `MAX_PEERS` in lib/sec/peers.ts is
 *  set so the slowest code measured lands inside it with room to spare. The
 *  two numbers are a pair — moving either one without the other is how this
 *  page starts timing out on banks. */
export const maxDuration = 60;

export default async function SecurityPage({
  params,
  searchParams,
}: {
  params: Promise<{ ticker: string }>;
  searchParams: Promise<{ section?: string }>;
}) {
  const [{ ticker }, { section }] = await Promise.all([params, searchParams]);
  const symbol = edgarSymbol(ticker);
  // "BRK.B" is what a person types and "BRK-B" is what EDGAR calls it. One
  // page, one spelling, so the dotted form redirects rather than 404ing.
  if (symbol !== ticker.toUpperCase()) {
    redirect(`/securities/${symbol}${section ? `?section=${section}` : ""}`);
  }

  // Identity comes from EDGAR's ticker index: any of 10,400 registrants, not
  // the eleven in the sample book.
  const registrant = await resolve(symbol).catch(() => null);
  // Still sample data: price, the book position, and the research sections.
  const entry = book.universe.find((u) => u.ticker === symbol);
  if (!registrant && !entry) notFound();

  // A fund is not in that index. EDGAR keeps mutual funds and ETFs in a
  // separate one, keyed by series and class rather than by ticker, so VOO —
  // which is a position in this book — resolves to nothing. The page still has
  // to open, on what the book knows.
  const identity = registrant ?? { ticker: symbol, cik: "", name: entry?.name ?? symbol };

  let profile: Company | null = null;
  let profileError: string | null = null;
  if (registrant) {
    try {
      profile = await company(registrant.cik);
    } catch (error) {
      // The raw message is for the server log. The page says what it knows:
      // the filings could not be read, the rest of the page still stands.
      console.error(`filings: ${registrant.cik}:`, error instanceof Error ? error.message : error);
      profileError =
        "EDGAR did not answer. Reload in a minute, or open the";
    }
  }
  const sample = book.securities[symbol];
  const held = positionFor(symbol);

  const active: SectionId = SECTIONS.some((s) => s.id === section)
    ? (section as SectionId)
    : "filings";

  // Price, history and share count in parallel: three sources, none of which
  // should hold up the others. The market layer decides whether a live source
  // or the sample generator answers, and says which in the provenance it hands
  // back — which is what the tile and the chart caption print.
  // When the market layer throws it is because the source failed, not because
  // the symbol has no history — and those are different sentences.
  let priceError: string | null = null;
  const keep = (error: unknown) => {
    if (!priceError) console.error(`price: ${symbol}:`, error instanceof Error ? error.message : error);
    priceError ??= "unavailable";
    return null;
  };

  const [quote, history, stats, shares, broker] = await Promise.all([
    quoteFor(symbol).catch(keep),
    priceHistory(symbol, "6m").catch(keep),
    tradingStats(symbol).catch(keep),
    registrant && !isFund(registrant)
      ? sharesOutstanding(registrant.cik).catch(() => null)
      : Promise.resolve(null),
    brokerNames(),
  ]);

  // Funds are named by the broker or by the book; companies by EDGAR. The
  // registrant behind VOO is "Vanguard Index Funds", which is true and not
  // what anyone is looking for.
  const fund = isFund(registrant);
  const name = securityName({
    ticker: symbol,
    edgar: profile?.name ?? registrant?.name,
    broker: broker[symbol],
    fund,
  });

  // A market cap is a live price times a share count, and the share count is
  // free from XBRL. Falling back to the sample figure is why NVIDIA used to
  // read $4.48T whatever the market did.
  //
  // When it does fall back, the label has to say so. Until now the note under
  // this field explained why the computed figure was *missing* while a sample
  // figure sat above it — a determination printed as though it were fixed.
  const capComputed = Boolean(quote && shares);
  const capB =
    quote && shares ? (quote.price * shares.shares) / 1e9 : (entry?.marketCapB ?? null);

  // The time of the price, not of the request: a delayed feed means the two are
  // different, and the one that matters is when it traded.
  const stamp = (iso: string) =>
    new Date(iso)
      .toLocaleTimeString("en-US", {
        timeZone: "America/New_York",
        hour: "numeric",
        minute: "2-digit",
      })
      .replace("AM", "am")
      .replace("PM", "pm");

  // EDGAR lists one entry per ticker, not per venue, so a two-class filer
  // reported "NYSE, NYSE" and Alphabet reported Nasdaq four times.
  const venues = [...new Set(profile?.exchanges ?? [])];

  // What sits under the name: kind, industry, where it trades — each only when
  // there is something to say, so the line never starts or ends on a separator.
  const subtitle = [
    fund ? "fund or ETF" : null,
    profile?.industry ?? null,
    venues.length > 0 ? venues.join(", ") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  // An ETF is a fund whether or not EDGAR files it in the fund index: SPY is a
  // unit investment trust and sits in the *company* index, which had the page
  // saying it "needs price × shares outstanding" for something that has no
  // share count to find.
  const fundLike = fund || /\b(ETF|FUND|TRUST)\b/i.test(name);

  // The citation under the market cap: what fixed it, or why it is not fixed.
  const capNote =
    quote && shares
      ? `${shareCount(shares.shares)} ${
          shares.average ? "diluted avg shares" : "shares"
        } · ${shares.form || "filing"} · ${shares.asOf}${
          shares.tickers > 1 ? ` · ${shares.tickers} tickers at EDGAR` : ""
        }`
      : capB !== null
        ? "no share count to compute it"
        : fundLike
          ? "funds report holdings, not shares"
          : // Which half is missing, because they are different problems with
            // different fixes. Apple has 14.53bn shares in its FY2026 10-K and
            // no price here until a market-data key works, and this field
            // still read "no share count in EDGAR" — sending the reader to
            // look for something that was never missing.
            shares
            ? "no price to multiply the share count by"
            : "no share count in EDGAR";

  const priceNote = quote
    ? `${pct(quote.dayPct)} · ${
        quote.provenance.source === "sample"
          ? "sample"
          : quote.session === "open"
            ? `${stamp(quote.at)} ET`
            : "at the close"
      }`
    : priceError
      ? "price source failed"
      : isLive()
        ? "no quote for this symbol"
        : "no price source connected";

  return (
    <div className="md sel">
      <SecuritySearch selected={symbol} />

      <div className="grid">
        <section className="pane">
          <header>
            {/* The top bar carries the ticker, so this leads with the name
                instead of printing the symbol twice a hundred pixels apart. */}
            <h2>{name || identity.ticker}</h2>
            <span className="hint">{subtitle}</span>
          </header>

          {/* The catalogue label. Every field names the source that fixes it;
              a field this build invented is hatched, tagged, and says the word.
              See docs/design-direction.md. */}
          <div className="kv">
            <div>
              <div className="k">Last</div>
              <div className="v">{quote ? usd2(quote.price) : "—"}</div>
              <div className={`det ${quote ? direction(quote.dayPct) : ""}`}>{priceNote}</div>
              {quote?.outside && (
                <div className="det">
                  {quote.outside.label} {usd2(quote.outside.price)} {pct(quote.outside.pct)}
                </div>
              )}
            </div>

            <div className={capComputed ? undefined : "uncertain"}>
              <div className="k">
                Market cap
                {!capComputed && capB !== null && <span className="dtag">sample</span>}
              </div>
              <div className="v">{marketCap(capB)}</div>
              <div className="det">{capNote}</div>
            </div>

            {/* The only figure on this page asserting something about the
                reader's own money — and the book behind it is invented. */}
            <div className={held ? "uncertain" : undefined}>
              <div className="k">
                Held
                {held && <span className="dtag">sample</span>}
              </div>
              <div className="v">{held ? `${weight(held).toFixed(1)}%` : "—"}</div>
              <div className="det">
                {held ? (
                  <>
                    {/* A position value is the reader's money: the hide toggle covers it. */}
                    <span className="amt">{usd0(held.value)}</span>
                    {` · ${pct(held.totalPct)}`}
                  </>
                ) : (
                  "not in the book"
                )}
              </div>
            </div>

            {/* One slot, one meaning. This used to swap itself for a sample
                forward P/E whenever EDGAR had no fiscal year end, with no note
                at all in that case. */}
            <div>
              <div className="k">Fiscal year end</div>
              <div className="v">
                {profile?.fiscalYearEnd
                  ? `${profile.fiscalYearEnd.slice(0, 2)}/${profile.fiscalYearEnd.slice(2)}`
                  : "—"}
              </div>
              <div className="det">
                {profile?.cik ? (
                  <>
                    EDGAR · CIK{" "}
                    <span className="m">{profile.cik.replace(/^0+/, "")}</span>
                  </>
                ) : registrant ? (
                  "EDGAR did not answer"
                ) : (
                  "not an EDGAR registrant"
                )}
              </div>
            </div>
          </div>

          {history ? (
            <PriceChart symbol={symbol} initial={history} />
          ) : (
            <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
              <p className="fine">
                {priceError
                  ? "No price history: market data did not answer."
                  : isLive()
                    ? "No price history for this symbol."
                    : "No price history: outside the sample set, no market-data source."}
              </p>
            </div>
          )}

          {stats && <TradingRange stats={stats} price={quote?.price ?? null} />}

          <BusinessModel ticker={symbol} profile={profile} />
        </section>

        <section className="pane">
          {/* Valuation and Filings are drawn from a source — EDGAR, for any of
              the 10,400 registrants. The other three take the dagger, and the
              legend in the footer says what it means, so a reader learns the
              convention once and reads it everywhere. */}
          {SECTIONS.length === 1 ? (
            <header>
              <h2>{SECTIONS[0].label}</h2>
            </header>
          ) : (
            <TabStrip label="Research sections" active={active}>
              {SECTIONS.map((s) => (
                <Link
                  key={s.id}
                  href={`/securities/${symbol}?section=${s.id}`}
                  aria-current={s.id === active ? "page" : undefined}
                  scroll={false}
                >
                  {s.label}
                  {!REAL_SECTIONS.has(s.id) && (
                    <>
                      <span className="dag" aria-hidden="true">
                        {" †"}
                      </span>
                      <span className="sr"> — not yet determined, sample content</span>
                    </>
                  )}
                </Link>
              ))}
            </TabStrip>
          )}

          {active === "filings" ? (
            !registrant ? (
              <NoFilings fund={fundLike} />
            ) : profileError ? (
              <div className="pad">
                <p className="fine" role="status">
                  {profileError}
                  {registrant && (
                    <>
                      {" "}
                      <a
                        href={`https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${registrant.cik}&type=10-&dateb=&owner=include&count=40`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        EDGAR filing index
                      </a>
                    </>
                  )}
                </p>
              </div>
            ) : profile ? (
              <FilingsSection profile={profile} fund={fundLike} />
            ) : null
          ) : active === "valuation" ? (
            /* Its own Suspense boundary: EDGAR's company-facts document runs
               from 120KB to 560KB over the wire, and the rest of this page is
               already rendered by the time the first uncached read of a large
               filer comes back. Streaming it means the price, the chart and the
               tab strip paint immediately instead of waiting behind it. */
            <Suspense fallback={<ValuationSkeleton />}>
              <ValuationSection
                /* A fund's CIK belongs to the trust that files for it —
                   Vanguard Index Funds, for VOO — whose statements are not the
                   fund's. Nothing to query, so nothing is queried. */
                cik={registrant && !fund ? registrant.cik : null}
                symbol={symbol}
                price={quote?.price ?? null}
                priceSample={quote?.provenance.source === "sample"}
                shares={shares?.shares ?? null}
                capNote={capNote}
                fundLike={fundLike}
              />
            </Suspense>
          ) : active === "comps" ? (
            /* Same bargain as valuation: a peer set is several company-facts
               documents, so it streams in behind the rest of the page. */
            <Suspense fallback={<CompsSkeleton />}>
              <CompsSection
                cik={registrant && !fund ? registrant.cik : null}
                symbol={symbol}
                fundLike={fundLike}
              />
            </Suspense>
          ) : active === "targets" ? (
            <Suspense fallback={<TargetsSkeleton />}>
              <TargetsSection
                cik={registrant && !fund ? registrant.cik : null}
                symbol={symbol}
                price={quote?.price ?? null}
                priceSample={quote?.provenance.source === "sample"}
                shares={shares?.shares ?? null}
                fundLike={fundLike}
              />
            </Suspense>
          ) : (
            /* Debates. No Suspense: it reads nothing on load by design — the
               model runs behind a button, like every other paid pull. */
            <DebatesSection
              cik={registrant && !fund ? registrant.cik : null}
              symbol={symbol}
              name={name}
              fundLike={fundLike}
            />
          )}
        </section>
      </div>
    </div>
  );
}
