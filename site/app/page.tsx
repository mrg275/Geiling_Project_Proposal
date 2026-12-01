import Link from "next/link";
import SecuritySearch from "@/components/securities/SecuritySearch";
import { positionsByValue } from "@/lib/portfolio";

export const metadata = { title: "Securities · Conviction" };

export default function SecuritiesPage() {
  const held = positionsByValue().slice(0, 6);

  return (
    <div className="md">
      <SecuritySearch />
      <section className="pane">
        <header>
          <h2>Any publicly traded security</h2>
        </header>
        <div className="pad">
          <p className="sub">Price, chart, filings and takeaways for any US ticker or fund.</p>
          <nav className="filters" style={{ marginTop: 16 }} aria-label="Your positions">
            {held.map((p) => (
              <Link key={p.ticker} href={`/securities/${p.ticker}`}>
                {p.ticker}
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </div>
  );
}
