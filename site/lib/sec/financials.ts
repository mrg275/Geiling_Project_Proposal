/** One fiscal year of financial statements, for any SEC registrant, from
 *  EDGAR's XBRL company facts.
 *
 *  This is the file that makes the Valuation tab real. Everything on that tab
 *  is either read from a tag here or computed from two of them; nothing on it
 *  is typed in.
 *
 *  ## Why companyfacts and not companyconcept
 *
 *  `companyconcept/<cik>/<taxonomy>/<tag>.json` is small, and `facts.ts` uses
 *  it because a share count needs three tags. A set of statements needs
 *  twenty-five, and twenty-five round trips against a 10-requests-a-second
 *  ceiling costs five seconds of wall clock before the first byte renders. One
 *  `companyfacts` document carries all of them: 120KB to 560KB over the wire
 *  (gzip; 1.5MB to 8MB raw — JPMorgan is the big one), one round trip.
 *
 *  The multi-megabyte payload is *not* cached. The ~2KB derivation below is,
 *  under a versioned key, which is what stops the second reader from spending
 *  the fetch again — cache before read, without parking 8MB per registrant on
 *  a Vercel /tmp disk. The derived answer is also the only thing worth keeping:
 *  it is the part that took judgement.
 *
 *  ## Why every metric needs a chain, and why first-tag-wins is wrong
 *
 *  Tag availability varies per filer, and the obvious rule — walk a list of
 *  candidate tags, take the first that answers — prints figures that are
 *  plainly wrong. Each of these was observed against the live service:
 *
 *    - **Apple's `us-gaap:Revenues` stops at FY2018.** Apple moved to
 *      `RevenueFromContractWithCustomerExcludingAssessedTax` when ASC 606 came
 *      in. First-tag-wins put $265.6bn of FY2018 revenue on Apple's page as
 *      the latest year. The real FY2026 figure is $478.8bn.
 *    - **NVIDIA is the same trade in reverse.** Its contract-revenue tag stops
 *      at FY2022 and `Revenues` is current. So neither ordering is right for
 *      both companies, which is the whole argument for picking by date.
 *    - **UnitedHealth's `us-gaap:StockholdersEquity` stops at FY2014.** It
 *      reports the including-minority-interests tag instead. (`facts.ts` found
 *      the identical shape in HEICO's share count, stale since 2015. Stale
 *      tags are not an exception; they are the norm.)
 *
 *  So: find the newest annual period the filer reports **anywhere** in the
 *  chain, then read every figure **at that one date**. A tag whose newest fact
 *  predates the period cannot answer, which is the staleness check and the
 *  period-coherence check in a single rule. Chain order only breaks ties
 *  between tags that both report the period — Constellation tags `Revenues`
 *  ($25.5bn, its total revenue line) and `RevenueFromContractWithCustomer...`
 *  ($22.7bn, the contract subset) for the same FY2025, and order is what picks
 *  the income-statement total over the subset.
 *
 *  ## What is deliberately not derived
 *
 *  **Gross margin only comes from a tagged `GrossProfit`, or from revenue less
 *  `CostOfRevenue`.** It is tempting to widen that to
 *  `CostOfGoodsAndServicesSold`, which many more filers tag — and the result is
 *  a lie. UnitedHealth tags it for its pharmacy cost of products sold alone,
 *  so revenue less that cost prints an 88.7% gross margin for a health insurer
 *  whose medical costs are 80% of revenue and sit on a different line.
 *  `CostOfRevenue` means the total by definition; the goods-and-services tag
 *  means whatever part of it the filer split out. Constellation tags neither
 *  and has no gross-profit line, so Constellation shows no gross margin, which
 *  is the correct answer rather than a missing one.
 *
 *  A wrong figure is worse than a blank one: the blank says it does not know.
 */
import { HOUR, cached } from "@/lib/cache";
import { SecError, secJson } from "./client";

/** A single figure, with the tag and filing that fix it. */
export interface Figure {
  /** As filed, in `Financials.currency` — or per share, for EPS. */
  value: number;
  /** The us-gaap tag that answered, prefix dropped. Printed on the page: tag
   *  choice is the judgement in this file, so it should be auditable from the
   *  screen. */
  tag: string;
  /** "10-K", "20-F", "40-F", or an amendment of one. */
  form: string;
  /** ISO date EDGAR accepted that filing. */
  filed: string;
  /** Set when the figure is arithmetic on two tags rather than one tag's
   *  value, so the page can say "Revenues − CostOfRevenue" and not imply the
   *  filer reported a gross profit it never tagged. */
  from?: string;
}

export interface Period {
  /** The fiscal year as the filer labels it: 2026 for NVIDIA's year ending
   *  2026-01-25. */
  fy: number;
  /** ISO date the fiscal year ended. */
  end: string;
  form: string;
  /** ISO date the annual report was filed. */
  filed: string;
  /** True when that year ended long enough ago that the page should say so
   *  rather than present it as current. */
  stale: boolean;
}

export interface Financials {
  cik: string;
  /** Null when there is nothing to show; `reason` says why. */
  period: Period | null;
  /** ISO-4217 code the filer reports in. **Not always USD** — ASML files a
   *  20-F in EUR using us-gaap tags, and a dollar share price divided by a
   *  euro EPS is not a P/E. */
  currency: string | null;
  /** One sentence for the page when `period` is null. */
  reason: string | null;
  /** Set when a figure below is reported at two different scales by two
   *  filings of the same period. The page prints the warning above the
   *  figures; see `scaleDispute`. */
  rescaled: string | null;

  revenue: Figure | null;
  /** The same tag one year earlier, for the growth rate. */
  priorRevenue: Figure | null;
  grossProfit: Figure | null;
  operatingIncome: Figure | null;
  netIncome: Figure | null;
  eps: Figure | null;
  /** True when `eps` is a basic rather than a diluted figure. */
  epsBasic: boolean;
  equity: Figure | null;
  /** True when `equity` includes minority interests, because the filer does
   *  not tag the parent-only figure. Book value per share is then slightly
   *  overstated and the page says which tag answered. */
  equityWithMinorities: boolean;
  assets: Figure | null;
  cash: Figure | null;
  longTermDebt: Figure | null;
}

// ------------------------------------------------------------------ wire ----

interface Fact {
  /** Absent on an instant (balance-sheet) fact. */
  start?: string;
  end: string;
  val: number;
  form?: string;
  filed?: string;
  fy?: number;
  fp?: string;
}

interface CompanyFacts {
  entityName?: string;
  facts?: Record<string, Record<string, { units?: Record<string, Fact[]> }>>;
}

type Tags = Record<string, { units?: Record<string, Fact[]> }>;

// ------------------------------------------------------------------ tags ----

/** Income-statement total. `Revenues` first: it is the line a filer labels
 *  "total revenues", and where both it and a contract-revenue tag report the
 *  same year it is the broader of the two. `RevenuesNetOfInterestExpense` is
 *  the bank's version of the same line — JPMorgan tags both with identical
 *  values, so it is here for the banks that tag only the second. */
const REVENUE = [
  "Revenues",
  "RevenuesNetOfInterestExpense",
  "RevenueFromContractWithCustomerExcludingAssessedTax",
  "RevenueFromContractWithCustomerIncludingAssessedTax",
  "SalesRevenueNet",
  "RegulatedAndUnregulatedOperatingRevenue",
];

/** Total cost of revenue, and nothing partial. See the header: widening this
 *  is how a health insurer gets an 88.7% gross margin. */
const COST_OF_REVENUE = ["CostOfRevenue"];

/** Bottom line attributable to the parent — the numerator a per-share figure
 *  is built on. `ProfitLoss` includes minority interests and is last. */
const NET_INCOME = [
  "NetIncomeLoss",
  "NetIncomeLossAvailableToCommonStockholdersBasic",
  "ProfitLoss",
];

const EQUITY = [
  "StockholdersEquity",
  "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest",
];

const CASH = [
  "CashAndCashEquivalentsAtCarryingValue",
  "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents",
  "CashAndCashEquivalentsAtFairValue",
];

/** The balance-sheet long-term debt line. Noncurrent first; the
 *  including-current-maturities tag is what JPMorgan labels "Long-term debt"
 *  on its own balance sheet, so it answers where the others do not. */
const LONG_TERM_DEBT = [
  "LongTermDebtNoncurrent",
  "LongTermDebt",
  "LongTermDebtAndCapitalLeaseObligations",
  "LongTermDebtAndCapitalLeaseObligationsIncludingCurrentMaturities",
];

/** Diluted, then the combined tag filers use when the two are equal, then
 *  basic as a last resort. Basic is labelled on the page as basic. */
const EPS = ["EarningsPerShareDiluted", "EarningsPerShareBasicAndDiluted", "EarningsPerShareBasic"];

// ------------------------------------------------------------- selection ----

/** 10-K, 10-K/A, 20-F, 40-F. A 10-Q also carries annual comparatives in its
 *  balance sheet, and mixing those in is how a figure ends up labelled with a
 *  filing that never reported it. */
const ANNUAL_FORM = /^(10-K|20-F|40-F)/;

/** A fiscal year is 52 or 53 weeks, and a transition period can be shorter.
 *  300 to 400 days admits every real annual period and excludes the
 *  year-to-date nine-month figures a Q3 filing reports. */
const MIN_YEAR_DAYS = 300;
const MAX_YEAR_DAYS = 400;

/** How far back the prior-year comparative may sit. Wider than the window
 *  above, because two consecutive 52/53-week years drift by up to a week. */
const PRIOR_MIN_DAYS = 300;
const PRIOR_MAX_DAYS = 430;

/** Past this, the newest annual report is history and the page says so rather
 *  than presenting it as the current year. Eighteen months: a filer who is one
 *  quarter late still reads as current. */
const STALE_DAYS = 540;

const days = (from: string, to: string) =>
  (new Date(to).getTime() - new Date(from).getTime()) / 864e5;

const isAnnualPeriod = (f: Fact) =>
  ANNUAL_FORM.test(f.form ?? "") &&
  f.start !== undefined &&
  days(f.start, f.end) >= MIN_YEAR_DAYS &&
  days(f.start, f.end) <= MAX_YEAR_DAYS;

/** A balance-sheet fact: a value at an instant, no period. */
const isInstant = (f: Fact) => ANNUAL_FORM.test(f.form ?? "") && f.start === undefined;

function factsFor(tags: Tags, tag: string, unit: string): Fact[] {
  const found = tags[tag]?.units?.[unit];
  return Array.isArray(found) ? found : [];
}

/** The fact for `end`, newest filing wins.
 *
 *  Restatements are why, and Bank of America is the example: its FY2024
 *  `Revenues` was $101.9bn as originally filed and $105.9bn as restated in the
 *  FY2025 10-K. Taking the original would compare a restated FY2025 against an
 *  unrestated FY2024 and report 11.0% revenue growth where the filer's own two
 *  columns say 6.8%. The newest filing is the company's current account of its
 *  own history, which is the one to print. */
function at(facts: Fact[], end: string): Fact | null {
  const here = facts.filter((f) => f.end === end);
  if (here.length === 0) return null;
  return here.sort((a, b) => (a.filed ?? "").localeCompare(b.filed ?? ""))[here.length - 1];
}

const CURRENCY_UNIT = /^[A-Z]{3}$/;

/** What the filer reports in: the currency carrying the most facts across the
 *  revenue and income chains, USD breaking a tie.
 *
 *  Reading `units.USD` and nothing else was wrong: ASML files a 20-F in EUR
 *  with us-gaap tags, so every lookup missed and its page said the company had
 *  never reported an annual period. */
function reportingCurrency(tags: Tags): string | null {
  const counts = new Map<string, number>();
  for (const tag of [...REVENUE, ...NET_INCOME]) {
    for (const [unit, facts] of Object.entries(tags[tag]?.units ?? {})) {
      if (!CURRENCY_UNIT.test(unit)) continue;
      counts.set(unit, (counts.get(unit) ?? 0) + facts.length);
    }
  }
  if (counts.size === 0) return null;
  return [...counts].sort((a, b) => b[1] - a[1] || (a[0] === "USD" ? -1 : 1))[0][0];
}

/** The newest annual period end anywhere in these chains.
 *
 *  Taken across revenue *and* net income on purpose. Anchoring on revenue
 *  alone would show FY2020 in full for a filer who stopped tagging revenue in
 *  2021, labelled as the latest year. Anchoring on the newest of either shows
 *  the real latest year with revenue blank — a page that admits the gap rather
 *  than one that hides it five years in the past. */
function latestAnnualEnd(tags: Tags, chains: string[], unit: string): string | null {
  let best: string | null = null;
  for (const tag of chains) {
    for (const f of factsFor(tags, tag, unit)) {
      if (isAnnualPeriod(f) && (best === null || f.end > best)) best = f.end;
    }
  }
  return best;
}

interface Pick {
  figure: Figure;
  /** Which tag of the chain answered, by index — the caller uses it to know
   *  whether it got the preferred tag or a fallback. */
  rank: number;
}

/** How far back the scale check looks: the printed year and the one before it.
 *  A filer that rescaled its XBRL once in 2014 should not warn forever. */
const RESCALE_WINDOW_DAYS = 500;

/** Two filings of the same period, the same digits, a different number of
 *  zeros.
 *
 *  Universe Pharmaceuticals tagged its FY2024 revenue `23024458` in the 20-F it
 *  filed in April 2025 and `23024458000` for the identical period in the 20-F
 *  it filed in January 2026. One of those is a scaling mistake, and a reader
 *  looking at a company with twenty-three million dollars of revenue would be
 *  shown twenty-three billion.
 *
 *  A genuine restatement does not preserve all eight significant digits and
 *  append three zeros, so the signature is specific: an exact power of ten, at
 *  least a thousand, mantissa unchanged. There is no way to tell from here
 *  which of the two is right — so the figure is still printed, because it is
 *  what the filer most recently filed, and the page says above it that the
 *  scale is in doubt. Silently picking one would be guessing.
 *
 *  Both printed years are scanned, not just the latest: the rescaling shows up
 *  in the year that has been filed twice, which is usually the comparative. */
function scaleDispute(facts: Fact[], end: string): string | null {
  const floor = new Date(end).getTime() - RESCALE_WINDOW_DAYS * 864e5;
  const periods = new Map<string, Fact[]>();
  for (const f of facts) {
    if (new Date(f.end).getTime() < floor || f.end > end) continue;
    const key = `${f.start ?? ""}|${f.end}`;
    periods.set(key, [...(periods.get(key) ?? []), f]);
  }
  for (const group of periods.values()) {
    for (const a of group) {
      for (const b of group) {
        if (a === b || !a.val || !b.val) continue;
        const r = Math.abs(a.val) / Math.abs(b.val);
        const power = Math.round(Math.log10(r));
        if (power < 3) continue;
        if (Math.abs(r - 10 ** power) / r > 1e-6) continue;
        return b.filed ?? "an earlier filing";
      }
    }
  }
  return null;
}

/** The first tag in `chain` with a fact at `end`. */
function pick(
  tags: Tags,
  chain: string[],
  end: string,
  unit: string,
  instant: boolean,
): Pick | null {
  for (let rank = 0; rank < chain.length; rank += 1) {
    const facts = factsFor(tags, chain[rank], unit).filter(instant ? isInstant : isAnnualPeriod);
    const hit = at(facts, end);
    if (!hit || !Number.isFinite(hit.val)) continue;
    return {
      rank,
      figure: {
        value: hit.val,
        tag: chain[rank],
        form: hit.form ?? "",
        filed: hit.filed ?? "",
      },
    };
  }
  return null;
}

/** The same tag, one year earlier.
 *
 *  The same tag, not the same chain, and that distinction is the growth rate's
 *  correctness. Ford's FY2025 revenue is under
 *  `RevenueFromContractWithCustomerExcludingAssessedTax` and its FY2023 under
 *  `Revenues`; for a manufacturer with a captive finance arm those two tags
 *  measure different things, and dividing one by the other produces a growth
 *  rate neither column supports. No prior-year fact under the same tag means
 *  no growth rate. */
function priorYear(tags: Tags, tag: string, end: string, unit: string): Figure | null {
  const t = new Date(end).getTime();
  const window = factsFor(tags, tag, unit).filter(
    (f) =>
      isAnnualPeriod(f) &&
      new Date(f.end).getTime() >= t - PRIOR_MAX_DAYS * 864e5 &&
      new Date(f.end).getTime() <= t - PRIOR_MIN_DAYS * 864e5,
  );
  if (window.length === 0) return null;
  const newest = [...new Set(window.map((f) => f.end))].sort().reverse()[0];
  const hit = at(window, newest);
  if (!hit || !Number.isFinite(hit.val)) return null;
  return { value: hit.val, tag, form: hit.form ?? "", filed: hit.filed ?? "" };
}

/** The fiscal year as the filer labels it.
 *
 *  Not the calendar year of the period end: Gap's fiscal 2024 ended
 *  2025-02-01. XBRL carries the filer's own label in `fy`, which is right when
 *  the fact comes from its own annual report — and wrong when it comes from a
 *  later filing's comparative column, where `fy` is the *reporting* year. So
 *  `fy` is trusted only when it is within a year of the period end, and the
 *  end year answers otherwise. */
function fiscalYear(anchor: Fact, end: string): number {
  const endYear = Number(end.slice(0, 4));
  if (anchor.fp === "FY" && anchor.fy && Math.abs(anchor.fy - endYear) <= 1) return anchor.fy;
  return endYear;
}

const EMPTY = {
  period: null,
  currency: null,
  rescaled: null,
  revenue: null,
  priorRevenue: null,
  grossProfit: null,
  operatingIncome: null,
  netIncome: null,
  eps: null,
  epsBasic: false,
  equity: null,
  equityWithMinorities: false,
  assets: null,
  cash: null,
  longTermDebt: null,
} as const;

const unavailable = (cik: string, reason: string): Financials => ({ cik, ...EMPTY, reason });

// ------------------------------------------------------------------ main ----

/** One fiscal year of statements for a registrant.
 *
 *  Never null and never throws for an answer EDGAR gave: a filer with no XBRL
 *  financials comes back with `period: null` and a `reason` the page prints.
 *  That matters for the cache as much as for the page — a null result reads as
 *  a miss, so every view of a fund's page would spend the fetch again.
 *
 *  It *does* throw when the call itself failed, because "EDGAR did not answer"
 *  and "this filer has no financials" are different sentences and caching the
 *  first as the second would be exactly the silent fallback this project
 *  exists to avoid.
 */
export async function financials(cik: string): Promise<Financials> {
  if (!/^\d{10}$/.test(cik)) return unavailable(cik, "no CIK: this symbol is not an EDGAR filer.");

  // v2: `rescaled` was added to the payload. The version in the key is not
  // decoration — an entry written by v1 has no such field, which reads as
  // `undefined` rather than failing, so the scale warning stayed silent for
  // every registrant already in the cache. `facts.ts` carries the same note
  // for the same reason; a payload shape change is a new key.
  return cached(`sec:financials:v2:${cik}`, 12 * HOUR, async () => {
    let data: CompanyFacts;
    try {
      data = await secJson<CompanyFacts>(
        `https://data.sec.gov/api/xbrl/companyfacts/CIK${cik}.json`,
      );
    } catch (error) {
      // A 404 is an answer: this CIK files with EDGAR but has no XBRL facts
      // document at all. Every ETF and unit investment trust lands here — SPY
      // is a 404 — as do filers who have only ever filed on paper forms.
      if (error instanceof SecError && error.status === 404) {
        return unavailable(cik, "EDGAR holds no XBRL financial data for this filer.");
      }
      throw error;
    }

    const tags = data.facts?.["us-gaap"];
    if (!tags || Object.keys(tags).length === 0) {
      // Taiwan Semiconductor's companyfacts carries 334 `ifrs-full` tags and
      // no us-gaap ones. A foreign private issuer may file its 20-F under
      // IFRS, and the IFRS tag names are different enough that reading them is
      // separate work, not a fallback. Say which it is.
      const other = Object.keys(data.facts ?? {}).filter((t) => t !== "dei");
      return unavailable(
        cik,
        other.includes("ifrs-full")
          ? "This filer reports under IFRS. This build reads US-GAAP tags only."
          : "EDGAR's XBRL data for this filer carries no financial statements.",
      );
    }

    const currency = reportingCurrency(tags);
    if (!currency) {
      return unavailable(cik, "No revenue or earnings tagged in this filer's XBRL data.");
    }

    const end = latestAnnualEnd(tags, [...REVENUE, ...NET_INCOME], currency);
    if (!end) {
      // ExxonMobil Holdings Corporation, the registrant EDGAR's ticker index
      // now points ExxonMobil at, is this case: 10-Qs filed, no 10-K yet.
      return unavailable(cik, "No annual report with XBRL financial statements yet.");
    }

    const revenue = pick(tags, REVENUE, end, currency, false);
    const netIncome = pick(tags, NET_INCOME, end, currency, false);
    const anchorFigure = revenue?.figure ?? netIncome?.figure;
    // Only reachable if `end` came from a fact that then failed the finiteness
    // check — cheap to guard, impossible to render.
    if (!anchorFigure) return unavailable(cik, "No annual revenue or earnings for the latest year.");

    // The fiscal-year label comes from the fact itself, so re-find it.
    const anchorFacts = factsFor(tags, anchorFigure.tag, currency).filter(isAnnualPeriod);
    const anchorFact = at(anchorFacts, end);

    const assets = pick(tags, ["Assets"], end, currency, true);
    const cash = pick(tags, CASH, end, currency, true);
    const longTermDebt = pick(tags, LONG_TERM_DEBT, end, currency, true);
    const equity = pick(tags, EQUITY, end, currency, true);
    const operatingIncome = pick(tags, ["OperatingIncomeLoss"], end, currency, false);
    const eps = pick(tags, EPS, end, `${currency}/shares`, false);

    return {
      cik,
      currency,
      reason: null,
      // Checked on the two figures everything else is read against. A filer
      // that rescaled its income statement rescaled its balance sheet too.
      rescaled:
        (revenue && scaleDispute(factsFor(tags, revenue.figure.tag, currency), end)) ||
        (netIncome && scaleDispute(factsFor(tags, netIncome.figure.tag, currency), end)) ||
        null,
      period: {
        fy: anchorFact ? fiscalYear(anchorFact, end) : Number(end.slice(0, 4)),
        end,
        form: anchorFigure.form,
        filed: anchorFigure.filed,
        stale: days(end, new Date().toISOString().slice(0, 10)) > STALE_DAYS,
      },
      revenue: positive(revenue?.figure),
      priorRevenue: revenue ? positive(priorYear(tags, revenue.figure.tag, end, currency)) : null,
      grossProfit: grossProfit(tags, end, currency, positive(revenue?.figure)),
      operatingIncome: operatingIncome?.figure ?? null,
      netIncome: netIncome?.figure ?? null,
      eps: eps?.figure ?? null,
      // Index 2 of the chain is `EarningsPerShareBasic`.
      epsBasic: eps?.rank === 2,
      equity: equity?.figure ?? null,
      equityWithMinorities: equity?.rank === 1,
      assets: nonNegative(assets?.figure),
      cash: nonNegative(cash?.figure),
      longTermDebt: nonNegative(longTermDebt?.figure),
    };
  });
}

/** Revenue is the denominator of three margins, so a zero or negative value
 *  is not a small problem — it is a divide that produces a percentage with no
 *  meaning. Treated as absent. */
const positive = (f: Figure | null | undefined) => (f && f.value > 0 ? f : null);

/** A balance sheet does not hold negative cash, negative assets or negative
 *  debt. Where one appears the tag has been read as something it is not. */
const nonNegative = (f: Figure | null | undefined) => (f && f.value >= 0 ? f : null);

/** Gross profit: the tag if the filer reports one, else revenue less the
 *  *total* cost of revenue.
 *
 *  Validated against revenue, because the subtraction is only as good as the
 *  cost tag's scope. Gross profit above revenue means the cost tag was not a
 *  cost; below negative revenue means it was not this period's. Rivian's
 *  genuinely negative gross profit has to survive, so the floor is −revenue
 *  and not zero. */
function grossProfit(
  tags: Tags,
  end: string,
  currency: string,
  revenue: Figure | null,
): Figure | null {
  const reported = pick(tags, ["GrossProfit"], end, currency, false);
  const candidate = (() => {
    if (reported) return reported.figure;
    if (!revenue) return null;
    const cost = pick(tags, COST_OF_REVENUE, end, currency, false);
    if (!cost || cost.figure.value <= 0) return null;
    return {
      value: revenue.value - cost.figure.value,
      tag: "GrossProfit",
      form: cost.figure.form,
      filed: cost.figure.filed,
      from: `${revenue.tag} − ${cost.figure.tag}`,
    } satisfies Figure;
  })();
  if (!candidate || !revenue) return null;
  if (candidate.value > revenue.value || candidate.value < -revenue.value) return null;
  return candidate;
}

// ----------------------------------------------------------------- ratios ---

/** Percent, or null when the inputs cannot support one. */
const ratio = (top: Figure | null, bottom: Figure | null) =>
  top && bottom && bottom.value !== 0 ? (top.value / bottom.value) * 100 : null;

export const grossMargin = (f: Financials) => ratio(f.grossProfit, f.revenue);
export const operatingMargin = (f: Financials) => ratio(f.operatingIncome, f.revenue);
export const netMargin = (f: Financials) => ratio(f.netIncome, f.revenue);

/** Year-over-year revenue growth, percent. */
export const revenueGrowth = (f: Financials) =>
  f.revenue && f.priorRevenue && f.priorRevenue.value > 0
    ? (f.revenue.value / f.priorRevenue.value - 1) * 100
    : null;

export interface PriceRatios {
  /** Market capitalisation in whole currency units. */
  marketCap: number | null;
  /** Trailing price/earnings on the fiscal year's per-share figure. */
  pe: number | null;
  /** Market capitalisation over book value. */
  priceToBook: number | null;
  /** Book value per share, in the reporting currency. */
  bookPerShare: number | null;
  /** Why a price-derived ratio is missing, when the inputs exist but cannot
   *  honestly be combined. Printed; a blank with no explanation is the thing
   *  this project is built to avoid. */
  blocked: string | null;
}

/** How far EPS × shares may sit from net income before the EPS is distrusted.
 *
 *  This catches the share-class unit mismatch, which is the error that would
 *  do the most damage. Berkshire reports earnings per Class A share — around
 *  $46,000 — and a Class B price of about $500 divided by that is a P/E of
 *  0.01, printed with no hint that the two figures are not the same unit.
 *  Legitimate divergence between a weighted-average diluted share count and a
 *  period-end count, or preferred dividends between net income and income
 *  available to common, is a few percent. A factor of four is miles outside
 *  the first and nowhere near the second. */
const EPS_CROSSCHECK = 4;

/** The ratios that need a live price, and the reasons they cannot be had.
 *
 *  Pure: the price and the share count come from the caller, which already
 *  holds both for the market-cap tile and prints their provenance.
 *
 *  The three ratios have different inputs and so fail independently. P/E needs
 *  only a price and a per-share earnings figure — no share count — and tying it
 *  to one had Apple's P/E reading "needs a live price and a share count" with
 *  both a price and an EPS on the same screen.
 */
export function priceRatios(
  f: Financials,
  price: number | null,
  shares: number | null,
): PriceRatios {
  const bookPerShare = f.equity && shares ? f.equity.value / shares : null;
  const marketCap = price !== null && shares !== null ? price * shares : null;

  // A dollar share price over a euro earnings figure is not a multiple of
  // anything. ASML, Shell and every other foreign issuer filing us-gaap tags
  // in its home currency lands here, and the fiscal-year figures are still
  // worth printing — labelled with their currency — so this blocks only the
  // ratios that would cross the two.
  const crossCurrency = f.currency !== null && f.currency !== "USD";

  // Skipped when the share count is unknown: the check is a cross-check, and a
  // check that cannot run is not a failure.
  const implied = f.netIncome && shares ? f.netIncome.value / shares : null;
  const drift = f.eps && implied ? Math.abs(f.eps.value / implied) : null;
  const epsSuspect = drift !== null && (drift > EPS_CROSSCHECK || drift < 1 / EPS_CROSSCHECK);

  const pe =
    price !== null && !crossCurrency && f.eps && !epsSuspect && f.eps.value > 0
      ? price / f.eps.value
      : null;
  const priceToBook =
    marketCap !== null && !crossCurrency && f.equity && f.equity.value > 0
      ? marketCap / f.equity.value
      : null;

  const blocked = crossCurrency
    ? `reports in ${f.currency}; a USD price cannot be divided into it`
    : epsSuspect
      ? "per-share figures do not reconcile with net income; likely reported per share class"
      : price === null
        ? "no price to divide in"
        : shares === null
          ? "no share count in EDGAR to size the company by"
          : null;

  return { marketCap, pe, priceToBook, bookPerShare, blocked };
}
