import { Suspense } from "react";
import { Leaderboard } from "@/components/Leaderboard";

async function WithId({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Leaderboard id={id} />;
}

export default function Page({ params }: PageProps<"/leaderboard/[id]">) {
  return (
    <Suspense fallback={<p className="p-8 animate-pulse text-rice/60">Loading…</p>}>
      <WithId params={params} />
    </Suspense>
  );
}
