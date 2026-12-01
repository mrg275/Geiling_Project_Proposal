/** Peers, from EDGAR. Owned by the comps work — see lib/sec/peers.ts. */

export function CompsSkeleton() {
  return (
    <div className="pad">
      <p className="fine" role="status">
        Reading peer filings…
      </p>
    </div>
  );
}

export default async function CompsSection({
  cik,
  symbol,
  fundLike,
}: {
  /** Null for a fund and for anything not in EDGAR's registrant index. */
  cik: string | null;
  symbol: string;
  fundLike: boolean;
}) {
  return (
    <div className="pad">
      <p className="fine">
        No peer set for {symbol}
        {fundLike ? " — a fund's peers are other funds, which EDGAR does not group." : "."}
        {cik ? "" : ""}
      </p>
    </div>
  );
}
