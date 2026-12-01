/** The open questions, written from the company's own annual filing.
 *
 *  Nothing here spends. The filing index comes from EDGAR's submissions
 *  document, which is free and which the page itself has already read into the
 *  cache a few lines above this component, so this is a cache hit rather than a
 *  second fetch. The cache for the pull itself is read here on the server too,
 *  so a filing whose questions have already been paid for renders immediately
 *  and costs nothing; everything that costs anything is behind the button in
 *  `DebatesPull`, over a POST-only route.
 */
import { DEBATES_COST_USD, cachedDebates } from "@/lib/ai/debates";
import { company } from "@/lib/sec/submissions";
import DebatesPull from "./DebatesPull";

/** A 10-K's Item 1A and Item 7 are what the prompt is built around, and a
 *  foreign issuer's 20-F and 40-F carry the same two discussions under the
 *  same names. Anything else has no risk-factor section to argue from. */
const ANNUAL = new Set(["10-K", "20-F", "40-F"]);

export default async function DebatesSection({
  cik,
  symbol,
  name,
  fundLike,
}: {
  cik: string | null;
  symbol: string;
  name: string;
  fundLike: boolean;
}) {
  /* A fund arrives with a null CIK, and that is correct rather than missing:
     the CIK behind VOO belongs to Vanguard Index Funds, the trust that files
     for it, whose risk factors are the trust's and not the fund's. A fund
     files N-CSR and N-PORT reports, which have no Item 1A to read. So there
     is no button, because there is nothing it could honestly read. */
  if (fundLike || !cik) {
    return (
      <div className="pad">
        <p className="fine">
          No open questions for {symbol}
          {fundLike
            ? " — a fund files N-CSR and N-PORT reports, not an annual report with risk factors" +
              " and a management discussion to argue with."
            : " — it is not an EDGAR registrant, so there is no filing to read them out of."}
        </p>
      </div>
    );
  }

  const profile = await company(cik).catch(() => null);
  if (!profile) {
    return (
      <div className="pad">
        <p className="fine" role="status">
          EDGAR did not answer for {name || symbol}, so the filing index could not be read. The
          questions are written from the annual report, so there is nothing to offer until it
          does.{" "}
          <a
            href={`https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${cik}&type=10-K&dateb=&owner=include&count=40`}
            target="_blank"
            rel="noopener noreferrer"
          >
            EDGAR filing index
          </a>
        </p>
      </div>
    );
  }

  const annual =
    profile.latest10K && ANNUAL.has(profile.latest10K.form) ? profile.latest10K : null;

  if (!annual) {
    return (
      <div className="pad">
        <p className="fine">
          No annual report on EDGAR for {profile.name || symbol} yet. The open questions are read
          out of Item 1A and Item 7 of a 10-K, so there is nothing to read.{" "}
          <a
            href={`https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${cik}&type=10-K&dateb=&owner=include&count=40`}
            target="_blank"
            rel="noopener noreferrer"
          >
            EDGAR filing index
          </a>
        </p>
      </div>
    );
  }

  // A cache that cannot be read means "not pulled yet", not a broken page.
  const hit = await cachedDebates(cik, annual.accession).catch(() => null);

  return (
    <>
      <div className="pad debhead">
        <p className="fine">
          Where the argument about {profile.name || symbol} is still open, read out of its{" "}
          {annual.form}
          {annual.period ? ` for the period ending ${annual.period}` : ""} — the risk factors and
          the management discussion. Every claim comes from that document and nothing else.
        </p>
      </div>
      <DebatesPull
        cik={cik}
        accession={annual.accession}
        symbol={symbol}
        initial={hit}
        estimatedUsd={DEBATES_COST_USD}
      />
    </>
  );
}
