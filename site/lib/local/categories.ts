/** The emerging-tech categories you watch, kept in this browser.
 *
 *  Same rule as holdings and convictions: the repo is public and the server is
 *  shared, so the list of what you are interested in stays on the device. The
 *  only thing that crosses the network is the one category you press, as the
 *  text of a search brief.
 *
 *  The functions here run in the browser and touch localStorage. The caps
 *  below are imported by the API route too, which is safe because they are
 *  plain numbers and nothing in this file runs at import time.
 */

export interface Category {
  id: string;
  /** What it is called, on the chip and in the heading. */
  label: string;
  /** One line steering the search: what counts as news here, and what does
   *  not. Optional — a label alone works. */
  focus: string;
}

const KEY = "conviction-emerging-categories";
export const CATEGORIES_EVENT = "conviction-emerging-categories";

export const MAX_LABEL = 40;
export const MAX_FOCUS = 160;
export const MAX_CATEGORIES = 12;

/** The five the arXiv feed used to carry, which are the ones the sample book's
 *  convictions are actually about. A first visit has something to press. */
export const STARTER_CATEGORIES: Category[] = [
  {
    id: "power",
    label: "Power and cooling",
    focus: "Whether power delivery and heat, not silicon, set the ceiling on compute.",
  },
  {
    id: "packaging",
    label: "Advanced packaging",
    focus: "Chiplets, hybrid bonding and where the next density gains come from.",
  },
  {
    id: "accelerators",
    label: "AI accelerators",
    focus: "Custom silicon against merchant GPUs, and who is designing their own.",
  },
  {
    id: "memory",
    label: "Memory",
    focus: "High-bandwidth memory supply, pricing and the memory wall.",
  },
  {
    id: "agents",
    label: "Agents and software",
    focus: "Agents doing the work that per-seat software is priced on.",
  },
];

function read(): Category[] | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return null;
    const clean = parsed
      .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === "object")
      .map((c) => ({
        id: String(c.id ?? "").slice(0, 40),
        label: String(c.label ?? "").slice(0, MAX_LABEL),
        focus: String(c.focus ?? "").slice(0, MAX_FOCUS),
      }))
      .filter((c) => c.id && c.label);
    return clean;
  } catch {
    return null;
  }
}

function write(list: Category[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    throw new Error("This browser blocked local storage, so the category list cannot be kept.");
  }
  window.dispatchEvent(new Event(CATEGORIES_EVENT));
}

/** The stored list, or the starters on a first visit.
 *
 *  An empty stored array is a real answer — "I removed them all" — and is kept
 *  as such, rather than springing the starters back. */
export function loadCategories(): Category[] {
  return read() ?? STARTER_CATEGORIES;
}

const slug = (label: string) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32) || "cat";

export function addCategory(label: string, focus: string): Category {
  const trimmed = label.trim().slice(0, MAX_LABEL);
  if (!trimmed) throw new Error("A category needs a name.");
  const list = loadCategories();
  if (list.length >= MAX_CATEGORIES) {
    throw new Error(`That is ${MAX_CATEGORIES} categories, which is as many as this keeps.`);
  }
  if (list.some((c) => c.label.toLowerCase() === trimmed.toLowerCase())) {
    throw new Error(`"${trimmed}" is already on the list.`);
  }
  const base = slug(trimmed);
  let id = base;
  for (let n = 2; list.some((c) => c.id === id); n++) id = `${base}-${n}`;
  const next: Category = { id, label: trimmed, focus: focus.trim().slice(0, MAX_FOCUS) };
  write([...list, next]);
  return next;
}

export function removeCategory(id: string) {
  write(loadCategories().filter((c) => c.id !== id));
}

export function resetCategories() {
  write(STARTER_CATEGORIES);
}
