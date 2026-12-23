import { Suspense } from "react";
import { QuizPlayer } from "@/components/QuizPlayer";

async function WithId({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <QuizPlayer id={id} />;
}

export default function Page({ params }: PageProps<"/quiz/[id]">) {
  return (
    <Suspense fallback={<p className="p-8 animate-pulse text-rice/60">Loading…</p>}>
      <WithId params={params} />
    </Suspense>
  );
}
