/** What a price implies about the filed figures, and what a range of multiples
 *  implies about the price. Arithmetic, nothing else.
 *
 *  ## Why this file exists instead of analyst targets
 *
 *  The tab it feeds is called Targets, and the obvious content for it —
 *  "Morgan Stanley, $180, Overweight" — is licensed data. Consensus estimates
 *  sit behind a paid feed this project does not have, and the three ways of
 *  getting them without one are all worse than showing nothing: scraping a
 *  broker's site, guessing, or asking a model to recall a target it half
 *  remembers. Each of those puts a real firm's name beside a number that firm
 *  never published, which is the single most damaging thing this app could
 *  print. So there are no analysts here, not even as placeholders.
 *
 *  What is left is the honest half of the same question. A price target is a
 *  multiple applied to an earnings figure; the multiple is the opinion and the
 *  earnings are the fact. This file does the applying and leaves the opinion to
 *  the reader: given the EPS the company filed, a range of multiples implies a
 *  range of prices, and given today's price, today's multiple implies something
 *  about what the earnings have to do. Both directions are division.
 *
 *  Pure functions, no I/O. The EPS comes from `lib/sec/financials.ts` and the
 *  price from the market layer, both of which carry their own provenance; this
 *  file adds no source of its own, so there is nothing here to cite beyond the
 *  arithmetic.
 */

/** One row of the ladder: a multiple, and the price it implies. */
export interface Rung {
  /** The multiple this row stands for. */
  multiple: number;
  /** `multiple × eps`, in the currency the EPS is filed in. */
  price: number;
  /** Percent from today's price. Zero on the marked row, by construction. */
  fromPrice: number;
  /** True on the one row that is the company's own multiple today, which is
   *  inserted rather than rounded to. A reader should not have to divide to
   *  find out where today sits among the rows. */
  now: boolean;
}

export interface Ladder {
  /** Ascending by multiple. Six rows: five round ones and today's. */
  rungs: Rung[];
  /** Today's multiple: price ÷ filed EPS. */
  now: number;
  /** The gap between the round rungs, which is also what makes the ladder
   *  legible — see `niceStep`. */
  step: number;
}

/** Steps a reader can hold in their head: 2, 5, 20, 0.5. Anything else — 3.7,
 *  6, 17 — makes a column of multiples that has to be read rather than
 *  scanned. */
const NICE = [1, 2, 5];

/** Rounds `target` to the nearest 1-2-5 step, nearest measured in log space
 *  because 40 is closer to 50 than to 20 the way a reader sees it (one is a
 *  quarter away, the other is half). */
function niceStep(target: number): number {
  if (!Number.isFinite(target) || target <= 0) return 1;
  const decade = Math.floor(Math.log10(target));
  let best = 1;
  let gap = Infinity;
  for (const k of [decade - 1, decade, decade + 1]) {
    for (const n of NICE) {
      const candidate = n * 10 ** k;
      const d = Math.abs(Math.log10(candidate / target));
      if (d < gap) {
        gap = d;
        best = candidate;
      }
    }
  }
  return best;
}

/** `0.1 + 0.2` problems reach the screen as "30.000000000000004×". */
const tidy = (n: number) => Number(n.toFixed(4));

/** How many round rungs, how far the window reaches either side of today's
 *  multiple, and what fraction of today's multiple a step is aiming for.
 *
 *  Five rungs two steps out puts today near the middle of the ladder. The
 *  divisor sets how wide that window is: a step of a sixth makes the ladder
 *  span about two thirds of today's multiple, which is roughly a third either
 *  side — far enough to be a range and near enough that every row is a figure
 *  someone might actually argue for. A fifth was the first try and reads
 *  worse: NVIDIA at 37.6× came out as 20/30/40/50/60, where the bottom rung
 *  asks what the shares would be worth if they halved. */
const RUNGS = 5;
const REACH = 2;
const SPAN = 6;

/** A round rung this close to today's multiple is dropped, because the two
 *  rows would print the same price and only one of them would be true. Half a
 *  percent: closer than the rounding on the prices themselves. */
const COLLAPSE = 0.005;

/** A ladder of multiples around the one the company trades at.
 *
 *  The step is chosen from today's multiple rather than fixed, which is the
 *  whole reason this is a function and not a constant. A fixed 10/15/20/25 is
 *  the right ladder for about a third of the market and nonsense for the rest:
 *  it is five rows of "far below" for a filer at 90× and five rows of "far
 *  above" for one at 6×, and in neither case does it tell the reader anything
 *  about the company they are looking at.
 *
 *  Null when the inputs cannot support a multiple at all. A multiple on
 *  negative earnings is not a small distortion, it is meaningless — the price
 *  it implies is negative, and the ladder would read as though a loss-making
 *  company were worth less than nothing at a higher multiple. The caller says
 *  so in words instead.
 */
export function ladder(price: number, eps: number): Ladder | null {
  if (!Number.isFinite(price) || !Number.isFinite(eps) || price <= 0 || eps <= 0) return null;

  const now = price / eps;
  const step = niceStep(now / SPAN);
  const centre = Math.round(now / step) * step;
  // A zero or negative multiple implies a zero or negative price, which is not
  // a reading of anything. Where the window would reach below zero it slides
  // up instead of being clipped, so there are always five round rungs.
  const lowest = Math.max(step, centre - REACH * step);

  const rounds = Array.from({ length: RUNGS }, (_, i) => tidy(lowest + i * step)).filter(
    (m) => Math.abs(m - now) / now > COLLAPSE,
  );

  const rungs = [...rounds, now]
    .sort((a, b) => a - b)
    .map((multiple) => ({
      multiple,
      // Today's row takes the price it was derived from, not the product of a
      // rounded multiple: "$184.26, 0.0% from today" is the only honest way to
      // print the row the reader is standing on.
      price: multiple === now ? price : multiple * eps,
      fromPrice: multiple === now ? 0 : ((multiple * eps) / price - 1) * 100,
      now: multiple === now,
    }));

  return { rungs, now, step };
}

export interface Reverse {
  /** The multiple today's price sits at. */
  now: number;
  /** The round multiple the reading is taken against: the bottom rung of the
   *  ladder, so the page is comparing today with something already on screen
   *  rather than with a number pulled from nowhere. */
  reference: number;
  /** The EPS that would put today's price at `reference`. */
  epsNeeded: number;
  /** Percent the filed EPS has to move to become `epsNeeded`. */
  move: number;
  /** What one more dollar of annual EPS is worth in price at today's multiple
   *  — which is today's multiple, in dollars. The same division read the
   *  other way round. */
  perDollar: number;
}

/** The ladder read backwards: what today's price asks of the earnings.
 *
 *  Not a forecast and not a target. It is the same division as the ladder with
 *  the unknown moved to the other side — the price and a multiple are given,
 *  and the earnings that would satisfy them fall out. Whether the company gets
 *  there is exactly the judgement this section refuses to make for the reader.
 */
export function reverse(price: number, eps: number, l: Ladder): Reverse | null {
  if (!Number.isFinite(price) || !Number.isFinite(eps) || price <= 0 || eps <= 0) return null;
  const reference = l.rungs[0].multiple;
  if (reference <= 0) return null;
  const epsNeeded = price / reference;
  return {
    now: l.now,
    reference,
    epsNeeded,
    move: (epsNeeded / eps - 1) * 100,
    perDollar: l.now,
  };
}

/** Where a price sits between two levels, 0 to 100, clamped.
 *
 *  The header's 52-week track computes the same thing for the same price; this
 *  is the one duplicated line in the file, and duplicating it is cheaper than
 *  a shared helper that two components would then have to agree about. Null
 *  when there is no span to place anything in — a symbol whose high and low are
 *  the same price has one session of history, not a range.
 */
export function placeInRange(price: number | null, low: number, high: number): number | null {
  const span = high - low;
  if (price === null || !Number.isFinite(span) || span <= 0) return null;
  return Math.min(100, Math.max(0, ((price - low) / span) * 100));
}
