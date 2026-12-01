/** Your convictions and seedlings, kept in this browser.
 *
 *  Same rule as the holdings: the repo is public and the server is shared, so
 *  what you believe and what you hold stay on the device. Nothing here makes a
 *  network request.
 */

export interface Seed {
  id: string;
  idea: string;
  /** "What would make this firm?" */
  firmWhen: string;
  /** Set once it has been written up; the id of the conviction it became. */
  promotedTo?: string | null;
  /** Older saves marked promotion with a flag and no link. */
  promoted?: boolean;
}

export interface UserConviction {
  id: string;
  /** The sentence as you said it. */
  title: string;
  /** A few words, for lists and tags. */
  short: string;
  /** Self-rated 1-10. */
  score: number;
  /** ISO date. */
  added: string;
  /** The five pressure-test answers, in question order. */
  answers: string[];
  /** The questions those answers go with.
   *
   *  Stored on the conviction rather than looked up, because they are written
   *  against this particular claim and no longer exist anywhere else. Absent
   *  on anything saved before the questions were generated; those fall back to
   *  the standard five, which is what they were actually asked. The shape is
   *  inlined rather than imported from lib/ai/pressure so this file keeps no
   *  link to a server module. */
  asked?: { label: string; question: string }[];
  /** The strongest case against the claim, as the model put it at the time. */
  challenge?: string;
  /** Tickers that express it. Need not be held. */
  tickers: string[];
  /** The seedling it grew from, if any. */
  fromSeedling: string | null;
}

const CONVICTIONS_KEY = "conviction-user-convictions";
const SEEDS_KEY = "conviction-seedlings";
export const CONVICTIONS_EVENT = "conviction-user-convictions";

export const STARTER_SEEDS: Seed[] = [
  {
    id: "s1",
    idea: "Memory, not compute, is the next AI bottleneck",
    firmWhen: "HBM supply stays sold out through 2027 and two more vendors confirm pricing power.",
  },
  {
    id: "s2",
    idea: "Grid equipment lead times keep widening",
    firmWhen: "Transformer and switchgear backlogs rise for two more quarters.",
  },
];

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new Error("This browser blocked local storage, so this cannot be kept.");
  }
  window.dispatchEvent(new Event(CONVICTIONS_EVENT));
}

export function loadSeeds(): Seed[] {
  const seeds = read<Seed[]>(SEEDS_KEY);
  return Array.isArray(seeds) ? seeds.filter((s) => s && typeof s.id === "string") : STARTER_SEEDS;
}

export function saveSeeds(seeds: Seed[]) {
  write(SEEDS_KEY, seeds);
}

export function seedById(id: string): Seed | null {
  return loadSeeds().find((s) => s.id === id) ?? null;
}

export function loadConvictions(): UserConviction[] {
  const list = read<UserConviction[]>(CONVICTIONS_KEY);
  return Array.isArray(list)
    ? list.filter((c) => c && typeof c.id === "string" && typeof c.title === "string")
    : [];
}

export function convictionById(id: string): UserConviction | null {
  return loadConvictions().find((c) => c.id === id) ?? null;
}

/** Save a new conviction and, when it came from a seedling, link the two. */
export function addConviction(c: Omit<UserConviction, "id" | "added">): UserConviction {
  const full: UserConviction = {
    ...c,
    id: `u${Date.now().toString(36)}`,
    added: new Date().toISOString().slice(0, 10),
  };
  write(CONVICTIONS_KEY, [full, ...loadConvictions()]);
  if (c.fromSeedling) {
    saveSeeds(loadSeeds().map((s) => (s.id === c.fromSeedling ? { ...s, promotedTo: full.id } : s)));
  }
  return full;
}

export function updateConviction(id: string, patch: Partial<Omit<UserConviction, "id">>) {
  write(
    CONVICTIONS_KEY,
    loadConvictions().map((c) => (c.id === id ? { ...c, ...patch } : c)),
  );
}

export function deleteConviction(id: string) {
  write(
    CONVICTIONS_KEY,
    loadConvictions().filter((c) => c.id !== id),
  );
  // The seedling it came from goes back to being a seedling.
  saveSeeds(loadSeeds().map((s) => (s.promotedTo === id ? { ...s, promotedTo: null } : s)));
}

/** "AMD, nvda ,BRK.B" -> ["AMD", "NVDA", "BRK.B"] */
export function parseTickers(text: string): string[] {
  return [
    ...new Set(
      text
        .split(/[\s,;]+/)
        .map((t) => t.trim().toUpperCase())
        .filter((t) => /^[A-Z][A-Z0-9.\-]{0,9}$/.test(t)),
    ),
  ];
}

/** A few words from the sentence, for when no short name is given. */
export function shortFrom(title: string): string {
  const words = title.replace(/[.!?]+$/, "").split(/\s+/);
  return words.length <= 5 ? words.join(" ") : words.slice(0, 5).join(" ") + "…";
}
