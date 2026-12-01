"use client";

import { useEffect, useState } from "react";
import type { Domain, Paper } from "@/lib/research/arxiv";

const date = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

/** The newest arXiv submissions per watched domain, one domain at a time so a
 *  page view is one request, not five. Every item names its source, authors,
 *  category and date, and links to its permanent arXiv page. */
export default function ResearchFeed({ domains }: { domains: Pick<Domain, "id" | "label" | "why">[] }) {
  const [active, setActive] = useState(domains[0]?.id ?? "");
  const [papers, setPapers] = useState<Record<string, Paper[]>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!active || papers[active] || errors[active]) return;
    let live = true;
    fetch(`/api/emerging?domain=${encodeURIComponent(active)}`)
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as { papers?: Paper[]; error?: string };
        if (!res.ok || !body.papers) throw new Error(body.error ?? `arXiv failed (${res.status}).`);
        if (live) setPapers((p) => ({ ...p, [active]: body.papers! }));
      })
      .catch((e: unknown) => {
        if (live) setErrors((x) => ({ ...x, [active]: e instanceof Error ? e.message : "arXiv failed." }));
      });
    return () => {
      live = false;
    };
  }, [active, papers, errors]);

  const domain = domains.find((d) => d.id === active);
  const list = papers[active];
  const error = errors[active];

  return (
    <section className="pane" style={{ marginBottom: 16 }}>
      <header>
        <h2>New research</h2>
        <span className="hint">arXiv, newest submissions</span>
      </header>
      <div className="pad">
        <nav className="filters rf" aria-label="Research domain">
          {domains.map((d) => (
            <button key={d.id} type="button" aria-pressed={d.id === active} onClick={() => setActive(d.id)}>
              {d.label}
            </button>
          ))}
        </nav>
        {domain && (
          <p className="fine" style={{ marginTop: 10 }}>
            {domain.why} Preprints are not peer reviewed and are not milestones; they are where a
            milestone tends to show up first.
          </p>
        )}
      </div>

      {error ? (
        <div className="art">
          <p className="fine" role="alert">
            {error} Nothing is shown in its place.
          </p>
        </div>
      ) : !list ? (
        <div className="art">
          <p className="fine">Reading arXiv…</p>
        </div>
      ) : list.length === 0 ? (
        <div className="art">
          <p className="fine">No recent submissions match this domain.</p>
        </div>
      ) : (
        list.map((p) => (
          <article className="art" key={p.url}>
            <div className="src">
              <span>arXiv{p.category ? ` ${p.category}` : ""}</span>
              <span>{date(p.published)}</span>
              <span>
                {p.authors.slice(0, 3).join(", ")}
                {p.authors.length > 3 ? " et al." : ""}
              </span>
            </div>
            <h3>
              <a href={p.url} target="_blank" rel="noopener noreferrer">
                {p.title}
              </a>
            </h3>
            <p className="why">{p.summary}{p.summary.length >= 360 ? "…" : ""}</p>
          </article>
        ))
      )}
    </section>
  );
}
