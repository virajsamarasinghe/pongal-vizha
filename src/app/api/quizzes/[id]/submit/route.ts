import { getDb } from "@/lib/mongodb";
import { getSettings, quizWindow, serializeQuiz, SUBMIT_GRACE_MS, toObjectId } from "@/lib/data";
import type { SubmissionAnswer } from "@/lib/types";

type Body = {
  name?: string;
  team?: string;
  durationMs?: number;
  answers?: { questionId: string; selectedIndex: number | null }[];
};

/** Scores a participant's answers on the server, so answers never reach the browser early. */
export async function POST(req: Request, ctx: RouteContext<"/api/quizzes/[id]/submit">) {
  const oid = toObjectId((await ctx.params).id);
  if (!oid) return Response.json({ error: "Quiz not found" }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as Body;
  const name = String(body.name ?? "").trim().slice(0, 60);
  const team = String(body.team ?? "").trim().slice(0, 60);
  if (!name) return Response.json({ error: "Please tell us your name" }, { status: 400 });

  const [db, settings] = await Promise.all([getDb(), getSettings()]);
  const doc = await db.collection("quizzes").findOne({ _id: oid, isActive: true });
  if (!doc) return Response.json({ error: "Quiz not found" }, { status: 404 });
  const quiz = serializeQuiz(doc);

  // Answers count only while the quiz is open (plus a short grace period for answers sent at the buzzer).
  const now = Date.now();
  const w = quizWindow(quiz, settings, now);
  if (w.status === "scheduled") return Response.json({ error: "The quiz has not opened yet" }, { status: 403 });
  if (w.status === "closed" && now > new Date(w.closesAt!).getTime() + SUBMIT_GRACE_MS) {
    return Response.json({ error: "Time is up — this quiz has closed", closed: true }, { status: 403 });
  }

  const given = new Map((body.answers ?? []).map((a) => [a.questionId, a.selectedIndex]));
  let score = 0;
  let maxScore = 0;
  const answers: SubmissionAnswer[] = quiz.questions.map((q) => {
    const sel = given.get(q.id);
    const selectedIndex = typeof sel === "number" && sel >= 0 && sel < q.options.length ? sel : null;
    const correct = selectedIndex === q.correctIndex;
    maxScore += q.points;
    if (correct) score += q.points;
    return { questionId: q.id, selectedIndex, correct, points: correct ? q.points : 0 };
  });

  const result = await db.collection("submissions").insertOne({
    quizId: String(oid),
    name,
    team,
    answers,
    score,
    maxScore,
    durationMs: Math.max(0, Math.min(Number(body.durationMs) || 0, 24 * 3600 * 1000)),
    createdAt: new Date(),
  });

  return Response.json({ submissionId: String(result.insertedId), score, maxScore });
}
