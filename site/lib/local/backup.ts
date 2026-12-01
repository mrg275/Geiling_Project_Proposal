/** One file in, one file out: everything this browser is keeping for you.
 *
 *  There is no database and no account by design, which is why the app can say
 *  honestly that the book never crosses the network. The cost of that promise
 *  is that clearing site data is permanent and a second machine starts empty.
 *  This module is the answer to both: a single JSON file that is the whole of
 *  your data, written and read in the browser, never uploaded.
 *
 *  Three rules shape everything below.
 *
 *  **Export copies verbatim.** Each key is read raw, parsed, checked at the top
 *  level only, and put into the envelope exactly as stored. A backup that
 *  quietly reshapes your data is not a backup, and a field added by a later
 *  version of the app has to survive a round trip through an older one.
 *
 *  **Import rebuilds.** A file off a disk or out of a mail attachment is
 *  untrusted input, so every value is reconstructed field by field against its
 *  own cap. Nothing is spread and no object from the file is ever stored as it
 *  arrived, which means a key this build does not know cannot ride along into
 *  storage. That asymmetry with export is deliberate and has a real cost worth
 *  stating plainly: a field a *future* version adds to a conviction survives
 *  being exported but is dropped by an import run on this build.
 *
 *  **Validate the whole file, then write.** Parsing never touches storage. A
 *  file that fails is rejected with the reason and leaves the browser exactly
 *  as it was, because a half-restored browser is worse than a failed restore.
 *
 *  One subtlety that runs through both ends. For seedlings and for categories,
 *  "no key at all" and "a key holding an empty list" mean different things: the
 *  first is a first visit, which shows the starters, and the second is "I
 *  removed them all", which shows nothing. Reading through loadSeeds() or
 *  loadCategories() would flatten the two and bake the starters into the file.
 *  So this module reads the raw strings and omits a slot that has never been
 *  set, rather than exporting a default as though you had chosen it.
 */

import {
  CONVICTIONS_EVENT,
  shortFrom,
  type Seed,
  type UserConviction,
} from "./convictions";
import { HOLDINGS_EVENT, TICKER, type Holding, type StoredBook } from "./holdings";
import {
  CATEGORIES_EVENT,
  MAX_CATEGORIES,
  MAX_FOCUS,
  MAX_LABEL,
  type Category,
} from "./categories";
import {
  MAX_SAVED,
  SAVED_EVENT,
  safeUrl,
  MAX_ID as SAVED_MAX_ID,
  MAX_SOURCE as SAVED_MAX_SOURCE,
  MAX_SUMMARY as SAVED_MAX_SUMMARY,
  MAX_TICKERS as SAVED_MAX_TICKERS,
  MAX_TITLE as SAVED_MAX_TITLE,
  type SavedArticle,
} from "./saved";

/** The marker that says this file is one of ours. Checked before anything else. */
export const FORMAT = "conviction-export";
/** Bumped only when a slot's meaning changes, so a reader can tell what it has. */
export const VERSION = 1;

/** The six things kept in this browser. The names are the file's field names,
 *  so renaming one is a format change. */
export type SlotName =
  | "convictions"
  | "seedlings"
  | "holdings"
  | "categories"
  | "saved"
  | "showSample";

interface SlotSpec {
  /** The localStorage key it lives under. */
  key: string;
  /** What it is called on screen. */
  label: string;
  /** The window event the owning module fires when it changes, so an import
   *  can make open components re-read instead of showing stale state. */
  event: string;
}

/** The one place the file's field names and the storage keys are tied together. */
const SLOTS: Record<SlotName, SlotSpec> = {
  convictions: {
    key: "conviction-user-convictions",
    label: "Convictions",
    event: CONVICTIONS_EVENT,
  },
  // Seedlings are written by the convictions module and share its event.
  seedlings: { key: "conviction-seedlings", label: "Seedlings", event: CONVICTIONS_EVENT },
  holdings: { key: "conviction-holdings", label: "Holdings", event: HOLDINGS_EVENT },
  categories: {
    key: "conviction-emerging-categories",
    label: "Emerging-tech categories",
    event: CATEGORIES_EVENT,
  },
  // Saved news stories. The feed moves on within days, so this is the one
  // slot whose contents cannot be re-fetched from anywhere: once a story has
  // left the wire, the copy in here is the only copy.
  saved: { key: "conviction-saved-news", label: "Saved stories", event: SAVED_EVENT },
  // Not JSON in the store: a "1"/"0" flag, so it needs its own conversion.
  showSample: {
    key: "conviction-portfolio-sample",
    label: "Sample-book switch",
    event: HOLDINGS_EVENT,
  },
};

/** Convictions first, because they are the only thing here that cannot be
 *  rebuilt from a broker export: if a write fails part way through a restore,
 *  the irreplaceable work is already in. */
const ORDER: SlotName[] = [
  "convictions",
  "seedlings",
  "categories",
  "saved",
  "holdings",
  "showSample",
];

export const SLOT_ORDER = ORDER;
export const slotLabel = (slot: SlotName) => SLOTS[slot].label;
export const slotKey = (slot: SlotName) => SLOTS[slot].key;

/** The shape of the file. Written by gather(), read by parseExport(). */
export interface ExportFile {
  format: typeof FORMAT;
  version: number;
  /** ISO instant. For the reader's benefit only; nothing branches on it. */
  exportedAt: string;
  /** A line for whoever opens the file in a text editor. */
  note: string;
  /** Slots that have never been set are absent, not null. */
  data: Partial<Record<SlotName, unknown>>;
}

/* ----------------------------------------------------------------- caps ----
 *
 * An imported file is untrusted, so every list and every string has a ceiling.
 * The category caps come from the module that owns them rather than being
 * restated here, so a change there cannot be bypassed by importing a file.
 */
const MAX_FILE_CHARS = 4_000_000;
const MAX_CONVICTIONS = 200;
const MAX_SEEDS = 200;
const MAX_HOLDINGS = 500;
const MAX_ID = 64;
const MAX_TITLE = 400;
const MAX_SHORT = 120;
const MAX_ANSWERS = 12;
const MAX_ANSWER = 4_000;
const MAX_PROBE_LABEL = 60;
const MAX_QUESTION = 600;
const MAX_CHALLENGE = 8_000;
const MAX_TICKERS = 25;
const MAX_IDEA = 400;
const MAX_FIRM = 2_000;
const MAX_FILENAME = 200;

/* ------------------------------------------------------------- reading ---- */

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Text from an untrusted value: capped, never coerced from a non-string.
 *  Prose keeps its newlines, so this slices rather than trims. */
const text = (v: unknown, cap: number): string => (typeof v === "string" ? v.slice(0, cap) : "");

/** What a value is, in words, for an error message. */
function describe(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "a list";
  switch (typeof v) {
    case "string":
      return "text";
    case "number":
      return "a number";
    case "boolean":
      return "true/false";
    case "object":
      return "an object";
    default:
      return "nothing";
  }
}

/** A foreign value quoted back into a message, short enough not to be a
 *  payload of its own. */
function quoted(v: unknown): string {
  if (typeof v === "string") {
    const s = v.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 40);
    return `"${s}"${v.length > 40 ? "…" : ""}`;
  }
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return describe(v);
}

/** One slot's raw stored string, or null when the key has never been set.
 *  Throws only when the browser refuses storage outright. */
function stored(slot: SlotName): string | null {
  return localStorage.getItem(SLOTS[slot].key);
}

/* ------------------------------------------------------------- export ----- */

export interface SlotLine {
  slot: SlotName;
  label: string;
  /** What is in it, in words: "4 saved", "11 positions". */
  detail: string;
}

export interface GatherResult {
  file: ExportFile;
  /** Slots the file carries. */
  present: SlotLine[];
  /** Keys that exist but hold something this build cannot read, so the file
   *  leaves them out. Named rather than dropped quietly. */
  unreadable: SlotLine[];
}

/** Everything in this browser, as a file. Does not write anything. */
export function gather(): GatherResult {
  const data: Partial<Record<SlotName, unknown>> = {};
  const present: SlotLine[] = [];
  const unreadable: SlotLine[] = [];

  for (const slot of ORDER) {
    const label = SLOTS[slot].label;
    let raw: string | null;
    try {
      raw = stored(slot);
    } catch {
      throw new Error("This browser blocked local storage, so there is nothing here to read.");
    }
    if (raw === null) continue;

    if (slot === "showSample") {
      // A flag, not JSON.
      if (raw !== "0" && raw !== "1") {
        unreadable.push({ slot, label, detail: `holds ${quoted(raw)}, not 0 or 1` });
        continue;
      }
      data.showSample = raw === "1";
      present.push({ slot, label, detail: raw === "1" ? "sample book on" : "sample book off" });
      continue;
    }

    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      unreadable.push({ slot, label, detail: "holds text that is not JSON" });
      continue;
    }

    if (slot === "holdings") {
      const book = isRecord(value) && Array.isArray(value.holdings) ? value : null;
      if (!book) {
        unreadable.push({ slot, label, detail: "holds no list of positions" });
        continue;
      }
      data.holdings = book;
      const n = (book.holdings as unknown[]).length;
      present.push({ slot, label, detail: `${n} position${n === 1 ? "" : "s"}` });
      continue;
    }

    if (!Array.isArray(value)) {
      unreadable.push({ slot, label, detail: `holds ${describe(value)}, not a list` });
      continue;
    }
    data[slot] = value;
    present.push({ slot, label, detail: count(slot, value.length) });
  }

  const file: ExportFile = {
    format: FORMAT,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    note: "Conviction keeps your data in one browser. This file is all of it. Restore it under Your data on the Portfolio page.",
    data,
  };

  return { file, present, unreadable };
}

function count(slot: SlotName, n: number): string {
  switch (slot) {
    case "convictions":
      return `${n} saved`;
    case "seedlings":
      return `${n} saved`;
    case "categories":
      return `${n} watched`;
    case "saved":
      return `${n} kept`;
    default:
      return String(n);
  }
}

/** conviction-backup-2026-12-01.json — the local date, because the file lands
 *  in a folder next to other files dated the day you made them, not the day
 *  it was in UTC. */
export function backupName(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `conviction-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

/** Hand the file to the browser's download machinery. A Blob and an object URL:
 *  no request, no origin but this one, nothing to intercept. */
export function download(file: ExportFile, name: string) {
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Revoking immediately can beat the download in Safari; a timeout is the
  // documented way round it and the URL dies with the page anyway.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/* ------------------------------------------------------------- import ----- */

/** The validated contents of a file, ready to write. Typed per slot so the
 *  merge below can reason about it without casting. */
export interface PlanValues {
  convictions?: UserConviction[];
  seedlings?: Seed[];
  holdings?: StoredBook;
  categories?: Category[];
  saved?: SavedArticle[];
  showSample?: boolean;
}

export interface ImportPlan {
  version: number;
  exportedAt: string | null;
  /** One line per slot the file carries, with what is here now beside it. */
  slots: { slot: SlotName; label: string; incoming: string; here: string }[];
  /** Field names under `data` this build does not know. Ignored, not fatal. */
  ignored: string[];
  /** Everything the file needed repairing or dropping, in full. */
  notes: string[];
  values: PlanValues;
}

/** Read a file into a plan. Touches nothing in storage.
 *
 *  Throws when the file is not a Conviction backup or when a slot it does carry
 *  is the wrong shape at the top level — a file whose "convictions" is a string
 *  is corrupt, and guessing at it is how half a book goes missing. Damage
 *  *inside* a well-shaped slot is handled the other way: the bad entry is
 *  dropped and said so in `notes`, which the page prints before you commit, so
 *  one mangled conviction does not cost you the other forty. */
export function parseExport(source: string, fileName: string | null): ImportPlan {
  const named = fileName ? `"${fileName.slice(0, 80)}"` : "That file";

  if (source.trim().length === 0) throw new Error(`${named} is empty.`);
  if (source.length > MAX_FILE_CHARS) {
    throw new Error(
      `${named} is ${(source.length / 1_000_000).toFixed(1)} MB. A backup of this app is a few hundred kilobytes at most, so this is not one.`,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    throw new Error(`${named} is not valid JSON, so nothing in it could be read. Nothing was changed.`);
  }

  if (!isRecord(parsed)) {
    throw new Error(`${named} holds ${describe(parsed)} at the top level, and a backup is a JSON object.`);
  }
  if (parsed.format !== FORMAT) {
    throw new Error(
      `${named} is JSON, but not a Conviction backup: a backup opens with "format": "${FORMAT}", and this one says ${quoted(parsed.format)}.`,
    );
  }
  const version = typeof parsed.version === "number" && Number.isFinite(parsed.version) ? parsed.version : 0;
  if (version < 1) {
    throw new Error(`${named} says it is format version ${quoted(parsed.version)}, which is not a version this can read.`);
  }
  if (version > VERSION) {
    throw new Error(
      `${named} was written by a newer build of Conviction (format version ${version}); this one reads version ${VERSION}. Export again from this build, or update it.`,
    );
  }
  if (!isRecord(parsed.data)) {
    throw new Error(`${named} has no "data" object, so there is nothing in it to restore.`);
  }

  const data = parsed.data;
  const notes: string[] = [];
  const values: PlanValues = {};

  for (const slot of ORDER) {
    // A hand-edited file may write null for "nothing here"; treat that as the
    // slot being absent rather than as a corrupt slot.
    const raw = data[slot];
    if (raw === undefined || raw === null) continue;

    switch (slot) {
      case "convictions": {
        values.convictions = readConvictions(raw, notes);
        break;
      }
      case "seedlings": {
        values.seedlings = readSeeds(raw, notes);
        break;
      }
      case "categories": {
        values.categories = readCategories(raw, notes);
        break;
      }
      case "saved": {
        values.saved = readSaved(raw, notes);
        break;
      }
      case "holdings": {
        const book = readBook(raw, notes);
        if (book) values.holdings = book;
        break;
      }
      case "showSample": {
        if (typeof raw === "boolean") values.showSample = raw;
        else if (raw === "1" || raw === "0") values.showSample = raw === "1";
        else {
          notes.push(
            `The sample-book switch in the file is ${describe(raw)}, not true/false, so the switch in this browser is left alone.`,
          );
        }
        break;
      }
    }
  }

  const known = new Set<string>(ORDER);
  const ignored = Object.keys(data)
    .filter((k) => !known.has(k))
    .slice(0, 20)
    .map((k) => k.replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, 40));

  const slots = ORDER.filter((s) => values[s] !== undefined).map((slot) => ({
    slot,
    label: SLOTS[slot].label,
    incoming: incomingDetail(slot, values),
    here: hereDetail(slot),
  }));

  return {
    version,
    exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt.slice(0, 40) : null,
    slots,
    ignored,
    notes,
    values,
  };
}

function incomingDetail(slot: SlotName, v: PlanValues): string {
  switch (slot) {
    case "convictions":
      return count(slot, v.convictions?.length ?? 0);
    case "seedlings":
      return count(slot, v.seedlings?.length ?? 0);
    case "categories":
      return count(slot, v.categories?.length ?? 0);
    case "saved":
      return count(slot, v.saved?.length ?? 0);
    case "holdings": {
      const n = v.holdings?.holdings.length ?? 0;
      return `${n} position${n === 1 ? "" : "s"}`;
    }
    case "showSample":
      return v.showSample ? "sample book on" : "sample book off";
  }
}

/** What the slot holds in this browser right now, in the same words, so the
 *  two columns of the preview can be read against each other. */
function hereDetail(slot: SlotName): string {
  let raw: string | null;
  try {
    raw = stored(slot);
  } catch {
    return "unreadable";
  }
  if (raw === null) return "nothing saved";
  if (slot === "showSample") return raw === "1" ? "sample book on" : "sample book off";
  try {
    const value = JSON.parse(raw);
    if (slot === "holdings") {
      const n = isRecord(value) && Array.isArray(value.holdings) ? value.holdings.length : 0;
      return `${n} position${n === 1 ? "" : "s"}`;
    }
    return Array.isArray(value) ? count(slot, value.length) : "unreadable";
  } catch {
    return "unreadable";
  }
}

/* ------------------------------------------------- per-slot validators ---- */

/** A list from an untrusted value, or a thrown error naming the slot. */
function list(value: unknown, slot: string, cap: number, notes: string[]): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(
      `The "${slot}" section of that file is ${describe(value)}, not a list, so the file was not imported and nothing was changed.`,
    );
  }
  if (value.length > cap) {
    notes.push(`"${slot}" held ${value.length} entries, more than the ${cap} this keeps; the first ${cap} were read.`);
    return value.slice(0, cap);
  }
  return value;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function readDay(v: unknown, at: string, notes: string[]): string {
  // Accepts a plain 2026-11-30 and the first ten characters of a full instant.
  const s = text(v, 40).trim().slice(0, 10);
  if (DAY.test(s)) return s;
  const today = new Date().toISOString().slice(0, 10);
  notes.push(`${at} has no added date; read as today, ${today}.`);
  return today;
}

function readScore(v: unknown, at: string, notes: string[]): number {
  if (typeof v === "number" && Number.isFinite(v)) {
    const clamped = Math.min(10, Math.max(0, v));
    if (clamped !== v) notes.push(`${at} is scored ${v}, outside 0–10; read as ${clamped}.`);
    return clamped;
  }
  notes.push(`${at} has no numeric score; read as 5 of 10.`);
  return 5;
}

/** The pressure-test answers.
 *
 *  Position matters here: answers[i] is the answer to asked[i], so an entry
 *  that is not text becomes a blank rather than being filtered out. Dropping it
 *  would slide every later answer up under the wrong question. */
function readAnswers(v: unknown, at: string, notes: string[]): string[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) {
    notes.push(`${at}.answers is ${describe(v)}, not a list; read as no answers.`);
    return [];
  }
  const head = v.slice(0, MAX_ANSWERS);
  if (v.length > MAX_ANSWERS) {
    notes.push(`${at}.answers held ${v.length} entries; the first ${MAX_ANSWERS} were read.`);
  }
  if (head.some((x) => typeof x !== "string")) {
    notes.push(`${at}.answers held an entry that is not text; read as blank to keep the rest under the right questions.`);
  }
  return head.map((x) => text(x, MAX_ANSWER));
}

/** The questions those answers were written against.
 *
 *  All or nothing: a conviction with questions missing their labels falls back
 *  to the standard five, which is exactly what the page does for convictions
 *  saved before the questions were generated. A half-labelled list would print
 *  blank headings over real answers. */
function readAsked(
  v: unknown,
  at: string,
  notes: string[],
): { label: string; question: string }[] | undefined {
  if (v === undefined || v === null) return undefined;
  if (!Array.isArray(v)) {
    notes.push(`${at}.asked is ${describe(v)}, not a list; the standard five labels are used instead.`);
    return undefined;
  }
  const head = v.slice(0, MAX_ANSWERS);
  const out = head.map((p) =>
    isRecord(p)
      ? {
          label: text(p.label, MAX_PROBE_LABEL).trim(),
          question: text(p.question, MAX_QUESTION).trim(),
        }
      : { label: "", question: "" },
  );
  if (out.some((p) => !p.label)) {
    notes.push(`${at}.asked has an entry with no label; the standard five labels are used for it instead.`);
    return undefined;
  }
  return out;
}

function readTickers(v: unknown, at: string, notes: string[]): string[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) {
    notes.push(`${at}.tickers is ${describe(v)}, not a list; read as none.`);
    return [];
  }
  const out: string[] = [];
  let rejected = 0;
  for (const t of v.slice(0, MAX_TICKERS)) {
    const s = typeof t === "string" ? t.trim().toUpperCase() : "";
    if (TICKER.test(s)) {
      if (!out.includes(s)) out.push(s);
    } else rejected++;
  }
  if (rejected > 0) {
    notes.push(`${at}.tickers held ${rejected} entr${rejected === 1 ? "y" : "ies"} that is not a ticker; left out.`);
  }
  return out;
}

function readConvictions(value: unknown, notes: string[]): UserConviction[] {
  const rows = list(value, "convictions", MAX_CONVICTIONS, notes);
  const out: UserConviction[] = [];
  const seen = new Set<string>();

  rows.forEach((row, i) => {
    const at = `convictions[${i}]`;
    if (!isRecord(row)) {
      notes.push(`${at} is ${describe(row)}, not a conviction; dropped.`);
      return;
    }
    const id = text(row.id, MAX_ID).trim();
    const title = text(row.title, MAX_TITLE).trim();
    if (!id) {
      notes.push(`${at} has no id; dropped.`);
      return;
    }
    if (!title) {
      notes.push(`${at} has no sentence; dropped.`);
      return;
    }
    if (seen.has(id)) {
      notes.push(`${at} repeats the id "${id}"; the first one was kept.`);
      return;
    }
    seen.add(id);

    const challenge = text(row.challenge, MAX_CHALLENGE).trim();
    const from = text(row.fromSeedling, MAX_ID).trim();

    out.push({
      id,
      title,
      short: text(row.short, MAX_SHORT).trim() || shortFrom(title),
      score: readScore(row.score, at, notes),
      added: readDay(row.added, at, notes),
      answers: readAnswers(row.answers, at, notes),
      asked: readAsked(row.asked, at, notes),
      challenge: challenge || undefined,
      tickers: readTickers(row.tickers, at, notes),
      fromSeedling: from || null,
    });
  });

  return out;
}

function readSeeds(value: unknown, notes: string[]): Seed[] {
  const rows = list(value, "seedlings", MAX_SEEDS, notes);
  const out: Seed[] = [];
  const seen = new Set<string>();

  rows.forEach((row, i) => {
    const at = `seedlings[${i}]`;
    if (!isRecord(row)) {
      notes.push(`${at} is ${describe(row)}, not a seedling; dropped.`);
      return;
    }
    const id = text(row.id, MAX_ID).trim();
    const idea = text(row.idea, MAX_IDEA).trim();
    if (!id) {
      notes.push(`${at} has no id; dropped.`);
      return;
    }
    if (!idea) {
      notes.push(`${at} has no idea written in it; dropped.`);
      return;
    }
    if (seen.has(id)) {
      notes.push(`${at} repeats the id "${id}"; the first one was kept.`);
      return;
    }
    seen.add(id);

    const promotedTo = text(row.promotedTo, MAX_ID).trim();
    const seed: Seed = {
      id,
      idea,
      firmWhen: text(row.firmWhen, MAX_FIRM).trim(),
      promotedTo: promotedTo || null,
    };
    // The older flag, kept only when it is actually set, so this does not add a
    // field to seedlings that never had one.
    if (row.promoted === true) seed.promoted = true;
    out.push(seed);
  });

  return out;
}

function readCategories(value: unknown, notes: string[]): Category[] {
  // An empty list is a real answer — "I removed them all" — so it is kept as
  // one rather than being treated as missing.
  const rows = list(value, "categories", MAX_CATEGORIES, notes);
  const out: Category[] = [];
  const ids = new Set<string>();

  rows.forEach((row, i) => {
    const at = `categories[${i}]`;
    if (!isRecord(row)) {
      notes.push(`${at} is ${describe(row)}, not a category; dropped.`);
      return;
    }
    const id = text(row.id, 40).trim();
    const label = text(row.label, MAX_LABEL).trim();
    if (!id || !label) {
      notes.push(`${at} has no ${id ? "name" : "id"}; dropped.`);
      return;
    }
    if (ids.has(id)) {
      notes.push(`${at} repeats the id "${id}"; the first one was kept.`);
      return;
    }
    ids.add(id);
    out.push({ id, label, focus: text(row.focus, MAX_FOCUS).trim() });
  });

  return out;
}

/** Tickers on a saved story. Capped harder than a conviction's, because this
 *  list came off a news wire rather than out of the person's own typing. */
const savedTickers = (v: unknown): string[] =>
  (Array.isArray(v) ? v : [])
    .map((t) => (typeof t === "string" ? t.trim().toUpperCase() : ""))
    .filter((t) => TICKER.test(t))
    .slice(0, SAVED_MAX_TICKERS);

/** Saved stories from an untrusted file.
 *
 *  These get the strictest read in this module, because a saved story is the
 *  only thing in a backup that somebody else wrote: a headline and a link off
 *  a news wire, round-tripped through a file on a disk. The link goes through
 *  the same `safeUrl` the feed itself uses, which admits http(s) and nothing
 *  else — so a `javascript:` url cannot reach storage by way of an import, and
 *  a story whose link does not survive that check is dropped rather than kept
 *  without one. A saved story you cannot open is not worth restoring.
 */
function readSaved(value: unknown, notes: string[]): SavedArticle[] {
  const rows = list(value, "saved", MAX_SAVED, notes);
  const out: SavedArticle[] = [];
  const ids = new Set<string>();

  rows.forEach((row, i) => {
    const at = `saved[${i}]`;
    if (!isRecord(row)) {
      notes.push(`${at} is ${describe(row)}, not a saved story; dropped.`);
      return;
    }
    const id = text(row.id, SAVED_MAX_ID).trim();
    const title = text(row.title, SAVED_MAX_TITLE).trim();
    if (!id || !title) {
      notes.push(`${at} has no ${id ? "headline" : "id"}; dropped.`);
      return;
    }
    const url = safeUrl(row.url);
    if (!url) {
      notes.push(`${at} (${quoted(title.slice(0, 60))}) carries no usable http link; dropped.`);
      return;
    }
    if (ids.has(id)) {
      notes.push(`${at} repeats the id ${quoted(id)}; the first one was kept.`);
      return;
    }
    ids.add(id);
    out.push({
      id,
      title,
      url,
      source: text(row.source, SAVED_MAX_SOURCE).trim(),
      kind: row.kind === "filing" ? "filing" : "article",
      at: text(row.at, 40).trim(),
      summary: typeof row.summary === "string" ? text(row.summary, SAVED_MAX_SUMMARY) : null,
      tickers: savedTickers(row.tickers),
      // A file hand-edited to drop this would otherwise sort to the bottom
      // for ever; treating it as "just saved" is the harmless reading.
      savedAt: text(row.savedAt, 40).trim() || new Date().toISOString(),
    });
  });

  return out;
}

/** The imported book. Returns null when nothing in it is usable, which is not
 *  fatal for the file as a whole: the rest still restores and the note says the
 *  holdings here were left alone. */
function readBook(value: unknown, notes: string[]): StoredBook | null {
  if (!isRecord(value)) {
    throw new Error(
      `The "holdings" section of that file is ${describe(value)}, not an object, so the file was not imported and nothing was changed.`,
    );
  }
  const rows = list(value.holdings, "holdings.holdings", MAX_HOLDINGS, notes);
  const out: Holding[] = [];
  const seen = new Set<string>();

  rows.forEach((row, i) => {
    const at = `holdings[${i}]`;
    if (!isRecord(row)) {
      notes.push(`${at} is ${describe(row)}, not a position; dropped.`);
      return;
    }
    const ticker = text(row.ticker, 12).trim().toUpperCase();
    if (!TICKER.test(ticker)) {
      notes.push(`${at} has ${ticker ? `"${ticker}", which is not a ticker` : "no ticker"}; dropped.`);
      return;
    }
    const shares = typeof row.shares === "number" && Number.isFinite(row.shares) ? row.shares : 0;
    if (shares <= 0) {
      notes.push(`${at} (${ticker}) has no share count; dropped.`);
      return;
    }
    if (seen.has(ticker)) {
      notes.push(`${at} repeats ${ticker}; the first one was kept.`);
      return;
    }
    seen.add(ticker);
    out.push({
      ticker,
      shares,
      cost: money(row.cost),
      filePrice: money(row.filePrice),
      filePriceAt: text(row.filePriceAt, 40).trim() || null,
    });
  });

  if (out.length === 0) {
    notes.push(
      "The holdings in that file held no readable position, so the holdings in this browser were left as they are.",
    );
    return null;
  }

  const format = value.format === "yahoo" ? "yahoo" : "generic";
  if (value.format !== "yahoo" && value.format !== "generic") {
    notes.push(`The holdings in that file name the format as ${quoted(value.format)}; read as a plain ticker file.`);
  }
  const importedAt = text(value.importedAt, 40).trim();

  return {
    holdings: out,
    importedAt: importedAt || new Date().toISOString(),
    format,
    fileName: text(value.fileName, MAX_FILENAME).trim() || null,
  };
}

/** A dollar figure that is allowed to be unknown. Nothing here is coerced from
 *  a string: a cost that arrives as "1,200" is an unknown cost, not 1. */
function money(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

/* -------------------------------------------------------------- writing --- */

export type Mode = "replace" | "merge";

export interface ApplyResult {
  /** What happened, slot by slot, in the words the page prints — including the
   *  slots a merge deliberately left alone. */
  lines: string[];
  /** What did not go in, and why. A storage quota can stop a write half way
   *  through a restore, and the page has to be able to say which half. */
  failed: string[];
}

/** What the confirm has to say out loud before a replace: the slots that get
 *  overwritten, and the ones this file has nothing to say about. */
export function replaceWarning(plan: ImportPlan): { overwritten: string[]; untouched: string[] } {
  const overwritten: string[] = [];
  const untouched: string[] = [];
  for (const slot of ORDER) {
    const label = SLOTS[slot].label;
    if (plan.values[slot] === undefined) {
      if (stored(slot) !== null) untouched.push(label);
    } else {
      overwritten.push(`${label} (${hereDetail(slot)} → ${incomingDetail(slot, plan.values)})`);
    }
  }
  return { overwritten, untouched };
}

/** Write the plan.
 *
 *  Replace overwrites every slot the file carries and leaves alone every slot
 *  it does not: a file exported before you imported a book should not be able
 *  to delete that book, so "replace" means "replace what this file has an
 *  opinion about", and the confirm says which that is.
 *
 *  Merge adds what is missing and keeps what is here: lists are unioned on id,
 *  and the holdings are a single book rather than a list, so an existing book
 *  wins and the result says so. Where a slot has never been set in this
 *  browser, there is nothing to merge with and the file's copy is taken whole.
 */
export function apply(plan: ImportPlan, mode: Mode): ApplyResult {
  const lines: string[] = [];
  const failed: string[] = [];
  const fire = new Set<string>();

  for (const slot of ORDER) {
    if (plan.values[slot] === undefined) continue;
    const label = SLOTS[slot].label;
    const resolved = mode === "replace" ? forReplace(slot, plan.values) : forMerge(slot, plan.values);

    // A merge can decide, legitimately, that a slot keeps what it has. That is
    // still worth printing: the one thing a restore must never do is leave you
    // guessing which parts of it took.
    if (resolved.payload === null) {
      lines.push(resolved.line);
      continue;
    }

    try {
      localStorage.setItem(SLOTS[slot].key, resolved.payload);
      lines.push(resolved.line);
      fire.add(SLOTS[slot].event);
    } catch {
      failed.push(
        `${label} was not written: this browser refused the write, most likely because its storage is full. Anything listed above as written did go in.`,
      );
    }
  }

  // Only now, and only for what actually changed, so every open island on the
  // page re-reads instead of showing what was there before the import.
  for (const event of fire) window.dispatchEvent(new Event(event));

  return { lines, failed };
}

interface Resolved {
  /** null means nothing was written; the line is printed either way. */
  payload: string | null;
  line: string;
}

function forReplace(slot: SlotName, v: PlanValues): Resolved {
  const label = SLOTS[slot].label;
  const had = hereDetail(slot);

  if (slot === "showSample") {
    return {
      payload: v.showSample ? "1" : "0",
      line: `${label} — set to ${v.showSample ? "on" : "off"}, was ${had}.`,
    };
  }
  return {
    payload: JSON.stringify(v[slot]),
    line: `${label} — ${incomingDetail(slot, v)} written, replacing ${had}.`,
  };
}

/** The raw stored value for a slot, parsed but not validated.
 *
 *  A merge writes back what is already here untouched, so it is read raw: an
 *  entry of your own with a field this build does not know keeps it. Only the
 *  ids are read, and only to decide what is missing. */
function mine(slot: SlotName): unknown[] | null {
  const raw = stored(slot);
  if (raw === null) return null;
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

const idOf = (row: unknown): string => (isRecord(row) && typeof row.id === "string" ? row.id : "");

function forMerge(slot: SlotName, v: PlanValues): Resolved {
  const label = SLOTS[slot].label;

  if (slot === "showSample") {
    // A view switch, not data. A merge never changes what you are looking at.
    if (stored(slot) !== null) {
      return { payload: null, line: `${label} — left as it is, ${hereDetail(slot)}.` };
    }
    return { payload: v.showSample ? "1" : "0", line: `${label} — set to ${v.showSample ? "on" : "off"}.` };
  }

  // The book is one object, not a list of entries to union, so a merge cannot
  // combine two of them. The one already here wins; a replace is how you
  // overwrite it, and this says so rather than quietly doing nothing.
  if (slot === "holdings") {
    if (stored(slot) !== null) {
      return {
        payload: null,
        line: `${label} — the ${hereDetail(slot)} already in this browser were kept; the file's ${incomingDetail(slot, v)} were not merged in. Use Replace to take the file's book instead.`,
      };
    }
    return {
      payload: JSON.stringify(v.holdings),
      line: `${label} — ${incomingDetail(slot, v)} taken from the file; there were none here.`,
    };
  }

  const incoming = (v[slot] ?? []) as unknown[];
  const here = mine(slot);
  if (here === null) {
    return {
      payload: JSON.stringify(incoming),
      line: `${label} — ${incomingDetail(slot, v)} taken from the file; nothing was saved here.`,
    };
  }

  const ids = new Set(here.map(idOf));
  let add = incoming.filter((row) => !ids.has(idOf(row)));

  if (slot === "saved") {
    // Held newest-first, so a merge has to re-sort rather than append: stories
    // saved on the other machine last month would otherwise land on top of
    // one saved here this morning. Over the cap the oldest go, which is the
    // one case in this module where something is dropped silently enough to
    // need saying out loud in the line below.
    const savedAtOf = (row: unknown) =>
      isRecord(row) && typeof row.savedAt === "string" ? row.savedAt : "";
    const merged = [...here, ...add].sort((a, b) => savedAtOf(b).localeCompare(savedAtOf(a)));
    const dropped = Math.max(0, merged.length - MAX_SAVED);
    const parts = [`${add.length} added`, `${here.length} already here and kept`];
    if (dropped > 0) {
      parts.push(`the ${dropped} oldest dropped — ${MAX_SAVED} is as many as this keeps`);
    }
    return {
      payload: JSON.stringify(merged.slice(0, MAX_SAVED)),
      line: `${label} — ${parts.join(", ")}.`,
    };
  }

  if (slot === "categories") {
    // Two lists of categories typed on two machines will share labels without
    // sharing ids, and a page of near-duplicate chips is not a merge.
    const labels = new Set(
      here.map((row) => (isRecord(row) && typeof row.label === "string" ? row.label.toLowerCase() : "")),
    );
    const before = add.length;
    add = add.filter((row) => !labels.has(isRecord(row) ? String(row.label ?? "").toLowerCase() : ""));
    const byLabel = before - add.length;
    const room = Math.max(0, MAX_CATEGORIES - here.length);
    const capped = add.length - Math.min(add.length, room);
    add = add.slice(0, room);
    const parts = [`${add.length} added`, `${here.length} already here and kept`];
    if (byLabel > 0) parts.push(`${byLabel} skipped as the same name`);
    if (capped > 0) parts.push(`${capped} left out — ${MAX_CATEGORIES} categories is as many as this keeps`);
    return { payload: JSON.stringify([...here, ...add]), line: `${label} — ${parts.join(", ")}.` };
  }

  return {
    payload: JSON.stringify([...here, ...add]),
    line: `${label} — ${add.length} added, ${here.length} already here and kept.`,
  };
}
