import ConvictionList from "@/components/convictions/ConvictionList";
import ExposureMap from "@/components/convictions/ExposureMap";
import NewConviction from "@/components/convictions/NewConviction";

export const metadata = { title: "New conviction" };

/** ?seedling=<id> arrives from a seedling's Promote and prefills the flow. */
export default async function NewConvictionPage({
  searchParams,
}: {
  searchParams: Promise<{ seedling?: string }>;
}) {
  const { seedling } = await searchParams;
  const seedlingId = typeof seedling === "string" && /^[\w-]{1,40}$/.test(seedling) ? seedling : undefined;
  return (
    <>
      <ExposureMap />
      <div className="md">
        <ConvictionList />
        <NewConviction seedlingId={seedlingId} />
      </div>
    </>
  );
}
