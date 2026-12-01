/** New research by domain, from arXiv's public API.
 *
 *  Why arXiv: it is free, needs no key, and every item has a permanent,
 *  citable URL, named authors and a submission date. Its terms ask for no more
 *  than one request every three seconds on a single connection, so calls are
 *  serialised through a three-second gate, and each domain's answer is cached
 *  for twelve hours — new submissions are announced once a day anyway.
 *
 *  A preprint is not a milestone and is not peer reviewed. The page says so;
 *  this file only fetches and parses.
 */
import { HOUR, cached } from "@/lib/cache";

export interface Domain {
  id: string;
  label: string;
  /** arXiv search_query syntax. */
  query: string;
  /** Why the domain is watched, in one line. */
  why: string;
}

export const DOMAINS: Domain[] = [
  {
    id: "power",
    label: "Power and cooling",
    query: 'abs:"data center" AND (abs:cooling OR abs:"power delivery" OR abs:"energy consumption")',
    why: "Whether power and heat, not silicon, set the ceiling on compute.",
  },
  {
    id: "packaging",
    label: "Advanced packaging",
    query: 'abs:chiplet OR abs:"hybrid bonding" OR abs:"advanced packaging"',
    why: "Chiplets and bonding are where the next density gains come from.",
  },
  {
    id: "accelerators",
    label: "AI accelerators",
    query: "cat:cs.AR AND (abs:accelerator OR abs:inference)",
    why: "Custom silicon against merchant GPUs.",
  },
  {
    id: "memory",
    label: "Memory",
    query: 'abs:"high bandwidth memory" OR abs:HBM OR (cat:cs.AR AND abs:"memory wall")',
    why: "Whether memory bandwidth becomes the binding constraint.",
  },
  {
    id: "agents",
    label: "Agents and software",
    query: 'cat:cs.SE AND abs:"LLM" AND abs:agent',
    why: "Agents doing the work that per-seat software is priced on.",
  },
];

export const domainById = (id: string) => DOMAINS.find((d) => d.id === id) ?? null;

export interface Paper {
  /** https://arxiv.org/abs/2611.01234v1 */
  url: string;
  title: string;
  summary: string;
  authors: string[];
  /** ISO datetime the first version was submitted. */
  published: string;
  /** e.g. "cs.AR" */
  category: string | null;
}

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : "";
};

/** The Atom feed arXiv returns, as papers. Entries missing an id or a title
 *  are dropped rather than shown half-formed. */
export function parseAtom(xml: string): Paper[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  return entries
    .map((e) => {
      const url = tag(e, "id").replace(/^http:/, "https:");
      const authors = (e.match(/<author>[\s\S]*?<\/author>/g) ?? []).map((a) => tag(a, "name")).filter(Boolean);
      const category = e.match(/<arxiv:primary_category[^>]*term="([^"]+)"/)?.[1] ?? null;
      return {
        url,
        title: tag(e, "title"),
        summary: tag(e, "summary").slice(0, 360),
        authors,
        published: tag(e, "published"),
        category,
      };
    })
    .filter((p) => /^https:\/\/arxiv\.org\/abs\//.test(p.url) && p.title);
}

let last = 0;
let gate: Promise<void> = Promise.resolve();

/** One request at a time, three seconds apart, per process. */
function politely<T>(fn: () => Promise<T>): Promise<T> {
  const run = gate.then(async () => {
    const wait = last + 3000 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    last = Date.now();
    return fn();
  });
  gate = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function papersFor(domain: Domain, max = 8): Promise<Paper[]> {
  return cached(`arxiv:v1:${domain.id}:${max}`, 12 * HOUR, () =>
    politely(async () => {
      const params = new URLSearchParams({
        search_query: domain.query,
        sortBy: "submittedDate",
        sortOrder: "descending",
        start: "0",
        max_results: String(max),
      });
      const res = await fetch(`https://export.arxiv.org/api/query?${params}`, {
        headers: { Accept: "application/atom+xml" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`arXiv returned ${res.status}.`);
      return parseAtom(await res.text());
    }),
  );
}
