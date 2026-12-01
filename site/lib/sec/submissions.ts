/** Company identity and filing history, from EDGAR's submissions endpoint.
 *
 *  This is what makes the equity page real for any ticker: the legal name, the
 *  exchange, the SIC industry code that drives which ratios matter, and direct
 *  URLs to the last 10-K, 10-Q and earnings release.
 */
import { HOUR, cached } from "@/lib/cache";
import { secJson } from "./client";

export interface Filing {
  /** "10-K", "10-Q", "8-K", … */
  form: string;
  /** ISO date the filing was accepted. */
  filed: string;
  /** ISO date the period ended, when the form has one. */
  period: string | null;
  /** With dashes: 0001045810-26-000021 */
  accession: string;
  /** The primary document itself. */
  url: string;
  /** EDGAR's filing index page, which lists every exhibit. */
  indexUrl: string;
  /** 8-K item numbers, e.g. "2.02,9.01". */
  items: string | null;
}

export interface Company {
  cik: string;
  name: string;
  tickers: string[];
  exchanges: string[];
  sic: string;
  industry: string;
  fiscalYearEnd: string | null;
  /** The newest annual report: a 10-K, or a 20-F / 40-F for a foreign issuer. */
  latest10K: Filing | null;
  latest10Q: Filing | null;
  /** The 8-K carrying Item 2.02, "Results of Operations" — the earnings release. */
  latestEarnings: Filing | null;
  recent: Filing[];
}

interface RawColumns {
  form: string[];
  filingDate: string[];
  reportDate: string[];
  accessionNumber: string[];
  primaryDocument: string[];
  items: string[];
}

interface RawSubmissions {
  cik: string;
  name: string;
  tickers?: string[];
  exchanges?: string[];
  sic?: string;
  sicDescription?: string;
  fiscalYearEnd?: string;
  filings: {
    recent: RawColumns;
    /** Older history, one JSON file per page, newest page first. */
    files?: { name: string }[];
  };
}

/** EDGAR's "recent" block holds the last 1,000 filings or the last year,
 *  whichever is more. A bank that files hundreds of 424B2 prospectuses a month
 *  fills those 1,000 in weeks, which pushed its 10-K out of view and had the
 *  page saying it had none. Below this count the block is complete. */
const RECENT_CAP = 1000;
/** Older pages fetched at most, and only when a key filing is still missing. */
const MAX_OLDER_PAGES = 2;

const ANNUAL = new Set(["10-K", "20-F", "40-F"]);
const isEarnings = (f: Filing) => f.form === "8-K" && (f.items ?? "").includes("2.02");

function toFilings(r: RawColumns, bare: string): Filing[] {
  return r.form.map((form, i) => {
    const accession = r.accessionNumber[i];
    const flat = accession.replace(/-/g, "");
    return {
      form,
      filed: r.filingDate[i],
      period: r.reportDate[i] || null,
      accession,
      url: `https://www.sec.gov/Archives/edgar/data/${bare}/${flat}/${r.primaryDocument[i]}`,
      indexUrl: `https://www.sec.gov/Archives/edgar/data/${bare}/${flat}/${accession}-index.htm`,
      items: r.items?.[i] || null,
    };
  });
}

const newestOf = (all: Filing[], predicate: (f: Filing) => boolean) =>
  all.filter(predicate).sort((a, b) => b.filed.localeCompare(a.filed))[0] ?? null;

/** The three key filings, from the recent block plus any older pages. */
export function pickKeyFilings(all: Filing[]) {
  return {
    latest10K: newestOf(all, (f) => ANNUAL.has(f.form)),
    latest10Q: newestOf(all, (f) => f.form === "10-Q"),
    // Item 2.02 is "Results of Operations and Financial Condition", which is
    // how you find the earnings release among dozens of unrelated 8-Ks.
    latestEarnings: newestOf(all, isEarnings),
  };
}

export async function company(cik: string): Promise<Company> {
  return cached(`sec:submissions:v2:${cik}`, 6 * HOUR, async () => {
    const raw = await secJson<RawSubmissions>(
      `https://data.sec.gov/submissions/CIK${cik}.json`,
    );
    const bare = String(Number(cik)); // Archives paths use the unpadded CIK
    const recent = toFilings(raw.filings.recent, bare);

    // Page back only when the recent block is full and something is missing.
    // An older page that fails is skipped: the page then shows what it found.
    let all = recent;
    let key = pickKeyFilings(all);
    const older = raw.filings.files ?? [];
    if (recent.length >= RECENT_CAP) {
      for (const file of older.slice(0, MAX_OLDER_PAGES)) {
        if (key.latest10K && key.latest10Q && key.latestEarnings) break;
        try {
          const page = await secJson<RawColumns>(`https://data.sec.gov/submissions/${file.name}`);
          all = all.concat(toFilings(page, bare));
          key = pickKeyFilings(all);
        } catch {
          break;
        }
      }
    }

    return {
      cik,
      name: raw.name,
      tickers: raw.tickers ?? [],
      exchanges: raw.exchanges ?? [],
      sic: raw.sic ?? "",
      industry: raw.sicDescription ?? "",
      fiscalYearEnd: raw.fiscalYearEnd ?? null,
      ...key,
      recent: recent.slice(0, 40),
    };
  });
}

/** The filing the page offered under this accession, or null.
 *
 *  Both halves have to be searched, and the reason is the whole bug this
 *  fixes. `recent` is truncated to 40 rows to keep the cached payload small,
 *  but the three key filings are picked from the *entire* history — NVIDIA
 *  files enough Form 4s and 144s that its 10-K sits 109 rows deep — so a
 *  filing can be on screen, offered by `keyFilings`, and absent from `recent`.
 *  Validating against `recent` alone told the reader that the document they
 *  were looking at "is not in this company's recent index", which was both
 *  wrong and unfixable from their side.
 *
 *  What the page offered is what the button may pull: no more, so an arbitrary
 *  accession cannot be posted in to spend credits, and no less. */
export function findFiling(c: Company, accession: string): Filing | null {
  return (
    keyFilings(c).find((f) => f.accession === accession) ??
    c.recent.find((f) => f.accession === accession) ??
    null
  );
}

/** The filings the research page shows, newest first, with nulls dropped. */
export function keyFilings(c: Company): Filing[] {
  return [c.latest10K, c.latest10Q, c.latestEarnings].filter((f): f is Filing => f !== null);
}

/** A human label for a filing, since EDGAR gives only the form type. */
export function filingLabel(f: Filing): string {
  if (ANNUAL.has(f.form)) return `Annual report${f.period ? `, FY ending ${f.period}` : ""}`;
  if (f.form === "10-Q") return `Quarterly report${f.period ? `, quarter ending ${f.period}` : ""}`;
  if (f.form === "8-K") return "Earnings release";
  return f.form;
}
