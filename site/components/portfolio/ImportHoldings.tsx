"use client";

import { useState } from "react";
import { chooseSample, parseHoldings, saveBook, type ImportResult } from "@/lib/local/holdings";

/** The import card. Reads a file or pasted text, shows what it understood,
 *  and only stores it when you say so. Nothing here makes a network request. */
export default function ImportHoldings({
  empty = false,
  onDone,
}: {
  empty?: boolean;
  onDone?: () => void;
}) {
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pasted, setPasted] = useState("");
  const [over, setOver] = useState(false);

  function read(text: string, name: string | null) {
    setError(null);
    setResult(null);
    setFileName(name);
    try {
      const parsed = parseHoldings(text);
      if (parsed.holdings.length === 0) {
        setError("No holdings with a quantity were found in that file.");
        setResult(parsed);
        return;
      }
      setResult(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That file could not be read.");
    }
  }

  async function take(file: File | undefined) {
    if (!file) return;
    if (file.size > 2_000_000) {
      setError("That file is over 2 MB, which is not a portfolio export.");
      return;
    }
    read(await file.text(), file.name);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    await take(e.target.files?.[0]);
    e.target.value = "";
  }

  // Dropping a file reads it the same way as choosing one: in this browser,
  // nothing sent anywhere.
  function onDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setOver(false);
    void take(e.dataTransfer.files?.[0]);
  }

  function save() {
    if (!result) return;
    try {
      saveBook(result, fileName);
      onDone?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    }
  }

  return (
    <section className="pane imp">
      <header>
        <h2>{empty ? "Import your holdings" : "Replace holdings"}</h2>
        <span className="hint">stays in this browser</span>
      </header>
      <div className="pad">
        {empty && (
          <p className="sub" style={{ marginBottom: 12 }}>
            Nothing is imported yet. Load a portfolio CSV to see your own book priced, or switch to
            sample data above to demo without any personal figures.
          </p>
        )}

        <label
          className={`imp-drop${over ? " over" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
        >
          <span>
            Drop a CSV here or <span className="imp-pick">choose a file</span>
          </span>
          <input type="file" accept=".csv,text/csv,text/plain" onChange={onFile} className="sr" />
        </label>
        {empty && (
          <div className="btns" style={{ marginTop: 10 }}>
            <button type="button" className="btn gh" onClick={() => chooseSample(true)}>
              Show sample data
            </button>
          </div>
        )}

        <details className="imp-paste">
          <summary>Or paste CSV text</summary>
          <label className="sr" htmlFor="imp-text">
            CSV text
          </label>
          <textarea
            id="imp-text"
            rows={5}
            value={pasted}
            placeholder={"ticker,shares,cost\nNVDA,40,118.20\nMSFT,12,402.10"}
            onChange={(e) => setPasted(e.target.value)}
          />
          <div className="btns" style={{ marginTop: 8 }}>
            <button type="button" className="btn sec" onClick={() => read(pasted, null)} disabled={!pasted.trim()}>
              Read pasted text
            </button>
          </div>
        </details>

        <p className="fine" style={{ marginTop: 12 }}>
          Yahoo Finance&rsquo;s portfolio export is read as is (Symbol, Quantity, Purchase Price,
          Commission; one row per lot). A plain <code>ticker,shares,cost</code> file works too, with
          cost as the price paid per share. The file is parsed in this browser and stored in its
          local storage. It is never uploaded; only ticker symbols are sent, to fetch prices.
        </p>

        {error && (
          <p className="imp-err" role="alert">
            {error}
          </p>
        )}

        {result && result.holdings.length > 0 && (
          <div className="imp-preview">
            <p className="lbl">
              {result.holdings.length} position{result.holdings.length === 1 ? "" : "s"} read
              {fileName ? ` from ${fileName}` : ""} ·{" "}
              {result.format === "yahoo" ? "Yahoo Finance format" : "ticker, shares, cost"}
            </p>
            <div className="tw">
              <table>
                <thead>
                  <tr>
                    <th>Ticker</th>
                    <th>Shares</th>
                    <th>Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {result.holdings.map((h) => (
                    <tr key={h.ticker}>
                      <td>
                        <span className="tk">{h.ticker}</span>
                      </td>
                      <td className="n">{h.shares.toLocaleString("en-US", { maximumFractionDigits: 4 })}</td>
                      <td className="n">
                        <span className="amt">
                          {h.cost === null
                            ? "—"
                            : "$" + Math.round(h.cost).toLocaleString("en-US")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {result.skipped.length > 0 && (
              <details className="fine" style={{ marginTop: 8 }}>
                <summary>
                  {result.skipped.length} row{result.skipped.length === 1 ? "" : "s"} skipped
                </summary>
                <ul>
                  {result.skipped.slice(0, 20).map((s) => (
                    <li key={s.row}>
                      Row {s.row}: {s.reason}
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <div className="btns" style={{ marginTop: 12 }}>
              <button type="button" className="btn" onClick={save}>
                Save to this browser
              </button>
              <button type="button" className="btn sec" onClick={() => setResult(null)}>
                Discard
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
