/** The hop between the browser and Notion, and the only server code in the
 *  sync. It is a proxy and deliberately nothing more.
 *
 *  POST only. There is no GET: a route that exports nothing but POST answers a
 *  GET with 405 before any of this file runs, and a crawler or a link prefetch
 *  must never be able to touch somebody's workspace.
 *
 *  What this file is careful about, in order of how much it would cost to get
 *  wrong:
 *
 *    1. **The token is never written down.** It arrives in the body, goes into
 *       one `Authorization` header, and the function returns. It is not logged,
 *       not cached, not put in an error message and not thrown. Every string
 *       that leaves here goes through `scrub()` first, which blanks the literal
 *       token and anything shaped like one, because an upstream error body
 *       passed through verbatim is a leak waiting for the right 400.
 *    2. **The URL is built here, never received.** `op.kind` picks a branch and
 *       the branch writes the api.notion.com address itself. A proxy that
 *       forwards a caller-supplied URL is a request-forgery hole pointed at
 *       everything inside the deployment's network — including the metadata
 *       service. The two ids that do reach a URL are matched against 32 hex
 *       characters first, so there is no path for a `../` or a host to take.
 *    3. **Nothing here is cached.** No `fetch` cache, no route cache, no
 *       revalidate. One person's workspace must not be able to answer another
 *       person's request, and a POST handler is uncached in App Router by
 *       default — `cache: "no-store"` on the upstream call says so out loud.
 *
 *  The server does not know what a conviction is. Records are mapped to
 *  Notion's property shape in the browser and forwarded as opaque JSON.
 */
import { rejectCrossSite, rejectRateLimited } from "@/lib/ai/gate";
import { NOTION_VERSION, type NotionOp, type NotionResponse } from "@/lib/notion/contract";

const API = "https://api.notion.com/v1";

/** A Notion integration secret is around fifty characters. The bounds are
 *  loose on purpose — Notion has already renamed the prefix once, from
 *  `secret_` to `ntn_`, and a route that hard-codes the current one will start
 *  refusing valid tokens the next time it changes. Length, no whitespace, no
 *  control characters: enough to catch an empty box or a pasted paragraph
 *  without pretending to validate a credential we cannot check. */
const TOKEN_MIN = 20;
const TOKEN_MAX = 300;

/** A page or database id, as Notion writes it: a UUID, dashed or not. Nothing
 *  else is ever interpolated into a URL in this file. */
const ID = /^[0-9a-fA-F]{32}$/;

/** The id, stripped of dashes, or null. Notion accepts both forms. */
function notionId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const bare = value.replace(/-/g, "").trim();
  return ID.test(bare) ? bare.toLowerCase() : null;
}

/** One page of rows at a time. Notion's own maximum. */
const PAGE_SIZE = 100;

const fail = (error: string, status: number): Response =>
  Response.json({ ok: false, error, status } satisfies NotionResponse, { status });

/** Anything token-shaped, out.
 *
 *  Two passes, because they catch different failures. The first blanks the
 *  exact secret this request carried, which covers an upstream service that
 *  quotes a header back at us. The second blanks the known prefixes with a
 *  secret-length tail, which covers the token the *caller* pasted into a field
 *  by mistake and Notion then echoed in "is not a property that exists".
 *
 *  Called on every string this route returns, without exception.
 */
function scrub(message: string, token: string): string {
  let out = message;
  if (token.length >= TOKEN_MIN) out = out.split(token).join("(token removed)");
  return out.replace(/\b(?:secret_|ntn_)[A-Za-z0-9_-]{10,}/g, "(token removed)");
}

/** What the request asked for, as a URL this file wrote and a body to send.
 *  Returns a sentence instead when the operation is not one of the five. */
function plan(op: NotionOp): { url: string; method: "POST" | "PATCH"; body: unknown } | string {
  switch (op.kind) {
    case "discover":
      // One search. Notion returns every database the integration has been
      // given access to; matching them to the five titles happens in the
      // browser, so this request carries no hint of what is being looked for.
      return {
        url: `${API}/search`,
        method: "POST",
        body: { filter: { property: "object", value: "database" }, page_size: PAGE_SIZE },
      };

    case "query": {
      const id = notionId(op.databaseId);
      if (!id) return "That database id is not a Notion id, so no request was made.";
      const cursor = typeof op.cursor === "string" ? op.cursor : undefined;
      if (cursor !== undefined && (cursor.length === 0 || cursor.length > 200)) {
        return "That page cursor is not one Notion issued, so no request was made.";
      }
      return {
        url: `${API}/databases/${id}/query`,
        method: "POST",
        body: { page_size: PAGE_SIZE, ...(cursor ? { start_cursor: cursor } : {}) },
      };
    }

    case "create": {
      const id = notionId(op.databaseId);
      if (!id) return "That database id is not a Notion id, so no request was made.";
      if (!isProperties(op.properties)) {
        return "A row has to carry a properties object, and this request carried none.";
      }
      // The properties are Notion's own shape, built in the browser. They are
      // forwarded without being read: the server has no business knowing which
      // field is the conviction.
      return {
        url: `${API}/pages`,
        method: "POST",
        body: { parent: { database_id: id }, properties: op.properties },
      };
    }

    case "update": {
      const id = notionId(op.pageId);
      if (!id) return "That page id is not a Notion id, so no request was made.";
      if (!isProperties(op.properties)) {
        return "An update has to carry a properties object, and this request carried none.";
      }
      return { url: `${API}/pages/${id}`, method: "PATCH", body: { properties: op.properties } };
    }

    case "archive": {
      const id = notionId(op.pageId);
      if (!id) return "That page id is not a Notion id, so no request was made.";
      // Notion has no hard delete over the API, and archived is the better
      // outcome anyway: a bad sync should be recoverable from the trash.
      return { url: `${API}/pages/${id}`, method: "PATCH", body: { archived: true } };
    }

    default:
      // The union is closed, so this is unreachable from valid input and is
      // exactly what an unknown `kind` from the wire lands on.
      return "That is not an operation this route performs, so no request was made.";
  }
}

const isProperties = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export async function POST(request: Request) {
  /* The gate makes the decision — the content type that forces a preflight,
   * `Sec-Fetch-Site`, and the `Origin` host — but its sentence names the stake
   * its four callers share, which is the owner's OpenAI credits. Nothing here
   * spends money; what is at stake is somebody's workspace. So the refusal is
   * re-worded rather than passed through, and lib/ai/gate.ts is left alone. */
  if (rejectCrossSite(request)) {
    return fail(
      "Refused: this request did not come from this app. This route carries a Notion integration " +
        "token to somebody's own workspace, so it takes a JSON body — with content-type: " +
        "application/json — from this origin only.",
      403,
    );
  }

  /* Sixty a minute per caller. A full sync is many calls — one search, five
   * queries and a write per record — so a ten-a-minute ceiling like the model
   * routes' would stop a real push half way through. The browser side paces
   * itself to stay just under this (see lib/notion/client.ts) and waits out a
   * 429 rather than treating it as a failure, so the number is a bound on a
   * runaway loop rather than a thing a person meets. */
  const tooMany = rejectRateLimited(request, {
    bucket: "notion",
    perWindow: 60,
    message:
      "More than sixty Notion calls in a minute from here. The sync paces itself and will " +
      "pick up where it left off; wait a minute and press the button again.",
  });
  if (tooMany) return tooMany;

  let body: { token?: unknown; op?: unknown };
  try {
    body = await request.json();
  } catch {
    return fail("Expected a JSON body.", 400);
  }

  const token = typeof body.token === "string" ? body.token.trim() : "";
  if (token.length === 0) {
    return fail(
      "No Notion token in that request. Paste your integration secret into the Notion sync " +
        "panel first — it is kept in this browser and sent only to Notion.",
      400,
    );
  }
  if (token.length < TOKEN_MIN || token.length > TOKEN_MAX || /[\s\u0000-\u001f]/.test(token)) {
    return fail(
      `That does not look like a Notion integration secret: they are ${TOKEN_MIN}–${TOKEN_MAX} ` +
        "characters with no spaces in them. Nothing was sent to Notion. Copy it again from the " +
        "integration's page — it begins with ntn_ on a new integration, secret_ on an older one.",
      400,
    );
  }

  if (!isProperties(body.op) || typeof (body.op as { kind?: unknown }).kind !== "string") {
    return fail("That request names no operation, so no request was made.", 400);
  }

  const made = plan(body.op as NotionOp);
  if (typeof made === "string") return fail(made, 400);

  let upstream: Response;
  try {
    upstream = await fetch(made.url, {
      method: made.method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(made.body),
      // Said out loud rather than relied on: a POST handler is uncached, but
      // one person's workspace must never answer another person's request.
      cache: "no-store",
    });
  } catch {
    // No `error` in scope on purpose. A network error from `fetch` can carry
    // the request it was making, and the request carries the header.
    return fail(
      "Could not reach api.notion.com. Nothing was changed in your workspace. Check the " +
        "connection and try again.",
      502,
    );
  }

  let text: string;
  try {
    text = await upstream.text();
  } catch {
    return fail("Notion answered, but the answer could not be read.", 502);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return fail(
      `Notion answered ${upstream.status} with something that is not JSON.`,
      upstream.ok ? 502 : upstream.status,
    );
  }

  if (!upstream.ok) {
    /* Notion's own sentence, scrubbed, because "400" alone does not tell the
     * owner which field to fix — "Tickers is not a property that exists" does.
     * A 429 keeps its Retry-After: the browser waits that long and carries on
     * rather than abandoning a half-finished sync. */
    const said = parsed as { message?: unknown; code?: unknown };
    const message =
      typeof said.message === "string" && said.message.trim().length > 0
        ? scrub(said.message.trim().slice(0, 600), token)
        : `Notion refused the request with ${upstream.status} and no message.`;
    const retry = upstream.headers.get("retry-after");
    return Response.json({ ok: false, error: message, status: upstream.status } satisfies NotionResponse, {
      status: upstream.status,
      headers: retry ? { "Retry-After": retry, "Cache-Control": "no-store" } : { "Cache-Control": "no-store" },
    });
  }

  return Response.json({ ok: true, data: parsed } satisfies NotionResponse, {
    headers: { "Cache-Control": "no-store" },
  });
}
