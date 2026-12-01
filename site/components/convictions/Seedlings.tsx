"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CONVICTIONS_EVENT,
  STARTER_SEEDS,
  loadConvictions,
  loadSeeds,
  saveSeeds,
  type Seed,
} from "@/lib/local/convictions";

/** Draft ideas that are not yet convictions. A seedling has no score and no
 *  positions behind it; it carries the one question that would make it firm.
 *  Promote opens the new-conviction flow prefilled from it; once that is
 *  saved, the seedling links to what it became. Kept in this browser only. */
export default function Seedlings() {
  const [seeds, setSeeds] = useState<Seed[]>(STARTER_SEEDS);
  const [live, setLive] = useState<Set<string>>(new Set());
  const [idea, setIdea] = useState("");
  const [firmWhen, setFirmWhen] = useState("");

  useEffect(() => {
    const read = () => {
      setSeeds(loadSeeds());
      setLive(new Set(loadConvictions().map((c) => c.id)));
    };
    read();
    window.addEventListener(CONVICTIONS_EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(CONVICTIONS_EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);

  function save(next: Seed[]) {
    setSeeds(next);
    try {
      saveSeeds(next);
    } catch {
      // Storage blocked: kept for this view only.
    }
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!idea.trim()) return;
    save([...seeds, { id: `s${Date.now()}`, idea: idea.trim(), firmWhen: firmWhen.trim() }]);
    setIdea("");
    setFirmWhen("");
  }

  return (
    <div className="seedlings">
      <h3 className="sh">Seedlings</h3>
      <p className="fine">Half-formed ideas. Not scored, no positions behind them.</p>
      {seeds.map((s) => {
        const became = s.promotedTo && live.has(s.promotedTo) ? s.promotedTo : null;
        return (
          <div className="seed" key={s.id}>
            <div className="t">{s.idea}</div>
            {s.firmWhen && (
              <div className="fine">
                <b>Firm when:</b> {s.firmWhen}
              </div>
            )}
            <div className="seed-actions">
              {became ? (
                <Link className="btn gh" href={`/convictions/yours?id=${became}`}>
                  Promoted: open conviction
                </Link>
              ) : (
                <Link className="btn gh" href={`/convictions/new?seedling=${encodeURIComponent(s.id)}`}>
                  Promote
                </Link>
              )}
              <button type="button" className="btn gh" onClick={() => save(seeds.filter((x) => x.id !== s.id))}>
                Drop
              </button>
            </div>
          </div>
        );
      })}
      <form onSubmit={add} className="seed-form">
        <label className="sr" htmlFor="seed-idea">New seedling</label>
        <input id="seed-idea" value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="A half-formed idea" />
        <label className="sr" htmlFor="seed-firm">What would make this firm?</label>
        <input id="seed-firm" value={firmWhen} onChange={(e) => setFirmWhen(e.target.value)} placeholder="What would make this firm?" />
        <button type="submit" className="btn gh">Save as seedling</button>
      </form>
    </div>
  );
}
