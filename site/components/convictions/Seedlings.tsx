"use client";

import { useEffect, useState } from "react";

interface Seed {
  id: string;
  idea: string;
  firmWhen: string;
  promoted: boolean;
}

const KEY = "conviction-seedlings";

const STARTERS: Seed[] = [
  {
    id: "s1",
    idea: "Memory, not compute, is the next AI bottleneck",
    firmWhen: "HBM supply stays sold out through 2027 and two more vendors confirm pricing power.",
    promoted: false,
  },
  {
    id: "s2",
    idea: "Grid equipment lead times keep widening",
    firmWhen: "Transformer and switchgear backlogs rise for two more quarters.",
    promoted: false,
  },
];

/** Draft ideas that are not yet convictions. A seedling has no score and no
 *  positions behind it; it carries the one question that would make it firm.
 *  Promoting marks it as ready to be written up as a full conviction. Kept in
 *  this browser only. */
export default function Seedlings() {
  const [seeds, setSeeds] = useState<Seed[]>(STARTERS);
  const [idea, setIdea] = useState("");
  const [firmWhen, setFirmWhen] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setSeeds(JSON.parse(raw) as Seed[]);
    } catch {
      // Ignore unreadable storage and keep the starters.
    }
  }, []);

  function save(next: Seed[]) {
    setSeeds(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage blocked.
    }
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!idea.trim()) return;
    save([...seeds, { id: `s${Date.now()}`, idea: idea.trim(), firmWhen: firmWhen.trim(), promoted: false }]);
    setIdea("");
    setFirmWhen("");
  }

  return (
    <div className="seedlings">
      <h3 className="sh">Seedlings</h3>
      <p className="fine">Half-formed ideas. Not scored, no positions behind them.</p>
      {seeds.map((s) => (
        <div className="seed" key={s.id}>
          <div className="t">{s.idea}</div>
          {s.firmWhen && (
            <div className="fine">
              <b>Firm when:</b> {s.firmWhen}
            </div>
          )}
          <div className="seed-actions">
            {s.promoted ? (
              <span className="fine">Ready to write up as a conviction</span>
            ) : (
              <button type="button" className="btn gh" onClick={() => save(seeds.map((x) => (x.id === s.id ? { ...x, promoted: true } : x)))}>
                Promote
              </button>
            )}
            <button type="button" className="btn gh" onClick={() => save(seeds.filter((x) => x.id !== s.id))}>
              Drop
            </button>
          </div>
        </div>
      ))}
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
