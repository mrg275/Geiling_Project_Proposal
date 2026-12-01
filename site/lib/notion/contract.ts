/** The wire between the browser and Notion, and the one place the shape of it
 *  is written down.
 *
 *  The design decision this file encodes: **the server never learns anything.**
 *  Notion's API refuses browser calls, so a server hop is unavoidable, but the
 *  hop is a proxy and nothing more. The integration token arrives in the
 *  request, is used once, and is never stored, cached or logged. Every record
 *  is mapped to Notion's property shape *in the browser*, so the server does
 *  not know what a conviction is.
 *
 *  That is what keeps the privacy property the rest of this app is built on.
 *  The token lives in the owner's browser beside the data, so a visitor to the
 *  public URL cannot reach the owner's workspace: they do not have the token,
 *  and there is nothing on the server to steal.
 *
 *  **`op` is a name, never a URL.** The server builds the api.notion.com
 *  address itself from the operation it was handed. A proxy that forwards a
 *  caller-supplied URL is a request forgery hole pointed at everything inside
 *  the deployment's network, which is why the shape below is a closed union
 *  and must stay one. Adding a capability means adding a member here and a
 *  branch in the route — not relaxing the type.
 */

/** The record types that sync. The sample-book toggle is one boolean, not a
 *  record, so it stays in the browser and is not listed. */
export type SyncSlot = "convictions" | "seedlings" | "holdings" | "saved" | "categories";

export const SYNC_SLOTS: SyncSlot[] = [
  "convictions",
  "seedlings",
  "holdings",
  "saved",
  "categories",
];

/** The Notion database title each slot syncs to. Titles rather than ids,
 *  because ids are workspace-specific and this repo is public — the databases
 *  are found by searching what the integration has been given access to. */
export const SLOT_TITLE: Record<SyncSlot, string> = {
  convictions: "Convictions",
  seedlings: "Seedlings",
  holdings: "Holdings",
  saved: "Saved stories",
  categories: "Emerging-tech categories",
};

/** The closed set of things the proxy will do. */
export type NotionOp =
  /** Find the five databases the integration can see. One `POST /v1/search`. */
  | { kind: "discover" }
  /** Read every row of one database, a page at a time. */
  | { kind: "query"; databaseId: string; cursor?: string }
  /** Add a row. `properties` is Notion's own property shape, built in the
   *  browser; the server forwards it without reading it. */
  | { kind: "create"; databaseId: string; properties: Record<string, unknown> }
  /** Overwrite a row's properties. */
  | { kind: "update"; pageId: string; properties: Record<string, unknown> }
  /** Archive a row. Notion has no hard delete over the API, and archived is
   *  the better outcome anyway: a bad sync should be recoverable from the
   *  trash rather than final. */
  | { kind: "archive"; pageId: string };

export interface NotionRequest {
  /** The integration secret, from the caller's browser. Used for this one
   *  call and then forgotten. Never log this, never put it in an error
   *  message, never write it to the cache. */
  token: string;
  op: NotionOp;
}

/** What the route answers. `ok: false` carries a sentence fit to show a
 *  person — Notion's own message when it has one, because "400" on its own
 *  tells the owner nothing about which field they need to fix. */
export type NotionResponse =
  | { ok: true; data: unknown }
  | { ok: false; error: string; status?: number };

/** Notion's REST version this client is written against. Pinned, because the
 *  2025 versions move queries from `databases/{id}/query` to
 *  `data_sources/{id}/query` and a silent upgrade would break every read. */
export const NOTION_VERSION = "2022-06-28";

/** Notion's documented ceiling is three requests a second, averaged. A sync
 *  that walks five databases will hit it, so the browser side paces itself
 *  rather than discovering the limit as a wall of 429s. */
export const MIN_REQUEST_GAP_MS = 350;

/** Notion rejects a rich-text value over 2,000 characters. A conviction's
 *  answers can exceed that, so the mapper has to cut and say it cut. */
export const NOTION_TEXT_MAX = 2000;
