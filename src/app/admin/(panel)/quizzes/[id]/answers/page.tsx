import { Suspense } from "react";
import { AnswersView } from "@/components/admin/AnswersView";

async function WithId({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AnswersView id={id} />;
}

export default function Page({ params }: PageProps<"/admin/quizzes/[id]/answers">) {
  return (
    <Suspense fallback={<p className="p-8 animate-pulse text-rice/60">Loading…</p>}>
      <WithId params={params} />
    </Suspense>
  );
}
