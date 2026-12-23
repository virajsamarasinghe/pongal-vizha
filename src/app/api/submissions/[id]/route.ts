import { connection } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSettings, quizWindow, serializeQuiz, toObjectId } from "@/lib/data";

/**
 * A participant's result. Correct answers and explanations are included only
 * once the admin has turned on "Reveal answers" for the quiz.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/submissions/[id]">) {
  await connection();
  const oid = toObjectId((await ctx.params).id);
  if (!oid) return Response.json({ error: "Not found" }, { status: 404 });
  const db = await getDb();
  const sub = await db.collection("submissions").findOne({ _id: oid });
  if (!sub) return Response.json({ error: "Not found" }, { status: 404 });
  const quizOid = toObjectId(sub.quizId);
  const quizDoc = quizOid ? await db.collection("quizzes").findOne({ _id: quizOid }) : null;
  if (!quizDoc) return Response.json({ error: "Quiz no longer exists" }, { status: 404 });
  const quiz = serializeQuiz(quizDoc);

  // Same order as the leaderboard: score, then speed, then who finished first.
  const [ahead, total, settings] = await Promise.all([
    db.collection("submissions").countDocuments({
      quizId: sub.quizId,
      $or: [
        { score: { $gt: sub.score } },
        { score: sub.score, durationMs: { $lt: sub.durationMs } },
        { score: sub.score, durationMs: sub.durationMs, createdAt: { $lt: sub.createdAt } },
      ],
    }),
    db.collection("submissions").countDocuments({ quizId: sub.quizId }),
    getSettings(),
  ]);
  const rank = ahead + 1;
  const now = Date.now();

  const byId = new Map(sub.answers.map((a: { questionId: string }) => [a.questionId, a]));
  return Response.json({
    _id: String(sub._id),
    quizId: sub.quizId,
    quizTitle: quiz.title,
    name: sub.name,
    team: sub.team,
    score: sub.score,
    maxScore: sub.maxScore,
    durationMs: sub.durationMs,
    rank,
    total,
    ...quizWindow(quiz, settings, now),
    serverNow: now,
    revealAnswers: quiz.revealAnswers,
    questions: quiz.questions.map((q) => {
      const a = byId.get(q.id) as { selectedIndex: number | null; correct: boolean } | undefined;
      return {
        id: q.id,
        text: q.text,
        options: q.options,
        selectedIndex: a?.selectedIndex ?? null,
        correct: quiz.revealAnswers ? !!a?.correct : null,
        correctIndex: quiz.revealAnswers ? q.correctIndex : null,
        explanation: quiz.revealAnswers ? q.explanation : "",
        points: q.points,
      };
    }),
  });
}
