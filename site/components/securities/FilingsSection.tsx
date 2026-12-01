import { cache } from "@/lib/cache";
import type { TakeawaysResult } from "@/lib/ai/takeaways";
import { typicalPullCostUsd } from "@/lib/ai/takeaways";
import { filingLabel, keyFilings, type Company } from "@/lib/sec/submissions";
import PullTakeaways from "./PullTakeaways";

/** The last 10-K, 10-Q and earnings release — real, from EDGAR, for any ticker.
 *
 *  The cache is read here on the server, so a filing whose takeaways were
 *  already pulled renders them immediately and spends nothing. Only the button
 *  underneath an un-pulled filing costs anything.
 */
export default async function FilingsSection({
  profile,
  fund = false,
}: {
  profile: Company;
  fund?: boolean;
}) {
  const filings = keyFilings(profile);

  if (filings.length === 0) {
    return <NoFilings cik={profile.cik} fund={fund} />;
  }

  const withCache = await Promise.all(
    filings.map(async (filing) => ({
      filing,
      // A cache that cannot be read means "not pulled yet", not a broken page.
      cached: await cache
        .get<TakeawaysResult>(`ai:takeaways:${profile.cik}:${filing.accession}`)
        .catch(() => null),
    })),
  );

  return (
    <>
      {withCache.map(({ filing, cached: hit }) => (
        <article className="art" key={filing.accession}>
          <div className="src">
            <span>{filing.form}</span>
            <span>Filed {filing.filed}</span>
            {filing.period && <span>Period ending {filing.period}</span>}
          </div>
          <h3>{filingLabel(filing)}</h3>

          <div className="btns" style={{ margin: "10px 0 0" }}>
            <a className="btn sec" href={filing.url} target="_blank" rel="noopener noreferrer">
              Open document
            </a>
            <a className="btn sec" href={filing.indexUrl} target="_blank" rel="noopener noreferrer">
              All exhibits
            </a>
          </div>

          <PullTakeaways
            cik={profile.cik}
            accession={filing.accession}
            initial={hit}
            estimatedUsd={typicalPullCostUsd(filing.form)}
          />
        </article>
      ))}
    </>
  );
}

/** The empty state. A fund files N-CSR and N-PORT, never a 10-K, so it says
 *  that rather than implying something is missing. */
export function NoFilings({ cik, fund }: { cik?: string; fund: boolean }) {
  const index = cik
    ? `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${cik}&owner=include&count=40`
    : null;
  return (
    <div className="pad">
      <p className="fine">
        {fund
          ? "A fund: it files N-CSR and N-PORT reports, not 10-Ks."
          : "No annual, quarterly or earnings report on EDGAR yet."}
        {index && (
          <>
            {" "}
            <a href={index} target="_blank" rel="noopener noreferrer">
              EDGAR filings
            </a>
          </>
        )}
      </p>
    </div>
  );
}
