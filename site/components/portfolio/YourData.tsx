"use client";

import { Fragment, useEffect, useState } from "react";
import { CATEGORIES_EVENT } from "@/lib/local/categories";
import { CONVICTIONS_EVENT } from "@/lib/local/convictions";
import { HOLDINGS_EVENT } from "@/lib/local/holdings";
import {
  SLOT_ORDER,
  apply,
  backupName,
  download,
  gather,
  parseExport,
  replaceWarning,
  slotKey,
  slotLabel,
  type ApplyResult,
  type ImportPlan,
  type Mode,
  type SlotLine,
} from "@/lib/local/backup";

/** Anything bigger than this is not a backup of this app, and reading it into
 *  a string would be the expensive way to find that out. */
const MAX_FILE_BYTES = 8_000_000;

type Store =
  | { kind: "loading" }
  | { kind: "blocked"; message: string }
  | { kind: "ready"; present: SlotLine[]; unreadable: SlotLine[] };

type Restore =
  | { kind: "none" }
  | { kind: "reading" }
  | { kind: "error"; message: string }
  | { kind: "plan"; plan: ImportPlan; name: string | null }
  | { kind: "done"; result: ApplyResult; mode: Mode };

const when = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
};

/** Your data: what this browser is keeping, out to a file and back.
 *
 *  It sits at the foot of the Portfolio page rather than in a settings screen
 *  of its own, for two reasons. The nav is a deliberate five, and a sixth item
 *  for a backup button would not earn its place. And this is where someone
 *  already comes to put a book *in*, so it is where they will look for how to
 *  get one out.
 *
 *  The order on screen is the order of the questions: what is stored and where,
 *  then take a copy, then put one back. Nothing here makes a network request —
 *  an export is a Blob and an object URL, an import is a FileReader, and the
 *  whole point of the local-only design is that neither needs a server.
 */
export default function YourData() {
  const [store, setStore] = useState<Store>({ kind: "loading" });
  const [restore, setRestore] = useState<Restore>({ kind: "none" });
  const [over, setOver] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // localStorage cannot be read on the server, so the inventory is empty until
  // the browser has it; and it has to re-read on every event the three modules
  // fire, including the ones this component's own import fires.
  useEffect(() => {
    const read = () => {
      try {
        const { present, unreadable } = gather();
        setStore({ kind: "ready", present, unreadable });
      } catch (e) {
        setStore({
          kind: "blocked",
          message:
            e instanceof Error
              ? e.message
              : "This browser blocked local storage, so there is nothing here to read.",
        });
      }
    };
    read();
    for (const event of [CONVICTIONS_EVENT, HOLDINGS_EVENT, CATEGORIES_EVENT, "storage"]) {
      window.addEventListener(event, read);
    }
    return () => {
      for (const event of [CONVICTIONS_EVENT, HOLDINGS_EVENT, CATEGORIES_EVENT, "storage"]) {
        window.removeEventListener(event, read);
      }
    };
  }, []);

  function save() {
    setSaveError(null);
    setSaved(null);
    try {
      const { file } = gather();
      const name = backupName();
      download(file, name);
      setSaved(name);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "The backup could not be written.");
    }
  }

  async function take(file: File | undefined) {
    if (!file) return;
    setSaved(null);
    if (file.size > MAX_FILE_BYTES) {
      setRestore({
        kind: "error",
        message: `"${file.name.slice(0, 80)}" is ${(file.size / 1_000_000).toFixed(1)} MB, which is far larger than a backup of this app. Nothing was changed.`,
      });
      return;
    }
    setRestore({ kind: "reading" });
    try {
      const text = await file.text();
      // Parsing writes nothing: this is the preview, and the storage is only
      // touched when a button below says so.
      setRestore({ kind: "plan", plan: parseExport(text, file.name), name: file.name });
    } catch (e) {
      setRestore({
        kind: "error",
        message: e instanceof Error ? e.message : "That file could not be read. Nothing was changed.",
      });
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    await take(e.target.files?.[0]);
    // Cleared so that choosing the same file twice still fires a change.
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setOver(false);
    void take(e.dataTransfer.files?.[0]);
  }

  /** The only thing on this page that destroys anything, so it says exactly
   *  what it is about to overwrite and what it will not touch, by name and by
   *  count, before it does it. */
  function commit(plan: ImportPlan, mode: Mode) {
    try {
      if (mode === "replace") {
        const { overwritten, untouched } = replaceWarning(plan);
        const message = [
          "Replace what is in this browser with what is in this file?",
          "",
          "This overwrites:",
          ...overwritten.map((o) => `  • ${o}`),
          ...(untouched.length
            ? ["", `Left alone, because the file says nothing about them: ${untouched.join(", ")}.`]
            : []),
          "",
          "This cannot be undone. Download a backup first if you are not sure.",
        ].join("\n");
        if (!window.confirm(message)) return;
      }
      setRestore({ kind: "done", result: apply(plan, mode), mode });
    } catch (e) {
      // A browser that refuses storage outright throws on the read, before any
      // write: say so rather than leaving a pressed button and no answer.
      setRestore({
        kind: "error",
        message: `${e instanceof Error ? e.message : "This browser refused the restore."} Nothing was changed.`,
      });
    }
  }

  const rows = SLOT_ORDER.map((slot) => {
    const present = store.kind === "ready" ? store.present.find((p) => p.slot === slot) : undefined;
    const bad = store.kind === "ready" ? store.unreadable.find((u) => u.slot === slot) : undefined;
    return {
      slot,
      label: slotLabel(slot),
      key: slotKey(slot),
      detail: present
        ? present.detail
        : bad
          ? `${bad.detail} — left out of the backup`
          : "nothing saved",
    };
  });

  const anything = store.kind === "ready" && store.present.length > 0;

  return (
    <section className="pane" style={{ marginTop: 20 }}>
      <header>
        <h2>Your data</h2>
        <span className="hint">this browser only</span>
      </header>

      <div className="pad">
        <p className="fine">
          Conviction has no account and no server copy. Your convictions, your book and the
          categories you watch are written to this browser&rsquo;s local storage and nowhere else,
          which is why the holdings never cross the network — and why clearing site data for this
          site deletes them for good. One file is the whole backup, and it is written here, not
          uploaded.
        </p>

        {store.kind === "loading" && (
          <p className="fine" style={{ marginTop: 14 }}>
            Loading…
          </p>
        )}

        {store.kind === "blocked" && (
          <p className="imp-err" role="alert">
            {store.message} Nothing can be backed up or restored until local storage is allowed for
            this site — private windows and &ldquo;block all cookies&rdquo; both switch it off.
          </p>
        )}

        {store.kind === "ready" && (
          <>
            <dl className="dl" style={{ marginTop: 16 }}>
              {rows.map((r) => (
                <Fragment key={r.slot}>
                  <dt>{r.label}</dt>
                  <dd>
                    {r.detail}
                    <span className="co m">{r.key}</span>
                  </dd>
                </Fragment>
              ))}
            </dl>

            <p className="fine" style={{ marginTop: 14 }}>
              The theme and the hide-amounts switch are also kept here, but they are display
              preferences rather than your data, so the backup leaves them out.
            </p>

            {anything ? (
              <>
                <div className="btns" style={{ marginTop: 14 }}>
                  <button type="button" className="btn" onClick={save}>
                    Download a backup
                  </button>
                  <span className="fine">
                    One JSON file, <code>{backupName()}</code>
                  </span>
                </div>
                {saved && (
                  <p className="fine" style={{ marginTop: 10, color: "var(--ink2)" }}>
                    Written to your downloads as <code>{saved}</code>. Keep it somewhere that is not
                    this laptop; it is the only copy of your convictions that exists.
                  </p>
                )}
              </>
            ) : store.unreadable.length > 0 ? (
              <p className="fine" style={{ marginTop: 14 }}>
                Everything saved under this site is in a shape this build cannot read, listed above,
                so there is nothing it can honestly write into a backup.
              </p>
            ) : (
              <p className="fine" style={{ marginTop: 14 }}>
                Nothing is saved in this browser yet, so there is nothing to back up. Import a book
                above, or write a conviction, and a backup will have something in it.
              </p>
            )}

            {saveError && (
              <p className="imp-err" role="alert">
                {saveError}
              </p>
            )}
          </>
        )}

        <div className="imp-preview">
          <p className="lbl">Restore from a backup</p>

          <label
            className={`imp-drop${over ? " over" : ""}`}
            style={{ marginTop: 10 }}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={onDrop}
          >
            <span>
              Drop a backup file here or <span className="imp-pick">choose a file</span>
            </span>
            <input
              type="file"
              accept="application/json,.json"
              className="sr"
              onChange={onFile}
              disabled={restore.kind === "reading"}
            />
          </label>

          <p className="fine" style={{ marginTop: 10 }}>
            A file this page wrote. It is read in this browser and checked in full before anything
            is written, so a file that is not a backup of this app changes nothing.
          </p>

          {restore.kind === "reading" && <p className="fine">Reading…</p>}

          {restore.kind === "error" && (
            <p className="imp-err" role="alert">
              {restore.message}
            </p>
          )}

          {restore.kind === "plan" && (
            <Preview
              plan={restore.plan}
              name={restore.name}
              onCommit={(mode) => commit(restore.plan, mode)}
              onDiscard={() => setRestore({ kind: "none" })}
            />
          )}

          {restore.kind === "done" && (
            <div className="counter" style={{ marginTop: 14 }}>
              <p className="lbl">{restore.mode === "replace" ? "Replaced" : "Merged"}</p>
              <ul className="take">
                {restore.result.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {restore.result.failed.length > 0 && (
                <div role="alert">
                  {restore.result.failed.map((f) => (
                    <p className="imp-err" key={f}>
                      {f}
                    </p>
                  ))}
                </div>
              )}
              {restore.result.lines.length === 0 && restore.result.failed.length === 0 && (
                <p className="fine">That file held nothing this build stores, so nothing changed.</p>
              )}
              <p className="fine" style={{ marginTop: 10 }}>
                The pages have already re-read it — no reload needed.{" "}
                <button type="button" className="lnk" onClick={() => setRestore({ kind: "none" })}>
                  Done
                </button>
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** What is in the file, against what is here, before anything is written. */
function Preview({
  plan,
  name,
  onCommit,
  onDiscard,
}: {
  plan: ImportPlan;
  name: string | null;
  onCommit: (mode: Mode) => void;
  onDiscard: () => void;
}) {
  const stamp = plan.exportedAt ? when(plan.exportedAt) : null;

  return (
    <div className="counter" style={{ marginTop: 14 }}>
      <p className="lbl">
        {name ? <code>{name.slice(0, 80)}</code> : "That file"}
        {stamp ? ` · exported ${stamp}` : ""} · format version {plan.version}
      </p>

      {plan.slots.length === 0 ? (
        <p className="fine" style={{ marginTop: 8 }}>
          It is a Conviction backup, but an empty one: there is nothing in it to restore.
        </p>
      ) : (
        <dl className="dl" style={{ marginTop: 10 }}>
          {plan.slots.map((s) => (
            <Fragment key={s.slot}>
              <dt>{s.label}</dt>
              <dd>
                {s.incoming}
                <span className="co">here now: {s.here}</span>
              </dd>
            </Fragment>
          ))}
        </dl>
      )}

      {plan.notes.length > 0 && (
        <details className="fine" style={{ marginTop: 12 }}>
          <summary>
            {plan.notes.length} thing{plan.notes.length === 1 ? "" : "s"} in this file had to be
            dropped or repaired
          </summary>
          <ul className="take">
            {plan.notes.slice(0, 40).map((n, i) => (
              <li key={i}>{n}</li>
            ))}
            {plan.notes.length > 40 && <li>…and {plan.notes.length - 40} more.</li>}
          </ul>
        </details>
      )}

      {plan.ignored.length > 0 && (
        <p className="fine" style={{ marginTop: 10 }}>
          Ignored, because this build does not know what they are: {plan.ignored.join(", ")}.
        </p>
      )}

      {plan.slots.length > 0 && (
        <>
          <div className="btns" style={{ marginTop: 14 }}>
            <button type="button" className="btn" onClick={() => onCommit("replace")}>
              Replace what is here
            </button>
            <button type="button" className="btn sec" onClick={() => onCommit("merge")}>
              Merge into what is here
            </button>
            <button type="button" className="btn gh" onClick={onDiscard}>
              Discard
            </button>
          </div>
          <p className="fine" style={{ marginTop: 10 }}>
            <b>Replace</b> overwrites the sections listed above and asks first; the sections this
            file says nothing about are left as they are. <b>Merge</b> adds the convictions,
            seedlings and categories whose ids are not here yet and keeps everything else, so it
            deletes nothing — but it cannot combine two books, and it keeps the one already here.
          </p>
        </>
      )}
    </div>
  );
}
