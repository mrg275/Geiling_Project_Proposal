/** What a price implies, from the filed figures. Owned by the targets work. */

export function TargetsSkeleton() {
  return (
    <div className="pad">
      <p className="fine" role="status">
        Reading the statements…
      </p>
    </div>
  );
}

export default async function TargetsSection({
  cik,
  symbol,
  price,
  priceSample,
  shares,
  fundLike,
}: {
  cik: string | null;
  symbol: string;
  price: number | null;
  /** True when the price is the sample generator's, not a live quote. */
  priceSample: boolean;
  shares: number | null;
  fundLike: boolean;
}) {
  return (
    <div className="pad">
      <p className="fine">
        Nothing to work from for {symbol}
        {fundLike ? " — a fund files holdings, not earnings." : "."}
        {cik && price !== null && shares !== null && !priceSample ? "" : ""}
      </p>
    </div>
  );
}
