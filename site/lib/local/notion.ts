/** Notion sync: where the token lives, and what a push and a pull actually do.
 *
 *  Conviction has no database by design — the convictions, the book, the saved
 *  stories and the categories are in one browser's local storage and never
 *  cross the network. That is the app's strongest claim and the thing the
 *  security note leans on. The hole it leaves is real, though: Safari throws
 *  away local storage for a site nobody has visited for seven days, and
 *  "clear browsing data" takes the lot.
 *
 *  This closes that hole without giving the claim up. The owner's own Notion
 *  workspace is the second copy; the integration token sits in this browser
 *  beside the data; the server is a proxy that stores and logs nothing. A
 *  visitor to the public URL has no token, and there is nothing on the server
 *  to take.
 *
 *  **The pull is the import, with a different transport.** It does not write to
 *  storage itself. It turns five Notion databases into exactly the envelope
 *  `lib/local/backup.ts` already reads, hands it to `parseExport`, and commits
 *  it with `apply` — so the per-field validators, the replace/merge decision,
 *  the saved-story re-sort and the custom events that make open islands
 *  re-read are the ones already in use, not a second set written here that
 *  would drift from them. The push goes the same way round: `gather` then
 *  `parseExport` to get typed records out of untrusted storage, and only then
 *  the mapper.
 *
 *  **A push never deletes.** Rows in Notion that this browser does not have are
 *  counted and named, not archived. A sync that quietly removes rows is a sync
 *  nobody can trust with the only copy of anything.
 *
 *  **A pull never empties a slot.** A Notion database with no rows in it is
 *  indistinguishable from one that has never been pushed, so it is left alone
 *  and reported — the way to clear a slot is Your data, where it says so.
 */

import {
  FORMAT,
  VERSION,
  apply,
  gather,
  parseExport,
  replaceWarning,
  slotLabel,
  type ApplyResult,
  type ImportPlan,
  type Mode,
  type PlanValues,
} from "./backup";
import type { Category } from "./categories";
import type { Seed, UserConviction } from "./convictions";
import type { StoredBook } from "./holdings";
import type { SavedArticle } from "./saved";
import { SLOT_TITLE, SYNC_SLOTS, type SyncSlot } from "@/lib/notion/contract";
import { NotionError, createRow, queryAll, updateRow, type Waiting } from "@/lib/notion/client";
import { discover, type Discovery } from "@/lib/notion/discover";
import {
  categoryFromPage,
  categoryToProps,
  convictionFromPage,
  convictionToProps,
  holdingFromPage,
  holdingToProps,
  identityOf,
  savedFromPage,
  savedToProps,
  seedFromPage,
  seedToProps,
  type NotionPage,
} from "@/lib/notion/map";

/* ------------------------------------------------------------- storage ---- */

const TOKEN_KEY = "conviction-notion-token";
const DATABASES_KEY = "conviction-notion-databases";
const SYNCED_KEY = "conviction-notion-synced";

/** The three keys this module owns, for the panel to print. Deliberately not
 *  added to the backup in lib/local/backup.ts: a downloaded JSON file that
 *  carries a live workspace credential is a file nobody should be mailing
 *  themselves, and the token is one paste to replace. */
export const NOTION_KEYS = [TOKEN_KEY, DATABASES_KEY, SYNCED_KEY];

function get(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function set(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function loadToken(): string {
  return (get(TOKEN_KEY) ?? "").trim();
}

/** True when it was written. A browser with storage switched off refuses, and
 *  a panel that said "saved" anyway would be lying about where the token is. */
export function saveToken(token: string): boolean {
  return set(TOKEN_KEY, token.trim());
}

/** The token only. The database ids are not a secret and are kept, so pasting
 *  the token back does not mean finding the five databases again. */
export function forgetToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* Nothing to forget in a browser that refused to store it. */
  }
}

export type SlotIds = Partial<Record<SyncSlot, string>>;

export function loadDatabases(): SlotIds {
  const raw = get(DATABASES_KEY);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return {};
    const out: SlotIds = {};
    for (const slot of SYNC_SLOTS) {
      const value = (parsed as Record<string, unknown>)[slot];
      if (typeof value === "string" && value.length > 0) out[slot] = value;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveDatabases(ids: SlotIds): boolean {
  return set(DATABASES_KEY, JSON.stringify(ids));
}

export interface LastSync {
  at: string;
  direction: "push" | "pull";
}

export function loadLastSync(): LastSync | null {
  const raw = get(SYNCED_KEY);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { at, direction } = parsed as { at?: unknown; direction?: unknown };
    if (typeof at !== "string") return null;
    return { at, direction: direction === "pull" ? "pull" : "push" };
  } catch {
    return null;
  }
}

function markSynced(direction: "push" | "pull") {
  set(SYNCED_KEY, JSON.stringify({ at: new Date().toISOString(), direction } satisfies LastSync));
}

/* ------------------------------------------------------------- progress ---- */

export interface Step {
  /** The slot being worked on, or null for the search that precedes them. */
  slot: SyncSlot | null;
  /** What is happening, in the words the panel prints. */
  what: string;
  /** Records finished and records expected, for a count or a bar. */
  done: number;
  total: number;
}

export type OnStep = (step: Step) => void;

/* ----------------------------------------------------------- connecting ---- */

/** Run the search and remember what it found. The panel calls this on
 *  Connect / check, and both the push and the pull call it when no ids have
 *  been stored yet, so neither can fail with "no database" having never
 *  looked. */
export async function connect(token: string, waiting?: Waiting): Promise<Discovery> {
  const found = await discover(token, waiting);
  const ids: SlotIds = {};
  for (const slot of found.slots) if (slot.id) ids[slot.slot] = slot.id;
  saveDatabases(ids);
  return found;
}

/** The sentence for a database the search did not turn up. One place, because
 *  it is the single most likely thing to go wrong and the fix is not
 *  guessable. */
export function missingFix(title: string, more: boolean): string {
  return (
    `No database called "${title}" is shared with this integration` +
    (more ? ", at least not in the first hundred the search returned" : "") +
    ". In Notion, open the “Conviction — data” page, press ⋯ → Connections, " +
    "and add your integration — a database inside a page it cannot see is invisible to the API."
  );
}

/* ------------------------------------------------------- reading locally --- */

/** Typed records out of this browser, through the validators the backup file
 *  already uses rather than a second set written here.
 *
 *  `gather` reads the raw strings, which matters for one reason worth keeping
 *  in mind: it omits a key that has never been set, so a first visit's starter
 *  seedlings and starter categories are not pushed as though the owner had
 *  chosen them. A slot that has never been touched pushes nothing. */
function localRecords(): { values: PlanValues; notes: string[]; unreadable: string[] } {
  const { file, unreadable } = gather();
  const plan = parseExport(JSON.stringify(file), null);
  return {
    values: plan.values,
    notes: plan.notes,
    unreadable: unreadable.map((u) => `${u.label}: ${u.detail} — left out of the push.`),
  };
}

/* ------------------------------------------------------------- pushing ---- */

export interface PushSlot {
  slot: SyncSlot;
  label: string;
  title: string;
  created: number;
  updated: number;
  skipped: number;
  /** Rows in Notion this browser has nothing for. Counted, never archived. */
  strangers: number;
  /** Why anything was skipped, cut or could not be expressed. */
  notes: string[];
  /** Set when the slot did not run at all, or stopped part way. */
  error: string | null;
}

export interface PushResult {
  slots: PushSlot[];
  /** Repairs the local validators made on the way out, and keys this build
   *  cannot read. */
  notes: string[];
}

/** Three in a row is a schema problem, not a bad record: a property renamed in
 *  Notion fails identically for every row, and two hundred identical 400s is a
 *  rate limit and a wasted minute. */
const GIVE_UP_AFTER = 3;

/** Local → Notion. Updates a row that is already there, adds one that is not,
 *  and deletes nothing. */
export async function pushAll(
  token: string,
  onStep: OnStep,
  waiting?: Waiting,
): Promise<PushResult> {
  const local = localRecords();
  const notes = [...local.unreadable, ...local.notes];

  onStep({ slot: null, what: "Looking for the five databases…", done: 0, total: 5 });
  const found = await connect(token, waiting);
  const idFor = new Map(found.slots.map((s) => [s.slot, s.id] as const));

  const slots: PushSlot[] = [];
  /** A conviction's local id to its Notion page id, filled as the convictions
   *  go up, so a seedling's `Became` link has something to point at. */
  const convictionPages = new Map<string, string>();

  for (const slot of SYNC_SLOTS) {
    const report: PushSlot = {
      slot,
      label: slotLabel(slot),
      title: SLOT_TITLE[slot],
      created: 0,
      updated: 0,
      skipped: 0,
      strangers: 0,
      notes: [],
      error: null,
    };
    slots.push(report);

    const databaseId = idFor.get(slot) ?? null;
    if (!databaseId) {
      report.error = missingFix(SLOT_TITLE[slot], found.more);
      onStep({ slot, what: "not found in Notion", done: 0, total: 0 });
      continue;
    }

    const rows = rowsToPush(slot, local.values, report);
    if (rows === null) continue;

    try {
      onStep({ slot, what: `Reading what ${SLOT_TITLE[slot]} already holds…`, done: 0, total: rows.length });
      const existing = await queryAll(token, databaseId, undefined, waiting);
      const pageFor = new Map<string, string>();
      for (const page of existing) {
        const identity = identityOf(page, slot);
        if (identity && !pageFor.has(identity)) pageFor.set(identity, page.id);
      }

      if (slot === "convictions") {
        for (const [identity, pageId] of pageFor) convictionPages.set(identity, pageId);
      }

      report.strangers = Math.max(0, pageFor.size - rows.filter((r) => pageFor.has(r.identity)).length);

      let consecutive = 0;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        onStep({
          slot,
          what: `${SLOT_TITLE[slot]}: ${row.name}`,
          done: i,
          total: rows.length,
        });

        const properties = row.properties(convictionPages, report.notes);
        const pageId = pageFor.get(row.identity);
        try {
          if (pageId) {
            await updateRow(token, pageId, properties, waiting);
            report.updated++;
          } else {
            const made = await createRow(token, databaseId, properties, waiting);
            if (slot === "convictions") convictionPages.set(row.identity, made);
            report.created++;
          }
          consecutive = 0;
        } catch (error) {
          report.skipped++;
          consecutive++;
          report.notes.push(`${row.name} was not written: ${reason(error)}`);
          if (consecutive >= GIVE_UP_AFTER) {
            report.error =
              `${consecutive} rows in a row were refused the same way, so the rest of ` +
              `${SLOT_TITLE[slot]} was left alone rather than sending another ${rows.length - i - 1} ` +
              "requests that would fail. Fix the reason above and push again — the rows already " +
              "written are in Notion and a second push updates rather than duplicates them.";
            report.skipped += rows.length - i - 1;
            break;
          }
        }
      }

      onStep({ slot, what: `${SLOT_TITLE[slot]} done`, done: rows.length, total: rows.length });
    } catch (error) {
      report.error = reason(error);
    }
  }

  // Only when something actually went up. A last-synced time standing over a
  // run where every slot failed is the one lie this panel must not tell.
  if (slots.some((s) => s.created + s.updated > 0)) markSynced("push");
  return { slots, notes };
}

interface PushRow {
  /** The value a push matches on: Local ID, Feed ID or Ticker. */
  identity: string;
  /** What to call it in a progress line or a failure. */
  name: string;
  properties: (convictionPages: Map<string, string>, notes: string[]) => Record<string, unknown>;
}

/** One slot's records as rows to write, or null when there is nothing to push
 *  and the report already says why. */
function rowsToPush(slot: SyncSlot, values: PlanValues, report: PushSlot): PushRow[] | null {
  const nothing = (what: string): null => {
    report.notes.push(
      `Nothing is saved in this browser under ${report.label}, so ${what} was pushed. A push never ` +
        "deletes, so anything already in Notion was left as it is.",
    );
    return null;
  };

  switch (slot) {
    case "convictions": {
      const list: UserConviction[] | undefined = values.convictions;
      if (!list) return nothing("no conviction");
      return list.map((c) => ({
        identity: c.id,
        name: c.short || c.title.slice(0, 50),
        properties: (_pages, notes) => convictionToProps(c, notes),
      }));
    }
    case "seedlings": {
      const list: Seed[] | undefined = values.seedlings;
      if (!list) return nothing("no seedling");
      return list.map((seed) => ({
        identity: seed.id,
        name: seed.idea.slice(0, 50),
        properties: (pages, notes) =>
          seedToProps(seed, seed.promotedTo ? pages.get(seed.promotedTo) ?? null : null, notes),
      }));
    }
    case "categories": {
      const list: Category[] | undefined = values.categories;
      if (!list) return nothing("no category");
      return list.map((category) => ({
        identity: category.id,
        name: category.label,
        properties: () => categoryToProps(category),
      }));
    }
    case "saved": {
      const list: SavedArticle[] | undefined = values.saved;
      if (!list) return nothing("no saved story");
      return list.map((article) => ({
        identity: article.id,
        name: article.title.slice(0, 50),
        properties: (_pages, notes) => savedToProps(article, notes),
      }));
    }
    case "holdings": {
      const book: StoredBook | undefined = values.holdings;
      if (!book) return nothing("no position");
      return book.holdings.map((holding) => ({
        identity: holding.ticker,
        name: holding.ticker,
        properties: (_pages, notes) => holdingToProps(holding, book, notes),
      }));
    }
  }
}

/* -------------------------------------------------------------- pulling ---- */

export interface PullSlot {
  slot: SyncSlot;
  label: string;
  title: string;
  /** Rows Notion returned. */
  rows: number;
  /** Records this build could read out of them. */
  read: number;
  notes: string[];
  error: string | null;
}

export interface PullRead {
  slots: PullSlot[];
  /** The envelope, ready for `parseExport`. */
  plan: ImportPlan;
  /** What the shared validators had to repair or drop, on top of the per-slot
   *  notes above. */
  notes: string[];
}

export interface PullDone {
  mode: Mode;
  result: ApplyResult;
}

/** Notion → an import plan. Writes nothing: the panel shows this, asks, and
 *  only then calls `commitPull`. The same two-step as Your data, for the same
 *  reason — a half-restored browser is worse than a failed restore. */
export async function readFromNotion(
  token: string,
  onStep: OnStep,
  waiting?: Waiting,
): Promise<PullRead> {
  onStep({ slot: null, what: "Looking for the five databases…", done: 0, total: 5 });
  const found = await connect(token, waiting);
  const idFor = new Map(found.slots.map((s) => [s.slot, s.id] as const));

  const slots: PullSlot[] = [];
  const pages = new Map<SyncSlot, NotionPage[]>();

  for (const slot of SYNC_SLOTS) {
    const report: PullSlot = {
      slot,
      label: slotLabel(slot),
      title: SLOT_TITLE[slot],
      rows: 0,
      read: 0,
      notes: [],
      error: null,
    };
    slots.push(report);

    const databaseId = idFor.get(slot) ?? null;
    if (!databaseId) {
      report.error = missingFix(SLOT_TITLE[slot], found.more);
      continue;
    }

    try {
      onStep({ slot, what: `Reading ${SLOT_TITLE[slot]}…`, done: 0, total: 0 });
      const rows = await queryAll(
        token,
        databaseId,
        (seen) => onStep({ slot, what: `Reading ${SLOT_TITLE[slot]}…`, done: seen, total: seen }),
        waiting,
      );
      report.rows = rows.length;
      pages.set(slot, rows);
    } catch (error) {
      report.error = reason(error);
    }
  }

  const values = assemble(pages, slots);

  const data: Record<string, unknown> = {};
  for (const slot of SYNC_SLOTS) {
    const value = values[slot];
    if (value !== undefined) data[slot] = value;
  }

  const plan = parseExport(
    JSON.stringify({
      format: FORMAT,
      version: VERSION,
      exportedAt: new Date().toISOString(),
      note: "Read back from Notion.",
      data,
    }),
    null,
  );

  return { slots, plan, notes: plan.notes };
}

/** Write a plan the panel has shown and the owner has confirmed. Delegates to
 *  the import's own `apply`, so the events that make the other islands re-read
 *  are fired by the module that owns them. */
export function commitPull(plan: ImportPlan, mode: Mode): PullDone {
  const result = apply(plan, mode);
  markSynced("pull");
  return { mode, result };
}

/** What a replace is about to overwrite, in the import's own words. */
export const pullWarning = replaceWarning;

/** Rows into records, including the one thing that cannot be done a row at a
 *  time: the seedling-to-conviction link.
 *
 *  Locally that link is two fields — a seedling's `promotedTo` and a
 *  conviction's `fromSeedling`. In Notion it is one relation on the Seedlings
 *  side, pointing at a conviction *page*. So the convictions are read first to
 *  learn which page is which conviction, and both local fields are rebuilt from
 *  the relation. A link to a page this pull did not read cannot be resolved,
 *  and that is said rather than dropped.
 */
function assemble(
  pages: Map<SyncSlot, NotionPage[]>,
  slots: PullSlot[],
): Partial<Record<SyncSlot, unknown>> {
  const reports = new Map(slots.map((s) => [s.slot, s] as const));
  const out: Partial<Record<SyncSlot, unknown>> = {};

  /** One slot's rows, read one at a time, with the per-slot report to write
   *  into. Returns nothing when the slot was never read — a database that was
   *  not found, or a read that failed, both of which the report already
   *  explains in its own words. */
  function each<T>(slot: SyncSlot, read: (page: NotionPage, where: string, notes: string[]) => T | null) {
    const rows = pages.get(slot);
    const report = reports.get(slot);
    if (!rows || !report) return null;
    const kept: T[] = [];
    rows.forEach((page, i) => {
      const value = read(page, `Row ${i + 1} of ${SLOT_TITLE[slot]}`, report.notes);
      if (value !== null) kept.push(value);
    });
    report.read = kept.length;
    if (kept.length === 0) report.notes.push(emptyNote(slot));
    return { kept, report };
  }

  /* -- convictions, first, because the seedlings point at them -- */
  const convictionByPage = new Map<string, string>();
  const convictions = each("convictions", (page, where, notes) => {
    const read = convictionFromPage(page, null, where, notes);
    if (read) convictionByPage.set(page.id, read.id);
    return read;
  });

  /* -- seedlings, resolving the relation both ways -- */
  const seedByConviction = new Map<string, string>();
  const seeds = each("seedlings", (page, where, notes) => {
    const read = seedFromPage(page, where, notes);
    if (!read) return null;
    if (read.becamePage) {
      const became = convictionByPage.get(read.becamePage);
      if (became) {
        read.seed.promotedTo = became;
        seedByConviction.set(became, read.seed.id);
      } else {
        notes.push(
          `${where} ("${read.seed.idea.slice(0, 40)}") links to a conviction this pull did not read, so ` +
            `it comes back without the link. Pull ${SLOT_TITLE.convictions} at the same time and the ` +
            "link is rebuilt.",
        );
      }
    }
    return read.seed;
  });
  if (seeds && seeds.kept.length > 0) out.seedlings = seeds.kept;

  if (convictions && convictions.kept.length > 0) {
    for (const conviction of convictions.kept) {
      conviction.fromSeedling = seedByConviction.get(conviction.id) ?? null;
    }
    out.convictions = convictions.kept;
  }

  const categories = each("categories", (page, where, notes) => categoryFromPage(page, where, notes));
  if (categories && categories.kept.length > 0) out.categories = categories.kept;

  const saved = each("saved", (page, where, notes) => savedFromPage(page, where, notes));
  if (saved && saved.kept.length > 0) out.saved = saved.kept;

  /* -- holdings: one book here, one copy of its fields per row there -- */
  const holdings = each("holdings", (page, where, notes) => holdingFromPage(page, where, notes));
  if (holdings && holdings.kept.length > 0) {
    const { kept, report } = holdings;
    const formats = [...new Set(kept.map((h) => h.format).filter(Boolean))];
    const names = [...new Set(kept.map((h) => h.fileName).filter(Boolean))];
    const stamps = [...new Set(kept.map((h) => h.importedAt).filter(Boolean))].sort();

    if (formats.length > 1) {
      report.notes.push(
        `The rows in ${SLOT_TITLE.holdings} do not agree on the source format (${formats.join(" / ")}); ` +
          `"${formats[0]}" was taken. The book is one import here, so one answer is all it can hold.`,
      );
    }
    if (names.length > 1) {
      report.notes.push(
        `The rows in ${SLOT_TITLE.holdings} name ${names.length} different files; "${names[0]}" was ` +
          "taken as the book's file name.",
      );
    }

    out.holdings = {
      holdings: kept.map((h) => h.holding),
      importedAt: stamps[0] ?? new Date().toISOString(),
      format: formats[0] === "yahoo" ? "yahoo" : "generic",
      fileName: names[0] ?? null,
    } satisfies StoredBook;
  }

  return out;
}

const emptyNote = (slot: SyncSlot) =>
  `${SLOT_TITLE[slot]} in Notion holds no rows this build could read, so whatever is in this browser ` +
  "was left alone. A pull cannot tell an empty database from one that has never been pushed — to " +
  "clear a slot, use Your data below.";

/** An error as a sentence. `NotionError` already carries Notion's own words;
 *  anything else is reduced to its message and never to an object, because an
 *  object stringified into a panel is how an unrelated field ends up on
 *  screen. */
function reason(error: unknown): string {
  if (error instanceof NotionError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something failed and gave no reason.";
}
