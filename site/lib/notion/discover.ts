/** Finding the five databases, by title.
 *
 *  Ids are workspace-specific and this repo is public, so nothing here is
 *  configured: one `POST /v1/search` asks Notion which databases the
 *  integration has been given access to, and the titles are matched against
 *  `SLOT_TITLE` in the browser. The server therefore never learns which
 *  database holds what.
 *
 *  **A database it cannot see is not an error, it is an instruction.** Notion
 *  shows an integration nothing by default: the page has to be shared with it.
 *  So a miss is reported by name with the fix beside it, never as a bare
 *  failure, and a push or a pull of the other four still runs.
 *
 *  One search, as the contract says, which means the first hundred databases
 *  the integration can see. That is reported too: "found four of five" with no
 *  mention of how far it looked would be a lie of omission in a workspace big
 *  enough to matter.
 */

import { call, type Waiting } from "./client";
import { SLOT_TITLE, SYNC_SLOTS, type SyncSlot } from "./contract";

export interface SlotDatabase {
  slot: SyncSlot;
  /** The title that was looked for. */
  title: string;
  /** Notion's id for it, or null when the search did not turn it up. */
  id: string | null;
}

export interface Discovery {
  slots: SlotDatabase[];
  /** How many databases the integration can see, as this search saw them. */
  searched: number;
  /** True when Notion said there were more than one search returns, so a miss
   *  below might be a database this did not get to rather than one that is not
   *  shared. */
  more: boolean;
  /** Titles that turned up twice. The first was taken; the note says so. */
  ambiguous: string[];
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** A database's title, as Notion returns it: a rich-text array at the top
 *  level of the object rather than inside `properties`. */
function titleOf(database: unknown): string {
  if (!isRecord(database) || !Array.isArray(database.title)) return "";
  return database.title
    .map((run) => (isRecord(run) && typeof run.plain_text === "string" ? run.plain_text : ""))
    .join("")
    .trim();
}

/** Compared loosely on purpose: a title retyped in Notion picks up a trailing
 *  space or a capital, and refusing to match "Saved Stories" would send
 *  somebody hunting for a fault that is not there. The dash is normalised too,
 *  because Notion's editor turns a typed hyphen into an en dash. */
const key = (title: string) =>
  title
    .toLowerCase()
    .replace(/[‐-―]/g, "-")
    .replace(/\s+/g, " ")
    .trim();

export async function discover(token: string, waiting?: Waiting): Promise<Discovery> {
  const data = (await call(token, { kind: "discover" }, waiting)) as {
    results?: unknown;
    has_more?: unknown;
  };

  const results = Array.isArray(data?.results) ? data.results : [];
  const byTitle = new Map<string, string>();
  const ambiguous: string[] = [];

  for (const database of results) {
    if (!isRecord(database) || typeof database.id !== "string") continue;
    const title = titleOf(database);
    if (!title) continue;
    const k = key(title);
    if (byTitle.has(k)) {
      if (!ambiguous.includes(title)) ambiguous.push(title);
      continue;
    }
    byTitle.set(k, database.id);
  }

  return {
    slots: SYNC_SLOTS.map((slot) => ({
      slot,
      title: SLOT_TITLE[slot],
      id: byTitle.get(key(SLOT_TITLE[slot])) ?? null,
    })),
    searched: byTitle.size,
    more: data?.has_more === true,
    ambiguous: ambiguous.filter((title) =>
      SYNC_SLOTS.some((slot) => key(SLOT_TITLE[slot]) === key(title)),
    ),
  };
}
