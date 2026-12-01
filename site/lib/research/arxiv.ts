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

/** Symbols for the TeX macros that turn up in abstracts. Anything not listed
 *  is dropped and its braced argument kept, so an unknown macro costs a word
 *  of formatting, never a backslash on the page. */
const MACROS: Record<string, string> = {
  alpha: "α", beta: "β", gamma: "γ", delta: "δ", Delta: "Δ", epsilon: "ε", varepsilon: "ε",
  eta: "η", theta: "θ", kappa: "κ", lambda: "λ", mu: "µ", nu: "ν", pi: "π", rho: "ρ",
  sigma: "σ", Sigma: "Σ", tau: "τ", phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω", Omega: "Ω",
  times: "×", cdot: "·", pm: "±", mp: "∓", div: "÷", sim: "~", approx: "≈", simeq: "≃",
  propto: "∝", le: "≤", leq: "≤", ge: "≥", geq: "≥", ll: "≪", gg: "≫", ne: "≠", neq: "≠",
  to: "→", rightarrow: "→", leftarrow: "←", Rightarrow: "⇒", leftrightarrow: "↔",
  uparrow: "↑", downarrow: "↓", infty: "∞", partial: "∂", nabla: "∇", sqrt: "√", sum: "∑",
  log: "log", ln: "ln", exp: "exp", max: "max", min: "min",
  ldots: "…", dots: "…", cdots: "⋯", textendash: "–", textemdash: "—", degree: "°", circ: "°",
  textasciitilde: "~", textbackslash: "", ensuremath: "", quad: " ", qquad: " ",
};
const ACCENTS: Record<string, string> = { "'": "\u0301", "`": "\u0300", "^": "\u0302", '"': "\u0308", "~": "\u0303", c: "\u0327", v: "\u030C" };

const SPECIALS = "&%$#_{}";

const fromCode = (code: string) => {
  const hex = /^(?:x|0x|U\+|u)/i.test(code);
  const n = parseInt(code.replace(/^(?:x|0x|U\+|u)/i, ""), hex ? 16 : 10);
  return Number.isFinite(n) && n > 31 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
};

/** arXiv returns abstracts as their authors typed them, TeX and all: an en dash
 *  arrives as `\unicode{x2013}`, a micron as `$\mu$m`. Turn the common cases
 *  into the characters they stand for and strip the rest, so the page never
 *  prints markup. Plain text in, plain text out; nothing here renders HTML. */
export function detex(input: string): string {
  let s = input
    // \unicode{x2013}, \unicode{8211}, \unicode[...]{x2013}
    .replace(/\\unicode(?:\[[^\]]*\])?\{\s*([^}\s]+)\s*\}/g, (_, c: string) => fromCode(c))
    // a bare \u2013 escape
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, c: string) => fromCode(`x${c}`))
    // accents: \'e, \'{e}, \"{o}, \c{c}
    .replace(/\\(['`^"~])\s*\{?([A-Za-z])\}?|\\([cv])\{([A-Za-z])\}/g, (m, a, ch, b, ch2) => {
      const mark = ACCENTS[(a ?? b) as string];
      return mark ? (((ch ?? ch2) as string) + mark).normalize("NFC") : m;
    })
    // escaped specials are set aside so the passes below leave them alone
    .replace(/\\([&%$#_{}])/g, (_, c: string) => String.fromCharCode(0xe000 + SPECIALS.indexOf(c)))
    // TeX dashes and quotes
    .replace(/---/g, "—")
    .replace(/--/g, "–")
    .replace(/``|''/g, '"')
    // a tie is a space
    .replace(/(?<!\\)~/g, " ");

  // Inline math: drop the delimiters, keep the content for the passes below.
  // A marker closes each span, so `$\mu$m` ends the macro at "mu" instead of
  // reading a macro called "mum".
  s = s.replace(/\$\$?([^$]*)\$\$?/g, "$1\ue010").replace(/\\\(([\s\S]*?)\\\)/g, "$1\ue010");

  s = s
    // formatting commands keep their argument
    .replace(/\\(?:text(?:bf|it|tt|rm|sf|sc|normal)?|math(?:rm|bf|it|cal|sf|tt|bb|frak)?|emph|bm|boldsymbol|operatorname|mbox|textsuperscript|textsubscript)\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\(?:d|t)?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, "$1/$2")
    // known macros become symbols; unknown ones are dropped
    .replace(/\\([A-Za-z]+)\*?/g, (_, name: string) => MACROS[name] ?? "")
    // line breaks and stray spacing commands
    .replace(/\\[,;:! ]/g, " ")
    .replace(/\\\\/g, " ")
    // super- and subscripts: x^{2} -> x^2, x_{i} -> x_i
    .replace(/([\^_])\{([^{}]*)\}/g, "$1$2")
    // grouping braces carry no meaning once the commands are gone
    .replace(/[{}]/g, "")
    .replace(/\ue010/g, "")
    .replace(/[\ue000-\ue006]/g, (c) => SPECIALS[c.charCodeAt(0) - 0xe000]);

  return s.replace(/\s+/g, " ").replace(/\s+([,.;:)])/g, "$1").trim();
}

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
        title: detex(tag(e, "title")),
        summary: detex(tag(e, "summary")).slice(0, 360),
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
  return cached(`arxiv:v2:${domain.id}:${max}`, 12 * HOUR, () =>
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
