/** Your holdings, kept in this browser and nowhere else.
 *
 *  The repo is public and the server is shared, so the book never leaves the
 *  device: a CSV is parsed here, stored in localStorage here, and the only
 *  thing that crosses the network is the list of ticker symbols the price
 *  route needs. Share counts and costs are never sent.
 *
 *  Two formats are read:
 *
 *    - Yahoo Finance's portfolio export: Symbol, Current Price, Date, Time,
 *      Change, Open, High, Low, Volume, Trade Date, Purchase Price, Quantity,
 *      Commission, High Limit, Low Limit, Comment. One row per lot, so a
 *      symbol bought twice appears twice and is summed here.
 *    - A plain ticker,shares,cost file, where cost is the price paid per share.
 *      cost_basis or total_cost is read as the total paid for the lot instead.
 *
 *  No server import: this file runs in the browser.
 */

export interface Holding {
  ticker: string;
  shares: number;
  /** Total paid for the position, USD, commissions included. Null when the
   *  file does not say, in which case no all-time figure is shown for it. */
  cost: number | null;
  /** The price in the file itself, for when no price source answers. */
  filePrice: number | null;
  /** When that price was taken, as the file states it. */
  filePriceAt: string | null;
}

export interface ImportResult {
  format: "yahoo" | "generic";
  holdings: Holding[];
  /** Rows not read, each with the reason, so nothing is dropped silently. */
  skipped: { row: number; text: string; reason: string }[];
}

export interface StoredBook {
  holdings: Holding[];
  importedAt: string;
  format: ImportResult["format"];
  fileName: string | null;
}

const KEY = "conviction-holdings";
const SAMPLE_KEY = "conviction-portfolio-sample";
/** Fired on window after any change, so every island on the page re-reads. */
export const HOLDINGS_EVENT = "conviction-holdings";

export const TICKER = /^[A-Z][A-Z0-9.\-]{0,9}$/;

/** RFC 4180-ish: quoted fields, doubled quotes, CRLF or LF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** "$1,234.50" -> 1234.5; "" -> null. */
function num(raw: string | undefined): number | null {
  if (raw === undefined) return null;
  const s = raw.replace(/[$,\s]/g, "");
  if (s === "" || s === "-" || s.toUpperCase() === "N/A") return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const norm = (h: string) => h.trim().toLowerCase().replace(/[\s_-]+/g, " ");

function column(header: string[], ...names: string[]): number {
  const want = names.map(norm);
  return header.findIndex((h) => want.includes(norm(h)));
}

/** Yahoo writes dates as 20261130 and times as "16:00 EST". */
function yahooWhen(date: string | undefined, time: string | undefined): string | null {
  const d = (date ?? "").trim();
  if (!/^\d{8}$/.test(d)) return d || null;
  const iso = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
  return time?.trim() ? `${iso} ${time.trim()}` : iso;
}

export function parseHoldings(text: string): ImportResult {
  const rows = parseCsv(text);
  if (rows.length === 0) throw new Error("The file is empty.");
  const header = rows[0];

  const symbolCol = column(header, "Symbol", "Ticker");
  if (symbolCol < 0) {
    throw new Error('No "Symbol" or "ticker" column in the first row, so this is not a holdings file.');
  }

  const yahoo = column(header, "Purchase Price") >= 0 && column(header, "Quantity") >= 0;
  const qtyCol = column(header, "Quantity", "Shares", "Qty");
  if (qtyCol < 0) throw new Error('No "Quantity" or "shares" column, so there is nothing to hold.');

  const perShareCol = yahoo
    ? column(header, "Purchase Price")
    : column(header, "Cost", "Purchase Price", "Price Paid", "Cost Per Share", "Avg Cost");
  const totalCostCol = yahoo ? -1 : column(header, "Cost Basis", "Total Cost");
  const commissionCol = column(header, "Commission");
  const priceCol = column(header, "Current Price", "Price", "Last Price");
  const dateCol = column(header, "Date");
  const timeCol = column(header, "Time");

  const byTicker = new Map<string, Holding>();
  const skipped: ImportResult["skipped"] = [];

  rows.slice(1).forEach((r, i) => {
    const rowNo = i + 2;
    const text = r.join(",").slice(0, 80);
    const ticker = (r[symbolCol] ?? "").trim().toUpperCase();
    if (!TICKER.test(ticker)) {
      skipped.push({ row: rowNo, text, reason: ticker ? `"${ticker}" is not a ticker` : "no symbol" });
      return;
    }
    const shares = num(r[qtyCol]);
    if (shares === null || shares <= 0) {
      // Yahoo exports watchlist rows with an empty quantity.
      skipped.push({ row: rowNo, text, reason: "no quantity (a watchlist row?)" });
      return;
    }

    const perShare = perShareCol >= 0 ? num(r[perShareCol]) : null;
    const total = totalCostCol >= 0 ? num(r[totalCostCol]) : null;
    const commission = commissionCol >= 0 ? (num(r[commissionCol]) ?? 0) : 0;
    const lotCost =
      total !== null ? total + commission : perShare !== null ? perShare * shares + commission : null;

    const filePrice = priceCol >= 0 ? num(r[priceCol]) : null;
    const filePriceAt = yahoo && dateCol >= 0 ? yahooWhen(r[dateCol], timeCol >= 0 ? r[timeCol] : undefined) : null;

    const prior = byTicker.get(ticker);
    if (prior) {
      prior.shares += shares;
      // One lot without a cost makes the position's cost unknown, not smaller.
      prior.cost = prior.cost === null || lotCost === null ? null : prior.cost + lotCost;
      prior.filePrice = filePrice ?? prior.filePrice;
      prior.filePriceAt = filePriceAt ?? prior.filePriceAt;
    } else {
      byTicker.set(ticker, { ticker, shares, cost: lotCost, filePrice, filePriceAt });
    }
  });

  return { format: yahoo ? "yahoo" : "generic", holdings: [...byTicker.values()], skipped };
}

function emit() {
  window.dispatchEvent(new Event(HOLDINGS_EVENT));
}

export function loadBook(): StoredBook | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredBook;
    if (!Array.isArray(parsed.holdings)) return null;
    // Anything that fails the shape check is dropped rather than trusted.
    const holdings = parsed.holdings.filter(
      (h) => h && typeof h.ticker === "string" && TICKER.test(h.ticker) && typeof h.shares === "number" && h.shares > 0,
    );
    return holdings.length ? { ...parsed, holdings } : null;
  } catch {
    return null;
  }
}

export function saveBook(result: ImportResult, fileName: string | null): StoredBook {
  const stored: StoredBook = {
    holdings: result.holdings,
    importedAt: new Date().toISOString(),
    format: result.format,
    fileName,
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(stored));
    localStorage.setItem(SAMPLE_KEY, "0");
  } catch {
    throw new Error("This browser blocked local storage, so the import cannot be kept.");
  }
  emit();
  return stored;
}

export function clearBook() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing stored, nothing to clear.
  }
  emit();
}

/** The demo switch: show the invented book even when holdings exist. */
export function sampleChosen(): boolean {
  try {
    return localStorage.getItem(SAMPLE_KEY) === "1";
  } catch {
    return false;
  }
}

export function chooseSample(on: boolean) {
  try {
    localStorage.setItem(SAMPLE_KEY, on ? "1" : "0");
  } catch {
    // Not remembered, still applied for this view.
  }
  emit();
}

/** Tickers you hold, for anything else on the page that filters by them. */
export function heldTickers(): string[] {
  return loadBook()?.holdings.map((h) => h.ticker) ?? [];
}
