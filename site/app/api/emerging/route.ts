/** New arXiv submissions for one watched domain.
 *
 *  Takes a domain id from a fixed list and nothing else, so no user text ever
 *  reaches the arXiv query. Cached twelve hours per domain behind
 *  `lib/research/arxiv.ts`, which also keeps to arXiv's one-request-per-three-
 *  seconds rule.
 */
import { DOMAINS, domainById, papersFor } from "@/lib/research/arxiv";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("domain") ?? "";
  const domain = domainById(id);
  if (!domain) {
    return Response.json(
      { error: `Unknown domain. One of: ${DOMAINS.map((d) => d.id).join(", ")}.` },
      { status: 400 },
    );
  }
  try {
    const papers = await papersFor(domain);
    return Response.json(
      { domain: domain.id, source: "arXiv", papers },
      { headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=43200" } },
    );
  } catch (error) {
    console.error(`emerging: ${domain.id}:`, error instanceof Error ? error.message : error);
    // 200 with the failure stated, not a 5xx: the page shows the message in
    // place of the list, and an upstream outage is not this app's error.
    return Response.json(
      {
        domain: domain.id,
        source: "arXiv",
        papers: null,
        error: "arXiv could not be reached right now. Reload in a minute.",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}
