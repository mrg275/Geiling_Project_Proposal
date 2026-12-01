/** The only paid dependency in the app.
 *
 *  Three rules hold everywhere this is used:
 *    1. Nothing calls it on a page load. Every call sits behind a button a
 *       person pressed, because every call spends prepaid credits.
 *    2. Every result is cached before it is returned, keyed by something
 *       immutable where possible — a filing's accession number never changes,
 *       so its takeaways are correct forever and cost once.
 *    3. A daily ceiling is enforced here, server-side, and reserved before the
 *       call rather than recorded after it. A bug in a loop should hit a wall,
 *       not the bottom of the credit balance.
 *
 *  Rule 3 is the one that needs its limits stated rather than assumed. The
 *  ceiling is atomic within one instance and per-instance in production, which
 *  is not the same as a global daily cap — the long note on `reserve` says
 *  exactly what it does and does not promise, and that note is what to read
 *  before telling anyone this app cannot overspend.
 */
import OpenAI from "openai";
import { DAY, cache } from "@/lib/cache";

/** Per 1M tokens, from OpenAI's pricing page (checked 17 Nov 2026). Used only
 *  to estimate what a call cost, for the spend log and the button label. */
const RATES: Record<string, { input: number; cachedInput: number; output: number }> = {
  "gpt-6-astra": { input: 10, cachedInput: 1, output: 50 },
  "gpt-6.1-sol": { input: 2, cachedInput: 0.1, output: 10 },
  "gpt-6.1-terra": { input: 1, cachedInput: 0.05, output: 5 },
  "gpt-6-luna": { input: 0.1, cachedInput: 0.01, output: 0.5 },
  "gpt-6-sol": { input: 2, cachedInput: 0.2, output: 10 },
  "gpt-5.6-sol": { input: 4, cachedInput: 0.4, output: 20 },
};

export const MODEL = process.env.OPENAI_MODEL ?? "gpt-6.1-sol";

/** Rough: one token per four characters of English prose. Enough for a cap. */
export const estimateTokens = (text: string) => Math.ceil(text.length / 4);

export function estimateCostUsd(inputTokens: number, outputTokens: number, model = MODEL): number {
  const rate = RATES[model] ?? RATES["gpt-6.1-sol"];
  return (inputTokens / 1e6) * rate.input + (outputTokens / 1e6) * rate.output;
}

export class AiUnavailable extends Error {}
export class AiBudgetExceeded extends Error {}

let client: OpenAI | null = null;

/** Throws before anything is fetched if there is no key to call with. */
function assertKey(): void {
  if (!process.env.OPENAI_API_KEY) {
    throw new AiUnavailable(
      "OPENAI_API_KEY is not set, so nothing can be pulled. Add a project-scoped key to .env.local.",
    );
  }
}

function openai(): OpenAI {
  assertKey();
  if (client === null) client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return client;
}

/** A positive number from the environment, or the fallback.
 *
 *  `Number("")` is 0, so a variable that is present but empty — which is what
 *  a half-filled `.env.local` looks like — would otherwise set the ceiling to
 *  zero and turn every pull into a 429 with no explanation.
 */
function positiveEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/** The ceiling, and why it is two numbers.
 *
 *  `AI_DAILY_CALL_LIMIT` counts calls, which is the right unit for the failure
 *  it was written against: a bug in a loop. It is the wrong unit for money,
 *  because the calls are not alike. A dense 10-K takeaway pull measured $0.37
 *  and an emerging-tech pull is about a cent, so twenty-five calls is anywhere
 *  between a quarter and nine dollars. The intent was about six dollars a day.
 *
 *  So a dollar ceiling sits beside the call ceiling and the tighter one binds.
 *  It is derived from the call ceiling rather than configured separately, so
 *  there is one knob and raising it raises both. `AI_DAILY_USD_LIMIT`
 *  overrides the derived figure for anyone who wants the two set separately.
 *
 *  $0.25 is an **allowance, not a measurement**: it is what a call has to
 *  average for twenty-five of them to come to the six dollars intended. The
 *  most expensive call actually measured is $0.37, above it — which is the
 *  point. A mix that is all dense 10-K pulls will hit the dollar ceiling
 *  before the call ceiling and stop early, and that is the ceiling working,
 *  not a mis-set constant.
 *
 *  The arithmetic, stated plainly because it is the number that matters:
 *    - 25 calls x $0.25 allowed = $6.25 a day, per instance. This is the
 *      figure quoted everywhere else, and it binds first in practice.
 *    - 25 calls x $0.37 measured worst = $9.25, which is what the call
 *      ceiling alone used to permit and what the dollar ceiling now refuses.
 */
const BUDGETED_CALL_USD = 0.25;
const DAILY_LIMIT = positiveEnv("AI_DAILY_CALL_LIMIT", 25);
const DAILY_USD_LIMIT = positiveEnv("AI_DAILY_USD_LIMIT", DAILY_LIMIT * BUDGETED_CALL_USD);

/** What a call is assumed to cost while it is in flight.
 *
 *  A call's real cost is only known when it returns, and a ceiling that is
 *  only checked afterwards is not a ceiling. So a pessimistic figure is
 *  committed up front and replaced with the true one on the way out. $0.40 is
 *  above the most expensive call measured ($0.37, a dense 10-K), so the
 *  reservation is never an under-estimate.
 */
const ASSUMED_USD = 0.4;

/** What this one instance will do at once, and in a minute.
 *
 *  These are in memory rather than in the cache, and that makes them the only
 *  limits here that are exactly true: one Node instance, one JavaScript
 *  thread, one counter. Their job is to stop a flood from converting into
 *  simultaneous spend — five hundred parallel requests landing on one instance
 *  start four calls, not five hundred — after which the day ceiling is what
 *  binds. Both sit far above anything a person pressing a button can reach:
 *  each pull takes seconds and there are five buttons in the whole app.
 */
const MAX_IN_FLIGHT = 4;
const BURST_WINDOW_MS = 60_000;
const BURST_PER_WINDOW = 10;

interface SpendDay {
  calls: number;
  usd: number;
}

const today = () => new Date().toISOString().slice(0, 10);
const spendKey = () => `ai:spend:${today()}`;

/** What has been committed today, as this instance sees it.
 *
 *  "As this instance sees it" is the whole caveat, and it is not a small one.
 *  See the note on `reserve` below before quoting this number as a guarantee.
 */
export async function spendToday(): Promise<SpendDay> {
  const hit = await cache.get<SpendDay>(spendKey());
  return hit === null ? { calls: 0, usd: 0 } : hit;
}

/** Rounded to a millionth of a dollar on the way in. Reserving $0.40 and
 *  settling it back leaves floating-point residue otherwise — a counter that
 *  reads 1.11e-16 rather than 0 is accurate and still looks like a bug. */
const writeSpend = (day: SpendDay) =>
  cache.set(spendKey(), { calls: day.calls, usd: Math.round(day.usd * 1e6) / 1e6 }, 2 * DAY);

/** The two day ceilings, read against a counter: the refusal to show, or null
 *  when there is room for another call. One copy, because the ceiling is
 *  checked twice — once early so nothing is fetched needlessly, once at the
 *  moment of reservation — and two copies would eventually disagree. */
function dayCeilingRefusal(spend: SpendDay): string | null {
  if (spend.calls >= DAILY_LIMIT) {
    return (
      `Daily ceiling of ${DAILY_LIMIT} model calls reached (about $${spend.usd.toFixed(2)} ` +
      "committed). Raise AI_DAILY_CALL_LIMIT if that was deliberate."
    );
  }
  if (spend.usd + ASSUMED_USD > DAILY_USD_LIMIT) {
    return (
      `Daily ceiling of about $${DAILY_USD_LIMIT.toFixed(2)} reached ($${spend.usd.toFixed(2)} ` +
      `committed across ${spend.calls} calls). Raise AI_DAILY_CALL_LIMIT if that was deliberate.`
    );
  }
  return null;
}

/** Serialise the read-modify-write on the spend counter.
 *
 *  The defect this closes: the counter was read, the ceiling was checked, the
 *  model was called, and only then was the call recorded. Ten concurrent pulls
 *  all read the same pre-call count, all passed the same gate and all spent.
 *  The ceiling was not a ceiling, it was a suggestion.
 *
 *  Node runs one JavaScript thread per instance, so chaining every reservation
 *  through a single promise means that while one is reading and writing the
 *  counter no other request in this process can be between those two steps.
 *  Within one instance the reservation is genuinely atomic.
 *
 *  Across instances it is not. Nothing in this file can make it so.
 */
let queue: Promise<unknown> = Promise.resolve();

function serialised<T>(work: () => Promise<T>): Promise<T> {
  const next = queue.then(work, work);
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

let inFlight = 0;
let startedAt: number[] = [];

interface Reservation {
  /** The call never reached the model, or failed before it could bill: give
   *  the reservation back. */
  release(): Promise<void>;
  /** The call billed: replace the assumed cost with the real one. */
  settle(usd: number): Promise<void>;
}

/** Take one call's worth of ceiling BEFORE the model is called.
 *
 *  Read this before describing the ceiling to anyone, because it guarantees
 *  less than it looks like it does.
 *
 *  The counter lives in the cache, and in production the cache is a directory
 *  under `/tmp`. `/tmp` on Vercel belongs to one serverless instance: it is not
 *  shared between instances and it does not survive a cold start. Both halves
 *  of that have been seen in production — a call was made, and a later request
 *  on a fresh instance reported one call where two had happened.
 *
 *  So what this is, honestly:
 *    - A hard per-instance ceiling, atomic within the instance, which stops a
 *      loop or a flood on one instance at about $6 for the day.
 *    - NOT a global daily cap. N instances serving traffic means up to N x the
 *      ceiling, and a cold start resets the instance's count to zero. The real
 *      exposure is "about $6 per instance per day", and nobody here knows what
 *      N is.
 *    - NOT a billing guarantee. The only hard stop on spend is the project
 *      spend limit in the OpenAI dashboard, which no amount of code in this
 *      repository can substitute for. Setting one is the actual fix, and it
 *      costs nothing.
 *
 *  Making the ceiling global means one shared counter — Postgres, Upstash,
 *  Vercel Edge Config — which is the infrastructure this project has
 *  deliberately not taken on. See README "Caching": the `postgres` driver is
 *  the slot this goes in.
 */
async function reserve(): Promise<Reservation> {
  return serialised(async () => {
    if (inFlight >= MAX_IN_FLIGHT) {
      throw new AiBudgetExceeded(
        `Already running ${inFlight} model calls on this server. Wait for one to finish — ` +
          "nothing was spent on this request.",
      );
    }

    const now = Date.now();
    startedAt = startedAt.filter((at) => now - at < BURST_WINDOW_MS);
    if (startedAt.length >= BURST_PER_WINDOW) {
      throw new AiBudgetExceeded(
        `${BURST_PER_WINDOW} model calls have already been started on this server in the last ` +
          "minute. Wait a minute — nothing was spent on this request.",
      );
    }

    const spend = await spendToday();
    const refusal = dayCeilingRefusal(spend);
    if (refusal !== null) throw new AiBudgetExceeded(refusal);

    // Committed before the call, not after. A request that dies mid-flight
    // leaves its reservation standing rather than vanishing.
    await writeSpend({ calls: spend.calls + 1, usd: spend.usd + ASSUMED_USD });
    inFlight += 1;
    startedAt.push(now);

    let settled = false;
    const finish = (adjust: (day: SpendDay) => SpendDay) =>
      serialised(async () => {
        if (settled) return;
        settled = true;
        inFlight = Math.max(0, inFlight - 1);
        await writeSpend(adjust(await spendToday()));
      });

    return {
      release: () =>
        finish((day) => ({
          calls: Math.max(0, day.calls - 1),
          usd: Math.max(0, day.usd - ASSUMED_USD),
        })),
      settle: (usd: number) =>
        finish((day) => ({
          calls: day.calls,
          usd: Math.max(0, day.usd - ASSUMED_USD + usd),
        })),
    };
  });
}

/** Could a paid call succeed at all, before a single byte is fetched?
 *
 *  This exists because of the order the filing pulls used to run in: they
 *  downloaded a 10-K from EDGAR and only then discovered there was no key or
 *  no budget. A request that cannot possibly produce an answer should not be
 *  able to make this server fetch anything, so the routes call this first and
 *  return their 501 or 429 having touched the network not at all.
 *
 *  It checks the key and the day ceilings. It does not check the in-flight and
 *  burst limits, which belong at the moment of reservation — a request that
 *  passes here can still be refused by `reserve`, and that is the correct
 *  order: a cheap refusal first, the exact one last.
 */
export async function assertCanSpend(): Promise<void> {
  assertKey();
  const refusal = dayCeilingRefusal(await spendToday());
  if (refusal !== null) throw new AiBudgetExceeded(refusal);
}

export interface AskOptions {
  instructions: string;
  input: string;
  maxOutputTokens?: number;
  effort?: "none" | "minimal" | "low" | "medium" | "high";
  /** Turn on the hosted web search tool. $10 per 1,000 calls on top of tokens. */
  webSearch?: { allowedDomains?: string[]; contextSize?: "low" | "medium" | "high" };
}

export interface AskResult {
  text: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  usd: number;
  at: string;
  /** Every URL the hosted web search actually opened, in the order cited.
   *
   *  This is the difference between a model reporting the web and a model
   *  remembering it. A caller that prints links can keep only the ones that
   *  appear here and drop the rest, rather than publishing a plausible URL
   *  that was never fetched and may not exist. Empty when no tool ran. */
  citations: string[];
}

/** Pull `url_citation` annotations out of a Responses payload.
 *
 *  Defensive on purpose: the exact nesting has moved between SDK minors, and
 *  the cost of guessing wrong here is silently returning no citations, which
 *  would make every caller drop every article. */
function citationsIn(response: unknown): string[] {
  const urls: string[] = [];
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const child of node) walk(child);
      return;
    }
    if (!node || typeof node !== "object") return;
    const record = node as Record<string, unknown>;
    if (record.type === "url_citation" && typeof record.url === "string") urls.push(record.url);
    for (const value of Object.values(record)) {
      if (value && typeof value === "object") walk(value);
    }
  };
  walk((response as { output?: unknown })?.output);
  return [...new Set(urls)];
}

/** One model call. Reserves its place under the ceiling, then spends.
 *
 *  Order of operations, which is the whole point: the key is checked, then a
 *  call is reserved, then the model is called. A reservation that turns out
 *  not to have billed is given back.
 */
export async function ask(options: AskOptions): Promise<AskResult> {
  // Before the reservation, so a missing key cannot consume budget and the
  // caller sees AiUnavailable rather than a confusing AiBudgetExceeded.
  const configured = openai();

  const tools = options.webSearch
    ? [
        {
          type: "web_search" as const,
          search_context_size: options.webSearch.contextSize ?? ("medium" as const),
          ...(options.webSearch.allowedDomains
            ? { filters: { allowed_domains: options.webSearch.allowedDomains } }
            : {}),
        },
      ]
    : undefined;

  const reservation = await reserve();

  /* Every path out of here settles or releases, and `release` after a `settle`
   * is a no-op, so the one thing that cannot happen is a reservation left
   * standing. That matters more than it sounds: the in-flight count lives in
   * memory, so a leaked reservation would not expire — four of them and the
   * instance refuses every pull until it is redeployed. */
  try {
    const response = await configured.responses.create({
      model: MODEL,
      instructions: options.instructions,
      input: options.input,
      max_output_tokens: options.maxOutputTokens ?? 2000,
      reasoning: { effort: options.effort ?? "low" },
      ...(tools ? { tools } : {}),
    });

    const inputTokens = response.usage?.input_tokens ?? estimateTokens(options.input);
    const outputTokens = response.usage?.output_tokens ?? 0;
    const usd = estimateCostUsd(inputTokens, outputTokens);
    await reservation.settle(usd);

    return {
      text: response.output_text ?? "",
      model: MODEL,
      inputTokens,
      outputTokens,
      usd,
      at: new Date().toISOString(),
      citations: citationsIn(response),
    };
  } catch (error) {
    // Erring towards giving the reservation back. A refused key, a network
    // failure or a 400 bills nothing, and those are nearly all of it. The case
    // this gets wrong is a request that timed out after the model had already
    // generated: that one did bill and the ceiling will not know. One call's
    // worth of drift either way, and the other choice — keeping the
    // reservation — lets a flaky connection eat the day's budget without ever
    // producing an answer.
    await reservation.release();
    throw error;
  }
}

/** Models answer in prose around their JSON more often than anyone admits. */
export function parseJsonLoosely<T>(text: string): T | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = (fenced ? fenced[1] : text).trim();
  const start = candidate.search(/[[{]/);
  if (start === -1) return null;
  for (let end = candidate.length; end > start; end--) {
    try {
      return JSON.parse(candidate.slice(start, end)) as T;
    } catch {
      // Walk the tail back until it parses; trailing prose is the usual cause.
    }
  }
  return null;
}
