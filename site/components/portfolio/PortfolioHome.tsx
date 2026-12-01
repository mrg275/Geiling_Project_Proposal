"use client";

import { useEffect, useState } from "react";
import ImportHoldings from "@/components/portfolio/ImportHoldings";
import MyBook from "@/components/portfolio/MyBook";
import {
  HOLDINGS_EVENT,
  chooseSample,
  clearBook,
  loadBook,
  sampleChosen,
  type StoredBook,
} from "@/lib/local/holdings";

type View = "loading" | "mine" | "sample" | "empty";

/** Which book is on screen.
 *
 *  Three states, and the switch between the first two is always visible so a
 *  projector demo never has to show anyone's real holdings:
 *
 *    mine   - holdings imported into this browser, priced live
 *    sample - the invented book, labelled as such
 *    empty  - nothing imported: an import card and the sample switch
 */
export default function PortfolioHome({ sample }: { sample: React.ReactNode }) {
  const [book, setBook] = useState<StoredBook | null>(null);
  const [wantSample, setWantSample] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    const read = () => {
      setBook(loadBook());
      setWantSample(sampleChosen());
    };
    read();
    setMounted(true);
    window.addEventListener(HOLDINGS_EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(HOLDINGS_EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);

  const view: View = !mounted ? "loading" : wantSample ? "sample" : book ? "mine" : "empty";

  return (
    <>
      <div className="pf-bar">
        <div className="seg" role="group" aria-label="Which book to show">
          <button
            type="button"
            aria-pressed={view === "mine" || view === "empty"}
            onClick={() => chooseSample(false)}
          >
            Your holdings
          </button>
          <button type="button" aria-pressed={view === "sample"} onClick={() => chooseSample(true)}>
            Sample data
          </button>
        </div>
        {view === "mine" && book && (
          <div className="pf-actions">
            <button type="button" className="btn gh" onClick={() => setImporting((v) => !v)}>
              {importing ? "Cancel import" : "Replace holdings"}
            </button>
            <button
              type="button"
              className="btn gh"
              onClick={() => {
                if (window.confirm("Remove the imported holdings from this browser?")) {
                  clearBook();
                  setImporting(false);
                }
              }}
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {view === "loading" && (
        <section className="pane">
          <div className="pad-b">
            <p className="fine">Reading holdings stored in this browser…</p>
          </div>
        </section>
      )}

      {view === "sample" && (
        <>
          <p className="pf-note">
            <span className="pill">sample</span> Every figure below is invented for the demo. No
            holdings are shown. Switch to &ldquo;Your holdings&rdquo; to see an imported book.
          </p>
          {sample}
        </>
      )}

      {view === "empty" && <ImportHoldings empty />}

      {view === "mine" && book && (
        <>
          {importing && <ImportHoldings onDone={() => setImporting(false)} />}
          <MyBook book={book} />
        </>
      )}
    </>
  );
}
