/** The browser side of the wire: one function that performs one operation.
 *
 *  Everything above this file deals in records and slots. Everything below it
 *  is `POST /api/notion` with a token and an operation name. The token is read
 *  from this browser's storage by the caller and handed in; it is never put in
 *  a URL, a query string or a log line.
 *
 *  **Pacing is this file's real job.** Notion's documented ceiling is three
 *  requests a second averaged, and this app's own proxy refuses more than sixty
 *  a minute from one caller. A five-database walk plus a write per record goes
 *  past both without trying, so the pacer below holds to
 *  `MIN_REQUEST_GAP_MS` between calls *and* keeps a trailing count so it waits
 *  the window out before it would trip the proxy's limiter rather than meeting
 *  it as a wall of 429s. A sync of two hundred records is therefore slow — a
 *  few minutes — and the panel says so while it runs.
 *
 *  A 429 that does arrive anyway is waited out on its `Retry-After` and
 *  retried, because abandoning a push half way through leaves a workspace in a
 *  state nobody asked for. Everything else fails loudly with Notion's own
 *  sentence: there is no silent retry and no silent skip in this file.
 */

import { MIN_REQUEST_GAP_MS, type NotionOp, type NotionResponse } from "./contract";
import type { NotionPage } from "./map";

/** A failure with Notion's own words in it, and the status that produced them,
 *  so a caller can tell "your token is wrong" (401) from "that property does
 *  not exist" (400) from "the page is not shared with the integration" (404). */
export class NotionError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "NotionError";
    this.status = status;
  }
}

/** What the caller is told while the pacer is holding the line, so a panel can
 *  say "waiting out Notion's rate limit — 14s" rather than looking stuck. */
export type Waiting = (ms: number, why: "pace" | "limit") => void;

const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/* ------------------------------------------------------------- the pacer -- */

/** The proxy's own limiter is sixty a minute; fifty-five leaves room for a
 *  retry and for the check call the panel makes on its own. */
const PER_WINDOW = 55;
const WINDOW_MS = 60_000;
/** Long enough to be worth telling the person about. */
const WORTH_SAYING_MS = 700;

/** Module level on purpose: one browser tab talks to one workspace, and a push
 *  and a pull that both kept their own counter would together trip the limiter
 *  each of them was trying to stay under. */
let lastCallAt = 0;
const recentCalls: number[] = [];

async function pace(waiting?: Waiting): Promise<void> {
  for (;;) {
    const now = Date.now();
    while (recentCalls.length > 0 && now - recentCalls[0] >= WINDOW_MS) recentCalls.shift();

    if (recentCalls.length >= PER_WINDOW) {
      const until = Math.max(250, recentCalls[0] + WINDOW_MS - now + 50);
      if (until >= WORTH_SAYING_MS) waiting?.(until, "limit");
      await sleep(until);
      continue;
    }

    const gap = MIN_REQUEST_GAP_MS - (now - lastCallAt);
    if (gap > 0) {
      if (gap >= WORTH_SAYING_MS) waiting?.(gap, "pace");
      await sleep(gap);
      continue;
    }

    lastCallAt = Date.now();
    recentCalls.push(lastCallAt);
    return;
  }
}

/* --------------------------------------------------------------- the call -- */

/** How many times a 429 is waited out before the sync gives up and says so. */
const RETRIES = 3;
/** A `Retry-After` is a number of seconds from Notion. Capped, because a
 *  browser tab should not sit on a two-minute sleep with no way out. */
const MAX_RETRY_WAIT_MS = 65_000;

/** One operation. Returns Notion's `data` or throws a `NotionError` carrying a
 *  sentence fit to put on screen. */
export async function call(token: string, op: NotionOp, waiting?: Waiting): Promise<unknown> {
  let attempt = 0;

  for (;;) {
    await pace(waiting);

    let res: Response;
    try {
      res = await fetch("/api/notion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, op }),
      });
    } catch {
      throw new NotionError(
        "Could not reach this app's own server, so nothing was sent to Notion. Check the " +
          "connection and try again.",
        0,
      );
    }

    let body: Partial<NotionResponse> & { error?: unknown };
    try {
      body = (await res.json()) as Partial<NotionResponse> & { error?: unknown };
    } catch {
      throw new NotionError(`The server answered ${res.status} with something that is not JSON.`, res.status);
    }

    if (res.ok && body.ok === true) return body.data;

    const said = typeof body.error === "string" && body.error.length > 0 ? body.error : null;

    // 429 and 409 are both "try that again in a moment": Notion returns 409
    // on a conflict with another writer, and its own guidance is to retry.
    if ((res.status === 429 || res.status === 409) && attempt < RETRIES) {
      attempt++;
      const header = Number(res.headers.get("retry-after"));
      const ms = Math.min(
        MAX_RETRY_WAIT_MS,
        Number.isFinite(header) && header > 0 ? header * 1_000 : 15_000,
      );
      waiting?.(ms, "limit");
      await sleep(ms);
      continue;
    }

    throw new NotionError(
      said ?? `Notion refused the request with ${res.status} and no message.`,
      res.status,
    );
  }
}

/* ---------------------------------------------------------------- reading -- */

/** How many pages of rows one read will follow. A hundred rows a page, so this
 *  is twenty thousand rows — far past anything this app stores — and it is here
 *  so that a cursor Notion never stops issuing cannot spin forever. */
const MAX_PAGES = 200;

/** Every row of one database.
 *
 *  `onPage` is called after each page so a panel can count up as it goes
 *  rather than showing nothing for a minute. The cap is reported by throwing:
 *  a read that stopped early and said nothing would make the pull look like it
 *  had seen everything.
 */
export async function queryAll(
  token: string,
  databaseId: string,
  onPage?: (seen: number) => void,
  waiting?: Waiting,
): Promise<NotionPage[]> {
  const rows: NotionPage[] = [];
  let cursor: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const data = (await call(token, { kind: "query", databaseId, cursor }, waiting)) as {
      results?: unknown;
      has_more?: unknown;
      next_cursor?: unknown;
    };

    const results = Array.isArray(data?.results) ? data.results : [];
    for (const row of results) {
      if (row && typeof row === "object" && typeof (row as NotionPage).id === "string") {
        const found = row as NotionPage;
        // An archived row is in Notion's trash. Reading it back would restore
        // something the owner deleted in Notion, which is the opposite of what
        // archiving it meant.
        if (found.archived !== true) rows.push(found);
      }
    }
    onPage?.(rows.length);

    if (data?.has_more !== true || typeof data.next_cursor !== "string") return rows;
    cursor = data.next_cursor;
  }

  throw new NotionError(
    `That database has more than ${MAX_PAGES * 100} rows, which is more than this reads in one ` +
      "pull. Nothing was written to this browser.",
    0,
  );
}

/** Add a row and return its Notion page id, which a seedling's `Became` link
 *  needs. */
export async function createRow(
  token: string,
  databaseId: string,
  properties: Record<string, unknown>,
  waiting?: Waiting,
): Promise<string> {
  const data = (await call(token, { kind: "create", databaseId, properties }, waiting)) as {
    id?: unknown;
  };
  if (typeof data?.id !== "string") {
    throw new NotionError("Notion accepted the row but did not say which page it made.", 0);
  }
  return data.id;
}

export async function updateRow(
  token: string,
  pageId: string,
  properties: Record<string, unknown>,
  waiting?: Waiting,
): Promise<void> {
  await call(token, { kind: "update", pageId, properties }, waiting);
}

/** Put a row in Notion's trash. Nothing in the app calls this yet — a push
 *  leaves rows it does not recognise alone and says how many — but the
 *  operation is in the contract, so the one branch that performs it lives
 *  beside the others rather than being invented later in a component. */
export async function archiveRow(token: string, pageId: string, waiting?: Waiting): Promise<void> {
  await call(token, { kind: "archive", pageId }, waiting);
}
