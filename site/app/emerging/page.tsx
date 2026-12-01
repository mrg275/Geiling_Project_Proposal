import ArticleFeed from "@/components/emerging/ArticleFeed";
import { TagList } from "@/components/Tag";
import { book } from "@/lib/data";

export const metadata = { title: "Emerging tech" };

/** Recent coverage of the fields you watch, in plain English, every link
 *  opened by the search that found it — then the hand-made milestone list
 *  underneath, tagged as the sample it is.
 *
 *  This page used to read arXiv. arXiv was real and free, but it is a preprint
 *  server: it answered "what was posted" when the question was "what happened,
 *  and why should I care". The feed above is a model with the hosted web
 *  search, which answers the second question — and drops anything it cannot
 *  cite, so the swap costs nothing in provenance. See lib/ai/emerging.ts.
 */
export default function EmergingPage() {
  return (
    <>
      <ArticleFeed />

      <section className="pane">
        <header>
          <h2>Milestones</h2>
          <span className="pill">sample</span>
        </header>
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
