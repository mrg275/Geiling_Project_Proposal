/** Which research sections exist, and which of them are drawn from a source.
 *
 *  One definition, read by the tab strip and by the page, so the two cannot
 *  disagree about what is real. A section listed in REAL_SECTIONS renders
 *  without a dagger and must not depend on `lib/data.ts` having the ticker; a
 *  section outside it is sample content and only appears when
 *  SHOW_SAMPLE_SECTIONS is on.
 *
 *  Backing a section out is deleting one line from REAL_SECTIONS: it falls
 *  behind the flag again rather than printing invented numbers as real ones.
 */
import { SHOW_SAMPLE_SECTIONS } from "@/lib/flags";

export type SectionId = "valuation" | "comps" | "targets" | "filings" | "debates";

export const REAL_SECTIONS = new Set<SectionId>([
  "valuation",
  "comps",
  "targets",
  "filings",
  "debates",
]);

const ALL_SECTIONS: { id: SectionId; label: string }[] = [
  { id: "valuation", label: "Valuation" },
  { id: "comps", label: "Comps" },
  { id: "targets", label: "Targets" },
  { id: "filings", label: "Filings" },
  { id: "debates", label: "Debates" },
];

export const SECTIONS = ALL_SECTIONS.filter(
  (s) => SHOW_SAMPLE_SECTIONS || REAL_SECTIONS.has(s.id),
);
