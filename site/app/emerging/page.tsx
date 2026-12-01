import ResearchFeed from "@/components/emerging/ResearchFeed";
import { TagList } from "@/components/Tag";
import { book } from "@/lib/data";
import { DOMAINS } from "@/lib/research/arxiv";

export const metadata = { title: "Emerging tech" };

/** Real research first, from arXiv with every item cited, and the hand-made
 *  milestone list underneath, tagged as the sample it is. */
export default function EmergingPage() {
  const domains = DOMAINS.map(({ id, label, why }) => ({ id, label, why }));

  return (
    <>
      <ResearchFeed domains={domains} />

      <section className="pane">
        <header>
          <h2>Sample milestones</h2>
          <span className="pill">sample</span>
        </header>
        <div className="pad">
          <p className="sub">
            Milestones only. Funding rounds, keynotes and demo videos are not milestones.
          </p>
          <p className="fine" style={{ marginTop: 8 }}>
            The format this section is designed around. These items are invented for the prototype;
            the research list above is real.
          </p>
        </div>
        {book.emergingTech.map((item) => (
          <article className="art" key={item.title}>
            <div className="src">
              <span>{item.domain}</span>
              <span>{item.when}</span>
              <span>{item.source}</span>
            </div>
            <h3>{item.title}</h3>
            <p className="why">{item.why}</p>
            <TagList ids={item.convictions} emptyLabel="No conviction yet" wrap />
          </article>
        ))}
      </section>
    </>
  );
}
