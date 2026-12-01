import ConvictionList from "@/components/convictions/ConvictionList";
import YourConviction from "@/components/convictions/YourConviction";

export const metadata = { title: "Your conviction" };

/** One conviction you wrote. It lives in this browser, so the page is a shell
 *  and the conviction is read on the client by its id. */
export default async function YourConvictionPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  const safe = typeof id === "string" && /^[\w-]{1,40}$/.test(id) ? id : "";
  return (
    <div className="md">
      <ConvictionList selectedId={safe} />
      <YourConviction id={safe} />
    </div>
  );
}
