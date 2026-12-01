/** The open questions, written from the filings on a button press. Owned by
 *  the debates work — the model call lives behind a POST route. */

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
  return (
    <div className="pad">
      <p className="fine">
        No questions for {symbol}
        {fundLike ? " — a fund has no filings to read them out of." : "."}
        {cik && name ? "" : ""}
      </p>
    </div>
  );
}
