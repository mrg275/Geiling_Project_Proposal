/** A peer set for any registrant, built out of EDGAR and nothing else.
 *
 *  This is what makes the Comps tab real. Every figure in the table is read
 *  from a peer's own XBRL filing data by `financials.ts`, at that peer's own
 *  latest annual period — nothing here is typed in, estimated or interpolated.
 *
 *  ## Where the peers come from, and what that does and does not mean
 *
 *  EDGAR assigns every registrant one SIC code and will list the others
 *  sharing it: `browse-edgar?action=getcompany&SIC=3674&type=10-K&output=atom`
 *  returns one Atom entry per filer carrying a `<cik>`, a `<name>` and the
 *  code itself. Verified against the live service; it needs the same declared
 *  User-Agent as the rest of `lib/sec/`, and `client.ts` supplies it.
 *
 *  **An SIC grouping is not a curated peer set, and the page says so.** SIC
 *  3674 is "Semiconductors & Related Devices", which puts NVIDIA beside both
 *  AMD and a solar-tracker manufacturer; SIC 6021 is "National Commercial
 *  Banks", which is 1,057 filers deep. Same code, not necessarily the same
 *  business. A reader who mistakes one for the other will draw conclusions the
 *  data does not support, so the provenance line names the code, EDGAR's own
 *  description of it, and the fact that membership is EDGAR's judgement.
 *
 *  Two filters stand between that listing and the table:
 *
 *  1. **Still listed.** EDGAR's listing is alphabetical and permanent: the
 *     first three entries under SIC 3674 are 3DLABS, Acacia Communications and
 *     ACTEL, all acquired or delisted years ago. Intersecting with EDGAR's own
 *     company-ticker index drops them, because that file holds only
 *     registrants with a current ticker.
 *  2. **Largest first.** The same index's row order runs largest first — the
 *     property `tickers.ts` relies on to put Microsoft above Microalgo. It is
 *     undocumented, so it is used the same way here: as the ranking that picks
 *     five names out of five hundred, never as a figure on screen. Venue beats
 *     it — a Nasdaq or NYSE listing is preferred to the OTC tail.
 *
 *  ## The budget
 *
 *  A peer costs one `companyfacts` document, which runs from 1.5MB to 8MB.
 *  Five peers plus the subject is the ceiling, they are fetched three at a
 *  time rather than six at once, and **only the derived table is cached** —
 *  about 15KB for six rows, under a versioned key for twelve hours. The raw
 *  payloads are never cached; parking 48MB per industry on a Vercel /tmp disk
 *  is not a cache, it is a liability.
 *
 *  Prices sit outside that cache deliberately. The filed figures are fixed
 *  once filed, and a market cap twelve hours stale is a market cap that lies
 *  quietly. So the twelve-hour entry holds only what EDGAR filed, and the
 *  quote is read per render through the market layer's own cache.
 *
 *  ## When a peer fails
 *
 *  It is dropped and named. One registrant whose `companyfacts` 404s or whose
 *  fetch times out must not blank the other five rows, and it must not vanish
 *  either: the count of dropped peers and the reason for each is printed under
 *  the table.
 */
import { DAY, HOUR, cached } from "@/lib/cache";
import { quoteFor } from "@/lib/market";
import { secText } from "./client";
import { sharesOutstanding, type ShareCount } from "./facts";
import { financials, priceRatios, type Financials, type PriceRatios } from "./financials";
import { company } from "./submissions";
import { registrants, titleCase } from "./tickers";

/** Peers beside the subject. Each one is a multi-megabyte document, and a
 *  table of twenty is not read anyway.
 *
 *  Three, not five, for a reason that is about the serving platform rather
 *  than about reading: at five, a cold read of JPM took 57.6s locally — eleven
 *  listing pages and six company-facts documents, several of them 6–8MB,
 *  because a national commercial bank files more than a restaurant chain.
 *  Vercel cuts a function off at 60s, so the first reader of a big bank was
 *  landing inside a second of the ceiling, and what they would have seen is
 *  not a slow table but a dead one.
 *
 *  Four documents instead of six also fits one `CONCURRENCY` batch rather
 *  than two. Raise this only together with a measurement of the slowest SIC
 *  code you can find, not the fastest. */
const MAX_PEERS = 3;

/** Peer documents in flight at once. EDGAR publishes a ten-requests-a-second
 *  ceiling and `client.ts` holds the process to five; this bounds how many
 *  eight-megabyte JSON documents are being parsed at the same moment. */
const CONCURRENCY = 3;

/** EDGAR's listing is paged, 100 to a page, and each page has to be asked for
 *  before the next one's link is known — so this is sequential and it is the
 *  slow half of a cold read, not the company-facts documents. National
 *  commercial banks run to 1,057 filers: at twelve pages JPM's comps took
 *  55.8s even after the peer count came down, which is inside a hair of the
 *  60s a function gets.
 *
 *  Four pages. The listing is alphabetical, so a deep code gets its first 400
 *  filers rather than all of them, and the ranking then picks the largest
 *  tickered names out of that — real peers, chosen from a smaller pool. When
 *  it truncates, `partial` is set and the page prints "at least 400 filers"
 *  instead of a total it does not have. A floor that says it is a floor is
 *  honest; a number that waits a minute to be exact is not worth it. */
const PAGE = 100;
const MAX_PAGES = 4;

/** Candidates kept in the per-SIC cache entry. More than `MAX_PEERS` because
 *  the entry is shared by every registrant under the code: the industry's
 *  largest company occupies one of its own candidate slots. */
const KEEP_CANDIDATES = 12;

// ------------------------------------------------------------------ types ---

export interface Peer {
  cik: string;
  ticker: string;
  name: string;
  /** The company whose page this is. Its row is highlighted and never dropped. */
  subject: boolean;
  /** One fiscal year of statements, at this filer's own latest annual period —
   *  which is not the subject's. Peers do not share a fiscal calendar and the
   *  table prints each row's period rather than implying they do. */
  fin: Financials;
  shares: ShareCount | null;
}

export interface Dropped {
  ticker: string;
  name: string;
  /** Printed. A peer that disappeared silently would make the set look
   *  narrower than EDGAR's grouping actually is. */
  why: string;
}

/** The peer set as filed: no prices, so it is safe to keep for twelve hours. */
export interface Comps {
  /** The subject's SIC code, and EDGAR's own words for it. */
  sic: string;
  industry: string;
  /** EDGAR's listing of 10-K filers under that code, for the reader to check. */
  listingUrl: string;
  /** How many filers that listing holds, or null when it did not answer. */
  filers: number | null;
  /** True when the listing was cut off at the page cap: `filers` is a floor. */
  partial: boolean;
  /** How many of those still carry a ticker — the set the peers were drawn
   *  from, and the honest size of the comparison universe. */
  listed: number;
  rows: Peer[];
  dropped: Dropped[];
  /** Why there are no peers, when there are none. */
  note: string | null;
}

export interface PricedPeer extends Peer {
  price: number | null;
  /** True when that price came from the sample generator rather than a market
   *  feed. It travels with the price because a market cap and a P/E are only
   *  as real as the number on top of them. */
  priceSample: boolean;
  ratios: PriceRatios;
}

export interface PricedComps extends Omit<Comps, "rows"> {
  rows: PricedPeer[];
  /** True when any row's price was invented, which qualifies the whole
   *  market-cap and P/E columns rather than one cell. */
  anySample: boolean;
}

// ---------------------------------------------------------------- listing ---

export const listingUrl = (sic: string) =>
  `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&SIC=${sic}` +
  `&type=10-K&dateb=&owner=include&count=100`;

const feedUrl = (sic: string, start: number) =>
  `${listingUrl(sic)}&start=${start}&output=atom`;

interface Candidate {
  cik: string;
  ticker: string;
  name: string;
}

interface Listing {
  filers: number;
  partial: boolean;
  /** Filers still carrying a ticker, largest first. */
  listed: number;
  candidates: Candidate[];
}

const DECODE: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
  "&#39;": "'",
};

const decode = (s: string) => s.replace(/&(amp|lt|gt|quot|apos|#39);/g, (m) => DECODE[m] ?? m);

/** CIK and name out of one Atom page.
 *
 *  Split on the `<company-info>` block rather than scanning the document: the
 *  feed opens with an `<author><name>Webmaster</name></author>` that a bare
 *  `<name>` match would read as a company. A filer's previous names are inside
 *  `<formerly-names>` with their tags escaped, so they cannot be mistaken for
 *  the current one.
 */
function parseFeed(xml: string): { cik: string; name: string }[] {
  const out: { cik: string; name: string }[] = [];
  for (const block of xml.split("<company-info>").slice(1)) {
    const cik = /<cik>(\d+)<\/cik>/.exec(block)?.[1];
    if (!cik) continue;
    out.push({
      cik: cik.padStart(10, "0"),
      name: titleCase(decode(/<name>([^<]*)<\/name>/.exec(block)?.[1] ?? "").trim()),
    });
  }
  return out;
}

/** An OTC or unlisted row loses to a listed one whatever its position in
 *  EDGAR's file. Same judgement as `tickers.ts` makes in search, and for the
 *  same reason: the OTC tail is a quarter of the index and is almost never
 *  what a reader comparing an S&P name to its industry means. */
const venue = (exchange: string | null) =>
  exchange === "Nasdaq" || exchange === "NYSE" ? 0 : exchange === "CBOE" || exchange === "TXSE" ? 1 : 2;

/** Every 10-K filer EDGAR lists under one SIC code, reduced to the handful
 *  worth fetching statements for.
 *
 *  Cached per code rather than per company: an industry's membership is the
 *  same answer for every page in it, so NVIDIA's view and AMD's view of SIC
 *  3674 cost one listing between them. The entry is a few hundred bytes.
 */
async function sicListing(sic: string): Promise<Listing> {
  return cached(`sec:sic:v1:${sic}`, DAY, async () => {
    const found = new Map<string, { cik: string; name: string }>();
    let partial = false;
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const xml = await secText(feedUrl(sic, page * PAGE));
      const rows = parseFeed(xml);
      for (const row of rows) if (!found.has(row.cik)) found.set(row.cik, row);
      // EDGAR advertises the next page itself; no next link means this was the
      // last one, and a page that came back empty means the same thing.
      if (rows.length === 0 || !/rel="next"/.test(xml)) break;
      if (page === MAX_PAGES - 1) partial = true;
    }

    const index = new Map<string, { ticker: string; name: string; rank: number; venue: number }>();
    for (const r of await registrants()) {
      if (!found.has(r.cik)) continue;
      const better = index.get(r.cik);
      const row = { ticker: r.ticker, name: r.name, rank: r.rank, venue: venue(r.exchange) };
      // A registrant with two listings appears twice; keep the better row so a
      // multi-class filer is one candidate and not two.
      if (!better || row.venue < better.venue || (row.venue === better.venue && row.rank < better.rank))
        index.set(r.cik, row);
    }

    const ranked = [...index.entries()].sort(
      (a, b) => a[1].venue - b[1].venue || a[1].rank - b[1].rank,
    );

    return {
      filers: found.size,
      partial,
      listed: ranked.length,
      candidates: ranked.slice(0, KEEP_CANDIDATES).map(([cik, row]) => ({
        cik,
        ticker: row.ticker,
        name: row.name || found.get(cik)?.name || "",
      })),
    };
  });
}

// ------------------------------------------------------------------- rows ---

async function peerRow(c: Candidate, subject: boolean): Promise<Peer> {
  const [fin, shares] = await Promise.all([
    financials(c.cik),
    // A missing share count costs this row its market cap, which the cell
    // then says. It is not a reason to drop the peer's filed figures.
    sharesOutstanding(c.cik).catch(() => null),
  ]);
  return { cik: c.cik, ticker: c.ticker, name: c.name, subject, fin, shares };
}

/** Batched, not a sliding window: `CONCURRENCY` at a time, waiting for the
 *  batch. Cruder than a worker pool and the difference is a few hundred
 *  milliseconds on a cold read of five documents. */
async function inBatches<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += limit) {
    out.push(...(await Promise.all(items.slice(i, i + limit).map(fn))));
  }
  return out;
}

/** Revenue, largest first, with the rows that have none at the bottom.
 *
 *  Ordering on market cap would be ordering on a price, and a price is the one
 *  number on this table that can be a sample. Filed revenue is real for every
 *  row that has one, so the order of the table is real too. */
function byRevenue(a: Peer, b: Peer): number {
  const value = (p: Peer) => p.fin.revenue?.value ?? -1;
  return value(b) - value(a);
}

async function derive(cik: string, symbol: string): Promise<Comps> {
  const profile = await company(cik);
  const sic = profile.sic;
  const subject = await peerRow(
    { cik, ticker: symbol, name: titleCase(profile.name) },
    true,
  );

  const empty = {
    sic,
    industry: profile.industry,
    listingUrl: listingUrl(sic),
    filers: null,
    partial: false,
    listed: 0,
    rows: [subject],
    dropped: [],
  };

  if (!sic) {
    return {
      ...empty,
      listingUrl: "",
      note: "EDGAR has not assigned this registrant an industry code, so there is no group to compare it against.",
    };
  }

  let listing: Listing;
  try {
    listing = await sicListing(sic);
  } catch (error) {
    console.error(`peers: SIC ${sic} listing:`, error instanceof Error ? error.message : error);
    return {
      ...empty,
      note: "EDGAR's industry listing did not answer, so only this company's own filed figures are shown.",
    };
  }

  const picks = listing.candidates.filter((c) => c.cik !== cik).slice(0, MAX_PEERS);
  const dropped: Dropped[] = [];
  const settled = await inBatches(picks, CONCURRENCY, async (c) => {
    try {
      return await peerRow(c, false);
    } catch (error) {
      // Named, not swallowed. The reason is EDGAR's own, where it gave one.
      const why = error instanceof Error ? error.message : "the fetch failed";
      console.error(`peers: ${c.ticker} (${c.cik}):`, why);
      dropped.push({ ticker: c.ticker, name: c.name, why });
      return null;
    }
  });

  const rows = [subject, ...settled.filter((p): p is Peer => p !== null)].sort(byRevenue);

  return {
    ...empty,
    filers: listing.filers,
    partial: listing.partial,
    listed: listing.listed,
    rows,
    dropped,
    note:
      rows.length > 1
        ? null
        : listing.listed === 0
          ? `EDGAR lists ${listing.filers} 10-K filer${listing.filers === 1 ? "" : "s"} under this code, and none of the others still carries a ticker in EDGAR's company index.`
          : "None of the other filers under this code returned usable filing data.",
  };
}

// ------------------------------------------------------------------- main ---

/** The peer table for a registrant: filed figures from the twelve-hour cache,
 *  prices read now.
 *
 *  Throws when EDGAR could not be reached for the subject itself, because
 *  "EDGAR did not answer" and "this company has no peers" are different
 *  sentences and the page prints different things for them.
 */
export async function comps(cik: string, symbol: string): Promise<PricedComps> {
  const filed = await cached(`sec:peers:v1:${cik}`, 12 * HOUR, () => derive(cik, symbol));

  const quotes = await inBatches(filed.rows, 6, async (row) => {
    try {
      return await quoteFor(row.ticker);
    } catch {
      // The market layer has already degraded to a sample before it throws, so
      // reaching here means there is no price at all. The cell says so.
      return null;
    }
  });

  const rows = filed.rows.map((row, i) => {
    const quote = quotes[i];
    const price = quote?.price ?? null;
    return {
      ...row,
      price,
      priceSample: quote?.provenance.source === "sample",
      ratios: priceRatios(row.fin, price, row.shares?.shares ?? null),
    };
  });

  return { ...filed, rows, anySample: rows.some((r) => r.priceSample && r.price !== null) };
}
