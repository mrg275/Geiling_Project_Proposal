/** Records to Notion properties and back, in the browser.
 *
 *  This file is the reason the server can be a dumb proxy: the mapping happens
 *  here, so what crosses the hop is Notion's own property shape and nothing
 *  that says "conviction" anywhere in it.
 *
 *  **Both directions, and the reverse has to be exact.** A backup you cannot
 *  read back is not a backup, so every function below has a partner and the
 *  pair is round-tripped in anger before it is trusted. Three places where
 *  exactness needed a decision:
 *
 *  **Lists in a text column.** A conviction's `answers` is an array, and so is
 *  the `asked` it answers. Notion has no list-of-strings property, and the
 *  obvious join on a separator is not reversible: any separator rare enough to
 *  look safe is one an answer is eventually going to contain. So each entry is
 *  written as its own JSON literal on its own line — `JSON.stringify` escapes
 *  newlines, so one entry is always exactly one line, and `JSON.parse` of a
 *  line gives the entry back character for character. The cost is that those
 *  two columns read as code in Notion and are not meant to be edited there; a
 *  line that is not in that form is read as plain text and said so, rather
 *  than dropped.
 *
 *  **Position matters in `answers`.** `answers[i]` is the answer to `asked[i]`,
 *  so a bad entry becomes a blank rather than being filtered out. Dropping it
 *  would slide every later answer up under the wrong question — the same
 *  reasoning, and the same decision, as `readAnswers` in lib/local/backup.ts.
 *
 *  **Cutting, and saying so.** Notion refuses a rich-text value over 2,000
 *  characters. A conviction's challenge runs to 8,000 and its twelve answers to
 *  4,000 each, so the long ones are cut to fit and every cut is returned as a
 *  note the panel prints. Nothing here cuts quietly.
 *
 *  That ceiling is on the *column*, not on the entry, and it is worth being
 *  blunt about what that costs: five answers share one 2,000-character budget,
 *  so five answers of any length get about 390 characters each. Short answers
 *  survive untouched; a long one is cut to its share and reported. Which means
 *  Notion is a faithful copy of the record but not always of the prose, and the
 *  panel has to say so — the file from "Download a backup" is still the only
 *  complete copy.
 *
 *  Two losses worth naming, because neither can be fixed from this side:
 *
 *    - **Instants come back as Notion stores them.** A date-only value
 *      (`2026-11-30`) round-trips exactly. A full instant handed to a Notion
 *      date property is re-expressed in Notion's own offset form, so a
 *      `savedAt` of `2026-11-30T14:02:11.001Z` can return as
 *      `2026-11-30T14:02:11.000+00:00`. It sorts and reads the same; it is not
 *      the same string.
 *    - **A seedling's old `promoted` flag has nowhere to go.** The Seedlings
 *      database carries a `Became` relation, which is a link to a conviction.
 *      A seedling marked promoted with no conviction named cannot be expressed
 *      as a link, and the note says so.
 */

import type { Category } from "@/lib/local/categories";
import type { Seed, UserConviction } from "@/lib/local/convictions";
import type { Holding, StoredBook } from "@/lib/local/holdings";
import type { SavedArticle } from "@/lib/local/saved";
import { NOTION_TEXT_MAX, type SyncSlot } from "./contract";

/* ------------------------------------------------------------ the page ---- */

/** A row as Notion returns it. Only the three fields this file reads are
 *  named; the rest of the object is Notion's business. */
export interface NotionPage {
  id: string;
  properties?: Record<string, unknown>;
  archived?: boolean;
}

/** The property names, written once. A typo here is a 400 from Notion naming a
 *  property that does not exist, which is survivable but wastes a sync. */
export const PROP = {
  convictions: {
    title: "Conviction",
    short: "Short",
    score: "Score",
    added: "Added",
    tickers: "Tickers",
    challenge: "Challenge",
    asked: "Questions asked",
    answers: "Answers",
    id: "Local ID",
  },
  seedlings: {
    idea: "Idea",
    firmWhen: "What would make this firm",
    became: "Became",
    id: "Local ID",
  },
  holdings: {
    ticker: "Ticker",
    shares: "Shares",
    cost: "Cost",
    filePrice: "File price",
    filePriceAt: "File price taken",
    importedAt: "Imported",
    format: "Source format",
    fileName: "File name",
  },
  saved: {
    title: "Headline",
    url: "Link",
    source: "Source",
    kind: "Kind",
    at: "Published",
    summary: "Summary",
    tickers: "Tickers",
    savedAt: "Saved",
    id: "Feed ID",
  },
  categories: {
    label: "Label",
    focus: "What counts here",
    id: "Local ID",
  },
} as const;

/* ------------------------------------------------------- writing values --- */

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Text cut to Notion's ceiling, with whether it had to be. */
function fit(value: string): { text: string; cut: boolean } {
  return value.length > NOTION_TEXT_MAX
    ? { text: value.slice(0, NOTION_TEXT_MAX), cut: true }
    : { text: value, cut: false };
}

const title = (value: string) => ({ title: [{ text: { content: value } }] });

/** Notion wants an empty array, not an array holding an empty string, for a
 *  text property with nothing in it. */
const richText = (value: string) =>
  value.length === 0 ? { rich_text: [] } : { rich_text: [{ text: { content: value } }] };

const number = (value: number | null) => ({ number: value });

const select = (value: string) => ({ select: value ? { name: value } : null });

const relation = (ids: string[]) => ({ relation: ids.map((id) => ({ id })) });

/** A URL property. Notion refuses a url property that is not one, so anything
 *  that does not parse goes in as null and the caller notes it. */
const link = (value: string) => ({ url: value.length > 0 ? value : null });

/** A date property Notion will accept, or null.
 *
 *  Notion wants ISO 8601 and refuses the whole page over a date it cannot
 *  read — so a `File price taken` copied verbatim out of somebody's CSV is
 *  checked here rather than discovered as a 400 half way through a push.
 */
export function notionDate(raw: string): { date: { start: string } | null; bad: boolean } {
  const value = raw.trim();
  if (value.length === 0) return { date: null, bad: false };
  if (!/^\d{4}-\d{2}-\d{2}([T ].*)?$/.test(value) || Number.isNaN(Date.parse(value))) {
    return { date: null, bad: true };
  }
  return { date: { start: value.replace(" ", "T") }, bad: false };
}

const date = (raw: string) => {
  const { date: value, bad } = notionDate(raw);
  return { prop: { date: value }, bad };
};

/** One entry per line, each its own JSON literal.
 *
 *  Reversible by construction: `JSON.stringify` of a string never contains a
 *  raw newline, so splitting the column on newlines gives the entries back.
 *  When the whole thing is over Notion's ceiling the per-entry budget is
 *  tightened and the loop runs again, because escaping expands — a string of
 *  quotation marks doubles in length — so the encoded size cannot be worked out
 *  from the raw size in advance.
 *
 *  `shrink` rather than a slice, so each kind of entry decides what it can
 *  afford to lose: a question pair gives up the question text and keeps its
 *  label whole, because a blank label prints an empty heading over a real
 *  answer.
 *
 *  Returns the indices that had to be cut, never a quiet truncation.
 */
function packLines<T>(
  entries: T[],
  encode: (entry: T) => string,
  shrink: (entry: T, cap: number) => T,
): { text: string; cutAt: number[] } {
  let cap = Number.POSITIVE_INFINITY;

  for (let guard = 0; guard < 40; guard++) {
    const cutAt: number[] = [];
    const lines = entries.map((entry, i) => {
      if (cap === Number.POSITIVE_INFINITY) return encode(entry);
      const kept = shrink(entry, cap);
      const line = encode(kept);
      if (line.length < encode(entry).length) cutAt.push(i);
      return line;
    });
    const text = lines.join("\n");
    if (text.length <= NOTION_TEXT_MAX) return { text, cutAt };

    const next =
      cap === Number.POSITIVE_INFINITY
        ? Math.max(1, Math.floor(NOTION_TEXT_MAX / Math.max(1, entries.length)) - 6)
        : Math.max(1, Math.floor(cap * 0.75));
    if (next >= cap) break;
    cap = next;
  }

  // Reached only when the entries cannot be made to fit at all — more than
  // about two hundred of them, which the twelve-entry caps in
  // lib/local/backup.ts rule out. Said plainly rather than left to a slice
  // that would cut a JSON literal in half and break the read back.
  return { text: "", cutAt: entries.map((_, i) => i) };
}

const unpackLines = (text: string): string[] => (text.length === 0 ? [] : text.split("\n"));

/* ------------------------------------------------------- reading values --- */

/** The text of a title or rich-text property, every run joined.
 *
 *  Notion splits a value into runs wherever its formatting changes, so a value
 *  somebody has bolded half of comes back as two objects. Joining the
 *  `plain_text` of all of them is what makes the read back whole. */
function plain(prop: unknown): string {
  if (!isRecord(prop)) return "";
  const runs = prop.rich_text ?? prop.title;
  if (!Array.isArray(runs)) return "";
  return runs
    .map((run) => (isRecord(run) && typeof run.plain_text === "string" ? run.plain_text : ""))
    .join("");
}

function num(prop: unknown): number | null {
  if (!isRecord(prop)) return null;
  return typeof prop.number === "number" && Number.isFinite(prop.number) ? prop.number : null;
}

function day(prop: unknown): string {
  if (!isRecord(prop) || !isRecord(prop.date)) return "";
  return typeof prop.date.start === "string" ? prop.date.start : "";
}

function chosen(prop: unknown): string {
  if (!isRecord(prop) || !isRecord(prop.select)) return "";
  return typeof prop.select.name === "string" ? prop.select.name : "";
}

function href(prop: unknown): string {
  if (!isRecord(prop)) return "";
  return typeof prop.url === "string" ? prop.url : "";
}

function related(prop: unknown): string[] {
  if (!isRecord(prop) || !Array.isArray(prop.relation)) return [];
  return prop.relation
    .map((entry) => (isRecord(entry) && typeof entry.id === "string" ? entry.id : ""))
    .filter(Boolean);
}

const props = (page: NotionPage): Record<string, unknown> =>
  isRecord(page.properties) ? page.properties : {};

const commas = (list: string[]) => list.join(", ");
const uncommas = (value: string) =>
  value
    .split(/[,\s]+/)
    .map((t) => t.trim().toUpperCase())
    .filter(Boolean);

/* --------------------------------------------------------- convictions ---- */

/** A line for each entry, as its own JSON string. */
const asAnswers = (answers: string[]) =>
  packLines(
    answers,
    (value) => JSON.stringify(value),
    (value, cap) => value.slice(0, cap),
  );

/** A line for each question, as a JSON pair. The label and the question are
 *  written against this particular claim and exist nowhere else, so both are
 *  carried rather than the question alone — and the label survives a cut. */
const asAsked = (asked: { label: string; question: string }[]) =>
  packLines(
    asked,
    (pair) => JSON.stringify([pair.label, pair.question]),
    (pair, cap) => ({
      label: pair.label,
      question: pair.question.slice(0, Math.max(0, cap - pair.label.length)),
    }),
  );

export function convictionToProps(
  conviction: UserConviction,
  notes: string[],
): Record<string, unknown> {
  const at = `"${conviction.short || conviction.title.slice(0, 40)}"`;

  const challenge = fit(conviction.challenge ?? "");
  if (challenge.cut) {
    notes.push(
      `${at}: the case against it was cut to ${NOTION_TEXT_MAX} characters, which is as much as a ` +
        "Notion text column holds. The full text is still in this browser.",
    );
  }

  const answers = asAnswers(conviction.answers);
  for (const i of answers.cutAt) {
    notes.push(
      `${at}: answer ${i + 1} was cut to fit the ${NOTION_TEXT_MAX}-character ceiling on a Notion ` +
        "text column. The full answer is still in this browser.",
    );
  }

  const asked = conviction.asked ? asAsked(conviction.asked) : { text: "", cutAt: [] };
  for (const i of asked.cutAt) {
    notes.push(`${at}: question ${i + 1} was cut to fit Notion's text ceiling.`);
  }

  const added = date(conviction.added);
  if (added.bad) {
    notes.push(
      `${at}: the added date (${conviction.added.slice(0, 40)}) is not a date Notion reads, so the ` +
        "Added column was left empty.",
    );
  }

  return {
    [PROP.convictions.title]: title(fit(conviction.title).text),
    [PROP.convictions.short]: richText(fit(conviction.short).text),
    [PROP.convictions.score]: number(Number.isFinite(conviction.score) ? conviction.score : null),
    [PROP.convictions.added]: added.prop,
    [PROP.convictions.tickers]: richText(commas(conviction.tickers)),
    [PROP.convictions.challenge]: richText(challenge.text),
    [PROP.convictions.asked]: richText(asked.text),
    [PROP.convictions.answers]: richText(answers.text),
    [PROP.convictions.id]: richText(conviction.id),
  };
}

/** The other direction. `fromSeedling` is not on this row — it is the far end
 *  of the Seedlings `Became` relation — so the caller passes it in after the
 *  seedlings have been read. */
export function convictionFromPage(
  page: NotionPage,
  fromSeedling: string | null,
  where: string,
  notes: string[],
): UserConviction | null {
  const p = props(page);
  const id = plain(p[PROP.convictions.id]).trim();
  const titleText = plain(p[PROP.convictions.title]).trim();

  if (!id) {
    notes.push(
      `${where}${titleText ? ` ("${titleText.slice(0, 50)}")` : ""} has an empty ${PROP.convictions.id}, ` +
        "so there is no way to tell which conviction it is; skipped.",
    );
    return null;
  }
  if (!titleText) {
    notes.push(`${where} has an empty ${PROP.convictions.title}, so there is no claim in it; skipped.`);
    return null;
  }

  const answers = unpackLines(plain(p[PROP.convictions.answers])).map((line, i) =>
    readJsonLine<string>(
      line,
      (v) => (typeof v === "string" ? v : null),
      `${where} answer ${i + 1}`,
      notes,
    ),
  ) as string[];

  const askedLines = unpackLines(plain(p[PROP.convictions.asked]));
  const asked = askedLines.length
    ? askedLines.map((line, i) => {
        const pair = readJsonLine<[string, string]>(
          line,
          (v) =>
            Array.isArray(v) && typeof v[0] === "string" && typeof v[1] === "string"
              ? [v[0], v[1]]
              : null,
          `${where} question ${i + 1}`,
          notes,
        );
        return typeof pair === "string"
          ? { label: pair, question: pair }
          : { label: pair[0], question: pair[1] };
      })
    : undefined;

  const challenge = plain(p[PROP.convictions.challenge]);
  const score = num(p[PROP.convictions.score]);
  if (score === null) {
    notes.push(`${where} ("${titleText.slice(0, 40)}") has no ${PROP.convictions.score}; read as 5 of 10.`);
  }

  return {
    id,
    title: titleText,
    short: plain(p[PROP.convictions.short]).trim(),
    score: score ?? 5,
    added: day(p[PROP.convictions.added]).slice(0, 10),
    answers,
    asked,
    challenge: challenge.length > 0 ? challenge : undefined,
    tickers: uncommas(plain(p[PROP.convictions.tickers])),
    fromSeedling,
  };
}

/** One packed line back. A line somebody has typed over in Notion will not
 *  parse; it is read as the plain text it is and the note says so, because a
 *  hand-written answer is still an answer and losing it would be worse. */
function readJsonLine<T>(
  line: string,
  shape: (value: unknown) => T | null,
  where: string,
  notes: string[],
): T | string {
  const trimmed = line.trim();
  if (trimmed.length === 0) return "";
  try {
    const value = shape(JSON.parse(trimmed));
    if (value !== null) return value;
  } catch {
    // Falls through to the note below.
  }
  notes.push(
    `${where} is not in the form this writes, so it was read as the plain text it holds. ` +
      "Those two columns are written for the read back and are not meant to be edited in Notion.",
  );
  return line;
}

/* ----------------------------------------------------------- seedlings ---- */

/** `became` is the Notion page id of the conviction this seedling turned into,
 *  which the caller resolves from the conviction's Local ID. */
export function seedToProps(seed: Seed, became: string | null, notes: string[]): Record<string, unknown> {
  const at = `"${seed.idea.slice(0, 40)}"`;
  if (seed.promotedTo && !became) {
    notes.push(
      `${at} became a conviction that is not in this browser, so the ${PROP.seedlings.became} link ` +
        "was left empty. Push the convictions first, or that link cannot be made.",
    );
  }
  if (seed.promoted === true && !seed.promotedTo) {
    notes.push(
      `${at} is marked promoted but names no conviction, and ${PROP.seedlings.became} is a link — ` +
        "so that older flag is not carried to Notion and a pull will not bring it back.",
    );
  }

  return {
    [PROP.seedlings.idea]: title(fit(seed.idea).text),
    [PROP.seedlings.firmWhen]: richText(fit(seed.firmWhen).text),
    [PROP.seedlings.became]: relation(became ? [became] : []),
    [PROP.seedlings.id]: richText(seed.id),
  };
}

/** The seedling, and the Notion page id of the conviction it became, for the
 *  caller to turn back into a local id. */
export function seedFromPage(
  page: NotionPage,
  where: string,
  notes: string[],
): { seed: Seed; becamePage: string | null } | null {
  const p = props(page);
  const id = plain(p[PROP.seedlings.id]).trim();
  const idea = plain(p[PROP.seedlings.idea]).trim();

  if (!id) {
    notes.push(`${where}${idea ? ` ("${idea.slice(0, 50)}")` : ""} has an empty ${PROP.seedlings.id}; skipped.`);
    return null;
  }
  if (!idea) {
    notes.push(`${where} has an empty ${PROP.seedlings.idea}, so there is no seedling in it; skipped.`);
    return null;
  }

  const became = related(p[PROP.seedlings.became]);
  if (became.length > 1) {
    notes.push(
      `${where} ("${idea.slice(0, 40)}") links to ${became.length} convictions, and a seedling becomes ` +
        "one; the first link was read.",
    );
  }

  return {
    seed: {
      id,
      idea,
      firmWhen: plain(p[PROP.seedlings.firmWhen]).trim(),
      promotedTo: null,
    },
    becamePage: became[0] ?? null,
  };
}

/* ------------------------------------------------------------ holdings ---- */

export function holdingToProps(
  holding: Holding,
  book: Pick<StoredBook, "importedAt" | "format" | "fileName">,
  notes: string[],
): Record<string, unknown> {
  const taken = date(holding.filePriceAt ?? "");
  if (taken.bad) {
    notes.push(
      `${holding.ticker}: the file's price date (${(holding.filePriceAt ?? "").slice(0, 40)}) is not a ` +
        `date Notion reads, so ${PROP.holdings.filePriceAt} was left empty.`,
    );
  }
  const imported = date(book.importedAt);
  if (imported.bad) {
    notes.push(
      `${holding.ticker}: the import date on the book is not a date Notion reads, so ` +
        `${PROP.holdings.importedAt} was left empty.`,
    );
  }

  return {
    [PROP.holdings.ticker]: title(holding.ticker),
    [PROP.holdings.shares]: number(Number.isFinite(holding.shares) ? holding.shares : null),
    [PROP.holdings.cost]: number(holding.cost),
    [PROP.holdings.filePrice]: number(holding.filePrice),
    [PROP.holdings.filePriceAt]: taken.prop,
    [PROP.holdings.importedAt]: imported.prop,
    [PROP.holdings.format]: select(book.format),
    [PROP.holdings.fileName]: richText(fit(book.fileName ?? "").text),
  };
}

/** One row, plus the book-level fields it carries a copy of. The book is one
 *  object locally and one column per row in Notion, so the caller reconciles
 *  the copies and says so when they disagree. */
export function holdingFromPage(
  page: NotionPage,
  where: string,
  notes: string[],
): { holding: Holding; importedAt: string; format: string; fileName: string } | null {
  const p = props(page);
  const ticker = plain(p[PROP.holdings.ticker]).trim().toUpperCase();
  if (!ticker) {
    notes.push(`${where} has an empty ${PROP.holdings.ticker}; skipped.`);
    return null;
  }
  const shares = num(p[PROP.holdings.shares]);
  if (shares === null || shares <= 0) {
    notes.push(`${where} (${ticker}) has no share count in ${PROP.holdings.shares}; skipped.`);
    return null;
  }

  return {
    holding: {
      ticker,
      shares,
      cost: num(p[PROP.holdings.cost]),
      filePrice: num(p[PROP.holdings.filePrice]),
      filePriceAt: day(p[PROP.holdings.filePriceAt]) || null,
    },
    importedAt: day(p[PROP.holdings.importedAt]),
    format: chosen(p[PROP.holdings.format]),
    fileName: plain(p[PROP.holdings.fileName]).trim(),
  };
}

/* ------------------------------------------------------- saved stories ---- */

export function savedToProps(article: SavedArticle, notes: string[]): Record<string, unknown> {
  const at = `"${article.title.slice(0, 40)}"`;
  const published = date(article.at);
  if (published.bad) {
    notes.push(
      `${at}: the feed gave its published date as ${article.at.slice(0, 40)}, which Notion does not ` +
        `read as a date, so ${PROP.saved.at} was left empty.`,
    );
  }
  const savedAt = date(article.savedAt);
  if (savedAt.bad) {
    notes.push(`${at}: the date you saved it is not a date Notion reads, so ${PROP.saved.savedAt} was left empty.`);
  }
  const summary = fit(article.summary ?? "");
  if (summary.cut) notes.push(`${at}: the summary was cut to ${NOTION_TEXT_MAX} characters.`);

  return {
    [PROP.saved.title]: title(fit(article.title).text),
    [PROP.saved.url]: link(article.url),
    [PROP.saved.source]: richText(fit(article.source).text),
    [PROP.saved.kind]: select(article.kind),
    [PROP.saved.at]: published.prop,
    [PROP.saved.summary]: richText(summary.text),
    [PROP.saved.tickers]: richText(commas(article.tickers)),
    [PROP.saved.savedAt]: savedAt.prop,
    [PROP.saved.id]: richText(article.id),
  };
}

export function savedFromPage(page: NotionPage, where: string, notes: string[]): SavedArticle | null {
  const p = props(page);
  const id = plain(p[PROP.saved.id]).trim();
  const headline = plain(p[PROP.saved.title]).trim();

  if (!id) {
    notes.push(
      `${where}${headline ? ` ("${headline.slice(0, 50)}")` : ""} has an empty ${PROP.saved.id}, so there ` +
        "is no way to tell which story it is; skipped.",
    );
    return null;
  }
  if (!headline) {
    notes.push(`${where} has an empty ${PROP.saved.title}; skipped.`);
    return null;
  }

  const summary = plain(p[PROP.saved.summary]);
  const kind = chosen(p[PROP.saved.kind]);
  if (kind !== "article" && kind !== "filing") {
    notes.push(`${where} ("${headline.slice(0, 40)}") has ${PROP.saved.kind} set to ${kind ? `"${kind}"` : "nothing"}; read as an article.`);
  }

  return {
    id,
    title: headline,
    url: href(p[PROP.saved.url]),
    source: plain(p[PROP.saved.source]).trim(),
    kind: kind === "filing" ? "filing" : "article",
    at: day(p[PROP.saved.at]),
    // Empty reads back as "no summary" rather than as an empty one: both show
    // the same, and the alternative is a second column to hold the difference.
    summary: summary.length > 0 ? summary : null,
    tickers: uncommas(plain(p[PROP.saved.tickers])),
    savedAt: day(p[PROP.saved.savedAt]),
  };
}

/* ------------------------------------------------------------ categories -- */

export function categoryToProps(category: Category): Record<string, unknown> {
  return {
    [PROP.categories.label]: title(fit(category.label).text),
    [PROP.categories.focus]: richText(fit(category.focus).text),
    [PROP.categories.id]: richText(category.id),
  };
}

export function categoryFromPage(page: NotionPage, where: string, notes: string[]): Category | null {
  const p = props(page);
  const id = plain(p[PROP.categories.id]).trim();
  const label = plain(p[PROP.categories.label]).trim();

  if (!id || !label) {
    notes.push(`${where} has an empty ${id ? PROP.categories.label : PROP.categories.id}; skipped.`);
    return null;
  }
  return { id, label, focus: plain(p[PROP.categories.focus]).trim() };
}

/* ------------------------------------------------------------- identity --- */

/** What makes a row the same row across a push: the field a push matches on,
 *  so an existing row is updated rather than added a second time. */
export function identityOf(page: NotionPage, slot: SyncSlot): string {
  const p = props(page);
  switch (slot) {
    case "convictions":
      return plain(p[PROP.convictions.id]).trim();
    case "seedlings":
      return plain(p[PROP.seedlings.id]).trim();
    case "categories":
      return plain(p[PROP.categories.id]).trim();
    case "saved":
      return plain(p[PROP.saved.id]).trim();
    case "holdings":
      return plain(p[PROP.holdings.ticker]).trim().toUpperCase();
  }
}
