"use client";

import { Fragment, useEffect, useState } from "react";
import {
  commitPull,
  connect,
  forgetToken,
  loadLastSync,
  loadToken,
  missingFix,
  pullWarning,
  pushAll,
  readFromNotion,
  saveToken,
  type LastSync,
  type PullDone,
  type PullRead,
  type PushResult,
  type Step,
} from "@/lib/local/notion";
import type { Mode } from "@/lib/local/backup";
import type { Discovery } from "@/lib/notion/discover";
import { NotionError } from "@/lib/notion/client";
import { SLOT_TITLE, SYNC_SLOTS } from "@/lib/notion/contract";

/** Notion sync: a second copy of this browser's data, in the owner's own
 *  workspace.
 *
 *  It sits beside Your data rather than anywhere else because it answers the
 *  same question — "what happens when this browser forgets?" — and because the
 *  honest answer to that question is two things, not one: a file you keep, and
 *  a workspace that keeps itself. The file is complete; the workspace is
 *  queryable from a phone. The panel says which is which rather than implying
 *  one replaces the other.
 *
 *  An interaction island on purpose. The token, the data and the mapping all
 *  live in the browser, and the only server code in the whole feature is the
 *  proxy at /api/notion, which stores nothing and logs nothing.
 */
export default function NotionSync() {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState("");
  const [typing, setTyping] = useState("");
  const [editing, setEditing] = useState(false);
  const [lastSync, setLastSync] = useState<LastSync | null>(null);
  const [storageRefused, setStorageRefused] = useState(false);

  const [busy, setBusy] = useState<null | "check" | "push" | "pull">(null);
  const [step, setStep] = useState<Step | null>(null);
  const [holding, setHolding] = useState<string | null>(null);

  const [found, setFound] = useState<Discovery | null>(null);
  const [pushed, setPushed] = useState<PushResult | null>(null);
  const [plan, setPlan] = useState<PullRead | null>(null);
  const [applied, setApplied] = useState<PullDone | null>(null);
  const [error, setError] = useState<string | null>(null);

  // localStorage cannot be read while this renders on the server, so the panel
  // knows nothing until the browser has it.
  useEffect(() => {
    setToken(loadToken());
    setLastSync(loadLastSync());
    setReady(true);
  }, []);

  /** Clears the last run's answers. Pressing a second button while the first
   *  one's results are still on screen is how somebody reads a push report as
   *  a pull report. */
  function begin(what: "check" | "push" | "pull") {
    setBusy(what);
    setError(null);
    setStep(null);
    setHolding(null);
    setPushed(null);
    setApplied(null);
    if (what !== "pull") setPlan(null);
    if (what === "pull") setFound(null);
  }

  /** The pacer holding the line. Only a wait worth mentioning gets this far —
   *  the 350ms between calls does not — so anything here is a rate limit being
   *  waited out, and the sync will carry on by itself. */
  const waiting = (ms: number, why: "pace" | "limit") => {
    if (why !== "limit") return;
    setHolding(`Waiting out a rate limit — ${Math.ceil(ms / 1_000)}s. The sync carries on by itself.`);
  };

  function failed(e: unknown) {
    const said = e instanceof Error ? e.message : "That did not work, and gave no reason.";
    /* Notion answers a bad credential with "API token is invalid." and stops
     * there, which is true and tells you nothing about which of the three
     * likely mistakes you made. The first person to use this panel had the
     * site's own address in the box, put there by a browser filling in what it
     * took for a password — long enough and no spaces, so every bound this
     * app checks let it through and Notion's four words were all they got. */
    const is401 = e instanceof NotionError && e.status === 401;
    setError(
      is401
        ? `${said} Notion will not say why, so: the secret is the one on the integration's own ` +
            "page under Internal Integration Secret, it begins ntn_ (or secret_ on an older " +
            "integration), and it is not the page URL, the database URL or this app's address. " +
            "Press Replace and paste it again."
        : said,
    );
  }

  async function check() {
    begin("check");
    try {
      setFound(await connect(token, waiting));
    } catch (e) {
      failed(e);
    } finally {
      setBusy(null);
      setStep(null);
      setHolding(null);
    }
  }

  async function push() {
    begin("push");
    try {
      setPushed(await pushAll(token, setStep, waiting));
      setLastSync(loadLastSync());
    } catch (e) {
      failed(e);
    } finally {
      setBusy(null);
      setStep(null);
      setHolding(null);
    }
  }

  async function pull() {
    begin("pull");
    try {
      setPlan(await readFromNotion(token, setStep, waiting));
    } catch (e) {
      failed(e);
    } finally {
      setBusy(null);
      setStep(null);
      setHolding(null);
    }
  }

  /** The only thing in this panel that overwrites anything, so it says what it
   *  is about to overwrite, by name and by count, before it does it. */
  function commit(read: PullRead, mode: Mode) {
    try {
      if (mode === "replace") {
        const { overwritten, untouched } = pullWarning(read.plan);
        const message = [
          "Replace what is in this browser with what is in Notion?",
          "",
          "This overwrites:",
          ...overwritten.map((o) => `  • ${o}`),
          ...(untouched.length
            ? ["", `Left alone, because Notion holds nothing for them: ${untouched.join(", ")}.`]
            : []),
          "",
          "This cannot be undone. Download a backup under Your data first if you are not sure.",
        ].join("\n");
        if (!window.confirm(message)) return;
      }
      setApplied(commitPull(read.plan, mode));
      setLastSync(loadLastSync());
    } catch (e) {
      setError(
        `${e instanceof Error ? e.message : "This browser refused the write."} Nothing was changed.`,
      );
    }
  }

  function keep() {
    const trimmed = typing.trim();
    if (!trimmed) return;
    const complaint = notASecret(trimmed);
    if (complaint) {
      setError(complaint);
      return;
    }
    setError(null);
    if (!saveToken(trimmed)) {
      setStorageRefused(true);
      return;
    }
    setStorageRefused(false);
    setToken(trimmed);
    setTyping("");
    setEditing(false);
    setFound(null);
  }

  function drop() {
    if (!window.confirm("Forget the Notion token kept in this browser? Your data stays where it is, in Notion and here.")) {
      return;
    }
    forgetToken();
    setToken("");
    setTyping("");
    setEditing(false);
    setFound(null);
    setPushed(null);
    setPlan(null);
    setApplied(null);
  }

  const running = busy !== null;

  return (
    <section className="pane" style={{ marginTop: 20 }}>
      <header>
        <h2>Notion sync</h2>
        <span className="hint">your workspace, your token</span>
      </header>

      <div className="pad">
        <p className="fine">
          A second copy of everything above, in <b>your own</b> Notion workspace. Conviction still has
          no account and no server copy: the integration token is kept in this browser beside the
          data, this app&rsquo;s server passes each call through to Notion without storing or logging
          anything, and your records are turned into Notion rows here in the page — so the server
          never learns what a conviction is. It exists because Safari deletes local storage for a
          site you have not visited for seven days.
        </p>

        {!ready ? (
          <p className="fine" style={{ marginTop: 14 }}>
            Loading…
          </p>
        ) : (
          <>
            {/* ---------------------------------------------------- the token -- */}
            <div className="ns-key">
              {token && !editing ? (
                <>
                  <span className="ns-mask">{mask(token)}</span>
                  <button type="button" className="btn sec" onClick={() => setEditing(true)} disabled={running}>
                    Replace
                  </button>
                  <button type="button" className="btn gh" onClick={drop} disabled={running}>
                    Forget token
                  </button>
                </>
              ) : (
                <>
                  <input
                    type="password"
                    value={typing}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="ntn_… — your Notion internal integration secret"
                    aria-label="Notion integration secret"
                    onChange={(e) => setTyping(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") keep();
                    }}
                    disabled={running}
                  />
                  <button type="button" className="btn" onClick={keep} disabled={running || !typing.trim()}>
                    Keep in this browser
                  </button>
                  {token && (
                    <button
                      type="button"
                      className="btn gh"
                      onClick={() => {
                        setEditing(false);
                        setTyping("");
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </>
              )}
            </div>

            <p className="fine ns-note">
              Kept in this browser&rsquo;s local storage and sent nowhere but Notion, by way of this
              app&rsquo;s own proxy, which does not store it or write it to a log. It is the one thing
              here that is <b>not</b> in the file &ldquo;Download a backup&rdquo; writes, because a
              backup file carrying a live workspace credential is a file nobody should be mailing
              themselves. If you clear site data you will paste it again — that is all.
            </p>

            {storageRefused && (
              <p className="imp-err" role="alert">
                This browser refused to store the token, so it was not kept. Private windows and
                &ldquo;block all cookies&rdquo; both switch local storage off, and nothing in
                Conviction works without it.
              </p>
            )}

            {/* Open until there is a token, because until then it is the only
                thing on this panel anybody needs to read. */}
            <Setup open={!token} />

            {/* -------------------------------------------------- the actions -- */}
            {!token ? (
              <p className="fine ns-note">
                Paste the secret above to begin. Nothing is sent anywhere until you press a button.
              </p>
            ) : (
              <>
                <div className="btns ns-acts">
                  <button type="button" className="btn sec" onClick={check} disabled={running}>
                    {busy === "check" ? "Looking…" : "Connect / check"}
                  </button>
                  <button type="button" className="btn" onClick={push} disabled={running}>
                    {busy === "push" ? "Pushing…" : "Push to Notion"}
                  </button>
                  <button type="button" className="btn sec" onClick={pull} disabled={running}>
                    {busy === "pull" ? "Reading…" : "Pull from Notion"}
                  </button>
                </div>

                <p className="fine ns-note">
                  <b>Push</b> sends what is in this browser to Notion, updating the row that is
                  already there rather than adding a second one. It never deletes.{" "}
                  <b>Pull</b> reads Notion back, shows you what it found, and writes nothing until you
                  say so. A full sync paces itself to stay under Notion&rsquo;s three-a-second ceiling,
                  so a few hundred records takes a few minutes.
                </p>

                {lastSync && (
                  <p className="fine ns-note">
                    Last {lastSync.direction === "push" ? "pushed" : "pulled"} {when(lastSync.at)}.
                  </p>
                )}
              </>
            )}

            {/* ------------------------------------------------------ progress -- */}
            {running && (
              <div className="ns-prog" role="status" aria-live="polite">
                <p className="ns-step">{step ? step.what : "Starting…"}</p>
                {step && step.total > 0 && (
                  <>
                    <div className="ns-bar">
                      <i style={{ width: `${Math.round((step.done / Math.max(1, step.total)) * 100)}%` }} />
                    </div>
                    <p className="fine">
                      {step.done} of {step.total}
                    </p>
                  </>
                )}
                {holding && <p className="fine">{holding}</p>}
              </div>
            )}

            {error && (
              <p className="imp-err" role="alert">
                {error}
              </p>
            )}

            {found && <Databases found={found} />}
            {pushed && <Pushed result={pushed} />}
            {plan && !applied && (
              <Pulled read={plan} onCommit={(mode) => commit(plan, mode)} onDiscard={() => setPlan(null)} />
            )}
            {plan && applied && (
              <Applied
                read={plan}
                done={applied}
                onDone={() => {
                  setPlan(null);
                  setApplied(null);
                }}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- pieces ----- */

/** A sentence when the pasted value is plainly not a Notion secret, null when
 *  it is worth trying.
 *
 *  This exists because of a real failure, not a hypothetical one. A password
 *  field is a magnet for a browser's autofill, and the first person to set
 *  this up ended up with `site-dun-seven-95.vercel.app` in the box: long
 *  enough, no spaces, so it cleared every bound the route checks, went to
 *  Notion, and came back "API token is invalid." — four true words that point
 *  at nothing. Catching it here costs a round trip and explains itself.
 *
 *  The prefix check only *warns* through the URL branch; it never refuses a
 *  value for failing to start with `ntn_`. Notion has already renamed that
 *  prefix once, from `secret_`, and a field that hard-codes today's spelling
 *  starts rejecting valid secrets the next time they change it. A thing that
 *  is shaped like a web address is a different matter: that is never a
 *  credential, whatever Notion calls its tokens next year.
 */
function notASecret(value: string): string | null {
  if (value.startsWith("ntn_") || value.startsWith("secret_")) return null;

  const looksLikeUrl =
    /^[a-z][a-z0-9+.-]*:\/\//i.test(value) || /^[\w-]+(\.[\w-]+)+(\/|$)/.test(value);
  if (looksLikeUrl) {
    return (
      "That is a web address, not a Notion secret — nothing was saved and nothing was sent. " +
      "A browser filling in a password field is the usual cause. The secret is on the " +
      "integration's own page at notion.so/my-integrations, under Internal Integration Secret, " +
      "and it begins ntn_. It is not the page URL and not this app's address."
    );
  }

  if (value.length < 20) {
    return (
      "That is too short to be a Notion integration secret — nothing was saved. They are " +
      "around fifty characters and begin ntn_."
    );
  }

  return null;
}

/** Enough of the secret to recognise it, and not enough to use it. */
function mask(token: string): string {
  if (token.length <= 12) return "•".repeat(token.length);
  return `${token.slice(0, 4)}${"•".repeat(14)}${token.slice(-4)}`;
}

const when = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "at an unknown time"
    : d.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
};

/** For somebody who has never made a Notion integration. Four steps, needed
 *  once — so they are open while there is no token and foldable afterwards. */
function Setup({ open }: { open: boolean }) {
  return (
    <details className="fine ns-setup" open={open}>
      <summary>Setting this up for the first time</summary>
      <ol className="take">
        <li>
          In Notion, make a page called <b>Conviction — data</b> and put five databases in it, titled
          exactly: {SYNC_SLOTS.map((s) => SLOT_TITLE[s]).join(", ")}. The property names have to match
          too — this panel will tell you which one Notion does not recognise if they do not.
        </li>
        <li>
          Go to <code>notion.so/my-integrations</code>, press <b>New integration</b>, give it the
          Conviction — data page as its workspace, and allow it to read, update and insert content. An
          <i> internal</i> integration is the right kind; there is no OAuth here and nothing to approve.
        </li>
        <li>
          Copy its <b>Internal Integration Secret</b> and paste it above. It begins <code>ntn_</code>{" "}
          on a new integration and <code>secret_</code> on an older one.
        </li>
        <li>
          Back on the Conviction — data page, press <b>⋯ → Connections</b> and add the integration.
          This is the step everyone misses: Notion shows an integration nothing at all until a page is
          shared with it, and a database inside an unshared page is invisible to the API. Then press
          Connect / check above.
        </li>
      </ol>
      <p>
        The secret is a key to that workspace. Keep it to the one page: an integration added to your
        whole workspace can read all of it, and this app only ever asks for those five databases.
      </p>
    </details>
  );
}

/** What the search found, and what to do about what it did not. */
function Databases({ found }: { found: Discovery }) {
  const missing = found.slots.filter((s) => !s.id);

  return (
    <div className="counter ns-res">
      <p className="lbl">
        {found.slots.length - missing.length} of {found.slots.length} databases found, out of{" "}
        {found.searched} this integration can see
        {found.more ? " (and more than one search returns, so a miss below may be one it did not reach)" : ""}
      </p>

      <ul className="ns-db">
        {found.slots.map((slot) => (
          <li key={slot.slot} className={slot.id ? "ns-yes" : "ns-no"}>
            <span>{slot.title}</span>
            <span className="co">{slot.id ? "found" : "not shared with this integration"}</span>
          </li>
        ))}
      </ul>

      {missing.length > 0 && (
        <div role="alert">
          {missing.map((slot) => (
            <p className="imp-err" key={slot.slot}>
              {missingFix(slot.title, found.more)}
            </p>
          ))}
        </div>
      )}

      {found.ambiguous.length > 0 && (
        <p className="imp-err" role="alert">
          More than one database is called {found.ambiguous.map((t) => `"${t}"`).join(", ")}. The first
          one the search returned was taken, which may not be the one you meant — rename or unshare the
          other.
        </p>
      )}

      {missing.length === 0 && (
        <p className="fine" style={{ marginTop: 10 }}>
          All five. Push and Pull will work against these.
        </p>
      )}
    </div>
  );
}

/** What went up, slot by slot. Never a bare &ldquo;done&rdquo;. */
function Pushed({ result }: { result: PushResult }) {
  const wrote = result.slots.reduce((n, s) => n + s.created + s.updated, 0);

  return (
    <div className="counter ns-res">
      <p className="lbl">
        Pushed — {wrote} row{wrote === 1 ? "" : "s"} written
      </p>

      <dl className="dl ns-rows">
        {result.slots.map((slot) => (
          <Fragment key={slot.slot}>
            <dt>{slot.title}</dt>
            <dd>
              {slot.error ? (
                <span className="ns-bad">nothing written</span>
              ) : (
                `${slot.created} added, ${slot.updated} updated${slot.skipped ? `, ${slot.skipped} skipped` : ""}`
              )}
              {slot.strangers > 0 && (
                <span className="co">
                  {slot.strangers} row{slot.strangers === 1 ? "" : "s"} in Notion this browser has
                  nothing for — left alone, a push never deletes
                </span>
              )}
            </dd>
          </Fragment>
        ))}
      </dl>

      <Notes
        groups={[
          ...result.slots.map((s) => ({ label: s.title, error: s.error, notes: s.notes })),
          { label: "This browser", error: null, notes: result.notes },
        ]}
      />

      <p className="fine" style={{ marginTop: 10 }}>
        A conviction&rsquo;s answers share one 2,000-character Notion column between them, so long
        prose is cut to fit and the note above says which. The file under Your data is still the only
        complete copy.
      </p>
    </div>
  );
}

/** What Notion holds, against what is here, before anything is written. */
function Pulled({
  read,
  onCommit,
  onDiscard,
}: {
  read: PullRead;
  onCommit: (mode: Mode) => void;
  onDiscard: () => void;
}) {
  return (
    <div className="counter ns-res">
      <p className="lbl">Read from Notion · nothing has been written to this browser yet</p>

      <dl className="dl ns-rows">
        {read.slots.map((slot) => {
          const row = read.plan.slots.find((s) => s.slot === slot.slot);
          return (
            <Fragment key={slot.slot}>
              <dt>{slot.title}</dt>
              <dd>
                {slot.error ? (
                  <span className="ns-bad">not read</span>
                ) : row ? (
                  row.incoming
                ) : (
                  <span className="ns-bad">nothing to restore</span>
                )}
                <span className="co">
                  {slot.rows} row{slot.rows === 1 ? "" : "s"} in Notion
                  {row ? ` · here now: ${row.here}` : " · this browser is left alone"}
                </span>
              </dd>
            </Fragment>
          );
        })}
      </dl>

      <Notes
        groups={[
          ...read.slots.map((s) => ({ label: s.title, error: s.error, notes: s.notes })),
          { label: "Checking what came back", error: null, notes: read.notes },
        ]}
      />

      {read.plan.slots.length === 0 ? (
        <p className="fine" style={{ marginTop: 12 }}>
          Nothing came back that could be written, so there is nothing to restore. The notes above say
          why for each database.
        </p>
      ) : (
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
            <b>Replace</b> overwrites the sections listed above and asks first. <b>Merge</b> adds the
            records whose ids are not here yet and keeps everything else, so it deletes nothing — but
            it cannot combine two books, and it keeps the one already here.
          </p>
        </>
      )}
    </div>
  );
}

function Applied({ read, done, onDone }: { read: PullRead; done: PullDone; onDone: () => void }) {
  return (
    <div className="counter ns-res">
      <p className="lbl">{done.mode === "replace" ? "Replaced from Notion" : "Merged from Notion"}</p>
      <ul className="take">
        {done.result.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {done.result.failed.length > 0 && (
        <div role="alert">
          {done.result.failed.map((f) => (
            <p className="imp-err" key={f}>
              {f}
            </p>
          ))}
        </div>
      )}
      {done.result.lines.length === 0 && done.result.failed.length === 0 && (
        <p className="fine">Nothing in that pull was something this build stores, so nothing changed.</p>
      )}
      <Notes
        groups={read.slots.map((s) => ({ label: s.title, error: s.error, notes: s.notes }))}
      />
      <p className="fine" style={{ marginTop: 10 }}>
        The pages have already re-read it — no reload needed.{" "}
        <button type="button" className="lnk" onClick={onDone}>
          Done
        </button>
      </p>
    </div>
  );
}

/** Every failure and every repair, grouped by the database it came from.
 *
 *  Folded away because a clean sync has none and a messy one has forty, but
 *  never summarised to a count alone: the whole point of a sync you can trust
 *  is being able to find out what it did to one particular record.
 */
function Notes({ groups }: { groups: { label: string; error: string | null; notes: string[] }[] }) {
  const loud = groups.filter((g) => g.error);
  const quiet = groups.filter((g) => g.notes.length > 0);
  const total = quiet.reduce((n, g) => n + g.notes.length, 0);

  if (loud.length === 0 && total === 0) return null;

  return (
    <>
      {loud.length > 0 && (
        <div role="alert">
          {loud.map((g) => (
            <p className="imp-err" key={g.label}>
              <b>{g.label}:</b> {g.error}
            </p>
          ))}
        </div>
      )}

      {total > 0 && (
        <details className="fine" style={{ marginTop: 12 }}>
          <summary>
            {total} thing{total === 1 ? "" : "s"} to know about — cut, skipped or repaired
          </summary>
          {quiet.map((g) => (
            <div key={g.label} className="ns-group">
              <p className="lbl">{g.label}</p>
              <ul className="take">
                {g.notes.slice(0, 40).map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
                {g.notes.length > 40 && <li>…and {g.notes.length - 40} more.</li>}
              </ul>
            </div>
          ))}
        </details>
      )}
    </>
  );
}
