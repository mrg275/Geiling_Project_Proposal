"use client";

import { useEffect, useState } from "react";
import { HOLDINGS_EVENT, loadBook, sampleChosen } from "@/lib/local/holdings";

/** The footer's sentence about where the book's figures come from.
 *
 *  The sample view gets the original warning: no brokerage is connected and
 *  the book is invented. Once holdings are imported and the sample switch is
 *  off, that warning is wrong, so the sentence says what is true instead.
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

  if (imported) {
    return (
      <>
        Figures about the book come from the holdings file imported into this browser and the
        price route; where a sample price stands in for a live one, it is labelled{" "}
        <i>sample</i>.
      </>
    );
  }
  return (
    <>
      No brokerage is connected, so every figure about the book itself, including the sample
      dated {asOf}, is invented.
    </>
  );
}
