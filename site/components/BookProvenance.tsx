"use client";

import { useEffect, useState } from "react";
import { SHOW_SAMPLE_SECTIONS } from "@/lib/flags";
import { HOLDINGS_EVENT, loadBook, sampleChosen } from "@/lib/local/holdings";

/** The footer: the provenance legend, then one line on where the book comes
 *  from — sample (no brokerage connected) or the imported file.
 *  Holdings live in localStorage, so the server always renders the sample
 *  wording and this swaps it after mount. */
export default function BookProvenance({ asOf }: { asOf: string }) {
  const [imported, setImported] = useState(false);

  useEffect(() => {
    const read = () => setImported(!sampleChosen() && loadBook() !== null);
    read();
    window.addEventListener(HOLDINGS_EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(HOLDINGS_EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);

  const legend = (
    <>
      Every figure prints the source that fixes it; a <b>sample</b> tag means the
      figure was invented for this build
      {SHOW_SAMPLE_SECTIONS && (
        <>
          , and <b>†</b> marks a research section that is not yet determined
        </>
      )}
      .{" "}
    </>
  );
  if (imported) {
    return <>{legend}Book: your imported file, priced by the price route.</>;
  }
  return <>{legend}No brokerage connected; sample book as of {asOf}.</>;
}
