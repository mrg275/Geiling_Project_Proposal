"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addConviction, parseTickers, seedById, shortFrom, type Seed } from "@/lib/local/convictions";
import { heldTickers } from "@/lib/local/holdings";

interface Probe {
  label: string;
  question: string;
}

const PLACEHOLDER = "Power and cooling, not silicon, will limit AI compute by 2027.";

/** The standard five, used when no model is configured and offered as a choice
 *  beside the generated set. Kept in step with STANDARD in lib/ai/pressure.ts. */
const STANDARD: Probe[] = [
  {
    label: "Horizon",
    question:
      "Over what period does this have to be true for you to be right — 12 months, three years, or a decade? Name the date you would check.",
  },
  { label: "Who pays", question: "Who pays, and out of which budget? New spend, or cannibalised seats and headcount?" },
  {
    label: "Who keeps the margin",
    question:
      "Which layer keeps the margin: the labs, the hyperscalers, the application layer, or the silicon?",
  },
  {
    label: "If right, shows up as",
    question:
      "If you are right, what shows up in the next two earnings cycles? Name a number you would expect to see.",
  },
  {
    label: "Falsified by",
    question:
      "What single piece of evidence would make you sell? Make it specific enough that you would actually notice it.",
  },
];

/** Which of the standard five a seedling's "what would make this firm?"
 *  answers. Only meaningful for that fixed set: a generated question at index
 *  3 is about whatever this particular claim's third weak joint turned out to
 *  be, so prefilling it there would put the answer under the wrong question. */
const FIRM_WHEN_QUESTION = 3;

/** Writing a conviction down is the easy half. The five follow-ups are the
 *  product: they force the belief into something with a date, a mechanism and a
 *  condition that would kill it, which is what the rest of the interface then
 *  scores positions against.
 *
 *  The questions are written against the sentence rather than drawn from a
 *  fixed list, because a general question cannot find the weak joint in a
 *  particular claim. The sentence is the only thing that leaves the browser;
 *  the answers, the holdings and the position sizes do not, and the form says
 *  so where the button is.
 *
 *  Saved to this browser. Arriving from a seedling's Promote prefills the
 *  sentence, and the matching follow-up when the standard set is in use, and
 *  links the two once saved. */
export default function NewConviction({ seedlingId }: { seedlingId?: string }) {
  const router = useRouter();
  const [seed, setSeed] = useState<Seed | null>(null);
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState(false);
  const [questions, setQuestions] = useState<Probe[]>(STANDARD);
  const [challenge, setChallenge] = useState<string>("");
  const [generated, setGenerated] = useState(false);
  const [writing, setWriting] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<string[]>(() => STANDARD.map(() => ""));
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

  /** Write the questions against this sentence, then open the form.
   *
   *  A failure here is not fatal and must not be silent: the standard five
   *  still work, so the form opens on those with the reason printed above
   *  them. Losing the argument is worse than losing the generation. */
  async function openQuestions() {
    const claim = draft.trim() || PLACEHOLDER;
    setDraft(claim);
    setWriting(true);
    setAskError(null);
    try {
      const res = await fetch("/api/ai/pressure", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ claim }),
      });
      const body = (await res.json()) as {
        result?: { challenge: string; questions: Probe[] };
        error?: string;
      };
      if (!res.ok || !body.result) throw new Error(body.error ?? `Failed (${res.status}).`);
      setQuestions(body.result.questions);
      setChallenge(body.result.challenge);
      setGenerated(true);
      setAnswers(body.result.questions.map(() => ""));
    } catch (e: unknown) {
      setQuestions(STANDARD);
      setChallenge("");
      setGenerated(false);
      setAnswers((prev) => {
        const next = STANDARD.map((_, i) => prev[i] ?? "");
        if (seed?.firmWhen) next[FIRM_WHEN_QUESTION] = seed.firmWhen;
        return next;
      });
      setAskError(
        (e instanceof Error ? e.message : "The questions could not be written.") +
          " Using the standard five instead.",
      );
    } finally {
      setWriting(false);
      setAsked(true);
    }
  }

  /** Swap between the written questions and the standard five without
   *  spending again: both sets are already in hand. */
  function useStandard() {
    setQuestions(STANDARD);
    setChallenge("");
    setGenerated(false);
    setAskError(null);
    setAnswers((prev) => {
      const next = STANDARD.map((_, i) => prev[i] ?? "");
      if (seed?.firmWhen && !next[FIRM_WHEN_QUESTION]) next[FIRM_WHEN_QUESTION] = seed.firmWhen;
      return next;
    });
  }

  function save() {
    setError(null);
    const tickers = [...new Set([...picked, ...parseTickers(extra)])];
    try {
      const saved = addConviction({
        title: draft.trim(),
        short: short.trim() || shortFrom(draft.trim()),
        score,
        answers,
        asked: questions,
        challenge: challenge || undefined,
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
          {asked ? `${answered} of ${questions.length}` : ""}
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
              <span className="pill">seedling</span> &ldquo;{seed.idea}&rdquo;
            </p>
          ) : (
            <p className="fine">Seedling not found. Starting blank.</p>
          )}
        </div>
      )}

      {!asked ? (
        <div className="pad">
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
            <button className="btn" type="button" disabled={writing} onClick={() => void openQuestions()}>
              {writing ? "Writing the questions…" : "Pressure test it"}
            </button>
            <Link className="btn sec" href="/convictions">
              Cancel
            </Link>
          </div>
          <p className="fine" style={{ marginTop: 10 }}>
            {writing
              ? "Reading the claim and looking for the weak joint."
              : "This sentence is sent to the model, which writes five questions against it and the strongest case the other way. Your answers, holdings and position sizes are not sent — they stay in this browser."}
          </p>
        </div>
      ) : (
        <>
          <div className="pad">
            <p className="lbl" style={{ marginBottom: 6 }}>
              Your words
            </p>
            <p className="sub">&ldquo;{draft}&rdquo;</p>

            {askError && (
              <p className="fine" role="alert" style={{ marginTop: 10 }}>
                {askError}
              </p>
            )}

            {generated && challenge && (
              <div className="counter">
                <p className="lbl">The case against</p>
                <p>{challenge}</p>
              </div>
            )}

            <p className="fine" style={{ marginTop: 10 }}>
              {generated ? (
                <>
                  Five questions written against this claim.{" "}
                  <button type="button" className="lnk" onClick={useStandard}>
                    Use the standard five instead
                  </button>
                  .
                </>
              ) : (
                "The standard five."
              )}
            </p>
          </div>

          {questions.map((probe, i) => (
            <div className="q" key={probe.question}>
              <div className="qn">
                {i + 1} of {questions.length} · {probe.label}
              </div>
              <label className="qt" htmlFor={`q${i}`}>
                {probe.question}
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
                <Link href="/portfolio">Import holdings</Link> or type tickers.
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
              Saved in this browser only.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
