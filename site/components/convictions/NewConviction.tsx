"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { book } from "@/lib/data";
import { addConviction, parseTickers, seedById, shortFrom, type Seed } from "@/lib/local/convictions";
import { heldTickers } from "@/lib/local/holdings";

const PLACEHOLDER = "Power and cooling, not silicon, will limit AI compute by 2027.";

/** Which follow-up a seedling's "what would make this firm?" answers: the one
 *  asking what shows up if you are right. */
const FIRM_WHEN_QUESTION = 3;

/** Writing a conviction down is the easy half. The five follow-ups are the
 *  product: they force the belief into something with a date, a mechanism and a
 *  condition that would kill it, which is what the rest of the interface then
 *  scores positions against.
 *
 *  Saved to this browser. Arriving from a seedling's Promote prefills the
 *  sentence and the matching follow-up, and links the two once saved. */
export default function NewConviction({ seedlingId }: { seedlingId?: string }) {
  const questions = book.pressureTestQuestions;
  const router = useRouter();
  const [seed, setSeed] = useState<Seed | null>(null);
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState(false);
  const [answers, setAnswers] = useState<string[]>(() => questions.map(() => ""));
  const [short, setShort] = useState("");
  const [score, setScore] = useState(6);
  const [held, setHeld] = useState<string[]>([]);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [extra, setExtra] = useState("");
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setHeld(heldTickers());
    if (!seedlingId) return;
    const s = seedById(seedlingId);
    setSeed(s);
    if (s) {
      setDraft(s.idea);
      if (s.firmWhen) {
        setAnswers((prev) => prev.map((a, i) => (i === FIRM_WHEN_QUESTION ? s.firmWhen : a)));
      }
    }
  }, [seedlingId]);

  // Below the two-column breakpoint this form sits under the exposure map and
  // the conviction list, about 2000px down at 390px wide. Arriving from
  // Promote, bring it into view once the prefill has rendered. The frame wait
  // lets the router's own scroll-to-top finish first. Only when it is not
  // already on screen, so wide layouts do not jump.
  useEffect(() => {
    if (!seedlingId) return;
    const id = requestAnimationFrame(() => {
      const el = formRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      if (top >= 0 && top < window.innerHeight * 0.6) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    });
    return () => cancelAnimationFrame(id);
  }, [seedlingId, seed]);

  const answered = answers.filter((a) => a.trim().length > 0).length;

  function save() {
    setError(null);
    const tickers = [...new Set([...picked, ...parseTickers(extra)])];
    try {
      const saved = addConviction({
        title: draft.trim(),
        short: short.trim() || shortFrom(draft.trim()),
        score,
        answers,
        tickers,
        fromSeedling: seed?.id ?? null,
      });
      router.push(`/convictions/yours?id=${saved.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    }
  }

  return (
    <section className="pane nc" ref={formRef}>
      <header>
        <h2>New conviction</h2>
        <span className="hint">
          {asked ? `${answered} of ${questions.length} answered` : "one sentence to start"}
        </span>
      </header>

      {asked && (
        <div className="prog" aria-hidden="true">
          <i style={{ width: `${(answered / questions.length) * 100}%` }} />
        </div>
      )}

      {seedlingId && (
        <div className="pad-b nc-from">
          {seed ? (
            <p className="fine">
              <span className="pill">seedling</span> Promoting &ldquo;{seed.idea}&rdquo;. Its
              &ldquo;firm when&rdquo; is filled in as follow-up {FIRM_WHEN_QUESTION + 1}.
            </p>
          ) : (
            <p className="fine">That seedling is not in this browser any more. Starting blank.</p>
          )}
        </div>
      )}

      {!asked ? (
        <div className="pad">
          <p className="sub" style={{ marginBottom: 12 }}>
            Say it the way you would out loud. The five follow-ups are where it gets sharp enough to
            trade.
          </p>
          <label className="sr" htmlFor="draft">
            Your conviction
          </label>
          <textarea
            id="draft"
            rows={3}
            value={draft}
            placeholder={PLACEHOLDER}
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className="btns" style={{ marginTop: 12 }}>
            <button
              className="btn"
              type="button"
              onClick={() => {
                setDraft((d) => (d.trim() ? d.trim() : PLACEHOLDER));
                setAsked(true);
              }}
            >
              Pressure test it
            </button>
            <Link className="btn sec" href="/convictions">
              Cancel
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="pad">
            <p className="lbl" style={{ marginBottom: 6 }}>
              Your words
            </p>
            <p className="sub">&ldquo;{draft}&rdquo;</p>
          </div>

          {questions.map((question, i) => (
            <div className="q" key={question}>
              <div className="qn">
                {i + 1} of {questions.length}
              </div>
              <label className="qt" htmlFor={`q${i}`}>
                {question}
              </label>
              <textarea
                id={`q${i}`}
                rows={2}
                placeholder="Answer"
                value={answers[i]}
                onChange={(e) =>
                  setAnswers((prev) => prev.map((a, k) => (k === i ? e.target.value : a)))
                }
              />
            </div>
          ))}

          <div className="q">
            <label className="qt" htmlFor="nc-short">
              Short name
            </label>
            <input
              id="nc-short"
              type="text"
              value={short}
              placeholder={shortFrom(draft)}
              onChange={(e) => setShort(e.target.value)}
            />
          </div>

          <div className="q">
            <label className="qt" htmlFor="nc-score">
              How sure are you? {score} of 10
            </label>
            <input
              id="nc-score"
              type="range"
              min={1}
              max={10}
              value={score}
              onChange={(e) => setScore(Number(e.target.value))}
              className="nc-range"
            />
          </div>

          <div className="q">
            <p className="qt">Which tickers express it?</p>
            {held.length > 0 ? (
              <div className="nc-tickers" role="group" aria-label="Imported holdings">
                {held.map((t) => (
                  <label key={t} className="nc-tk">
                    <input
                      type="checkbox"
                      checked={picked.has(t)}
                      onChange={(e) =>
                        setPicked((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(t);
                          else next.delete(t);
                          return next;
                        })
                      }
                    />
                    <span className="tk">{t}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="fine" style={{ marginBottom: 8 }}>
                No holdings imported in this browser. <Link href="/portfolio">Import them</Link> to
                pick from your book, or type tickers below.
              </p>
            )}
            <label className="sr" htmlFor="nc-extra">
              Other tickers
            </label>
            <input
              id="nc-extra"
              type="text"
              value={extra}
              placeholder="Other tickers, comma separated (need not be held)"
              onChange={(e) => setExtra(e.target.value)}
              style={{ marginTop: 8 }}
            />
          </div>

          <div className="pad-b" style={{ borderTop: "1px solid var(--line)" }}>
            {error && (
              <p className="imp-err" role="alert">
                {error}
              </p>
            )}
            <div className="btns">
              <button className="btn" type="button" onClick={save} disabled={!draft.trim()}>
                Save conviction
              </button>
              <button className="btn sec" type="button" onClick={() => setAsked(false)}>
                Back
              </button>
              <Link className="btn sec" href="/convictions">
                Discard
              </Link>
            </div>
            <p className="fine" style={{ marginTop: 10 }}>
              Saved in this browser only. Nothing is sent to the server.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
