import { Suspense } from "react";
import { QuizEditor } from "@/components/admin/QuizEditor";

async function WithId({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <QuizEditor id={id} />;
}

export default function Page({ params }: PageProps<"/admin/quizzes/[id]">) {
  return (
    <Suspense fallback={<p className="p-8 animate-pulse text-rice/60">Loading…</p>}>
      <WithId params={params} />
    </Suspense>
  );
}
