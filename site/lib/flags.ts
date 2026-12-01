/** The four dagger sections on a security page (valuation, comps, targets,
 *  debates) are sample content. On: the tab strip carries all five sections and
 *  the footer legend explains the dagger. Off: only Filings, and the legend
 *  drops that clause.
 *
 *  Note what "sample content" means here: `book.securities` in lib/data.ts
 *  carries NVDA and nothing else, so on every other ticker these four tabs say
 *  "Sample research covers NVDA only" and point back at Filings. */
export const SHOW_SAMPLE_SECTIONS = true;
