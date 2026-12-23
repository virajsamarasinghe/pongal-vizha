import { Suspense } from "react";
import { ResultView } from "@/components/ResultView";

async function WithId({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ResultView id={id} />;
}

export default function Page({ params }: PageProps<"/result/[id]">) {
  return (
    <Suspense fallback={<p className="p-8 animate-pulse text-rice/60">Loading…</p>}>
      <WithId params={params} />
    </Suspense>
  );
}
