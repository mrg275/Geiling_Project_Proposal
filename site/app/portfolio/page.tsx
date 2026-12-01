import PortfolioHome from "@/components/portfolio/PortfolioHome";
import HideToggle from "@/components/portfolio/HideToggle";
import Flagged from "@/components/portfolio/Flagged";
import HoldingsTable from "@/components/portfolio/HoldingsTable";
import PerformanceChart from "@/components/PerformanceChart";
import TodaysRead from "@/components/portfolio/TodaysRead";
import YourData from "@/components/portfolio/YourData";
import NotionSync from "@/components/portfolio/NotionSync";
import { book } from "@/lib/data";
import { direction, dollars, pct, usd0 } from "@/lib/format";
import { bookTotals } from "@/lib/portfolio";

/** The invented book, unchanged, for the demo switch and for anyone who has
 *  not imported anything. Every figure in it is sample, and it says so. */
function SampleBook() {
  const totals = bookTotals();

  return (
    <>
      <div className="tiles" style={{ marginBottom: 16 }}>
        <div className="tile">
          <div className="k">Book value <HideToggle /></div>
          <div className="v amt">{usd0(book.total)}</div>
          <div className="d fine">Sample book, invented figures</div>
        </div>
        <div className="tile">
          <div className="k">Today</div>
          <div className={`v amt ${direction(totals.day)}`}>{dollars(totals.day)}</div>
          <div className={`d ${direction(totals.day)}`}>{pct(totals.dayPct)}</div>
        </div>
        <div className="tile">
          <div className="k">All time</div>
          <div className={`v amt ${direction(totals.gain)}`}>{dollars(totals.gain)}</div>
          <div className={`d ${direction(totals.gain)}`}>{pct(book.totalPct)}</div>
        </div>
        <div className="tile">
          <div className="k">Cash</div>
          <div className="v amt">{usd0(book.cash)}</div>
          <div className="d fine">{((book.cash / book.total) * 100).toFixed(1)}% of book</div>
        </div>
      </div>

      <div className="grid c2">
        <div className="grid">
          <PerformanceChart title="Performance" />
          <HoldingsTable />
        </div>
        <div className="grid">
          <TodaysRead />
          <Flagged />
        </div>
      </div>
    </>
  );
}

export const metadata = { title: "Portfolio" };

/** Your imported holdings when there are any, the sample book when you ask
 *  for it, and an import card otherwise. Which one shows is decided in the
 *  browser, because that is the only place the holdings exist.
 *
 *  Backup and restore sit under all three. This is the page that already takes
 *  a book *in*, so it is where someone looks for how to get one out, and it
 *  saves a sixth item on a nav that is deliberately five. */
export default function PortfolioPage() {
  return (
    <>
      <PortfolioHome sample={<SampleBook />} />
      <YourData />
      <NotionSync />
    </>
  );
}
