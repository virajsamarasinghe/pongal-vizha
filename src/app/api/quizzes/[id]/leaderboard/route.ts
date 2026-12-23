import { connection } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSettings, quizWindow, serializeQuiz, toObjectId } from "@/lib/data";

/**
 * Ranking for a quiz: highest score first; on a tie, the faster player wins; then whoever finished first.
 * Also returns the quiz timer so screens can show "live" vs "final".
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/quizzes/[id]/leaderboard">) {
  await connection();
  const id = (await ctx.params).id;
  const oid = toObjectId(id);
  if (!oid) return Response.json({ error: "Quiz not found" }, { status: 404 });
  const [db, settings] = await Promise.all([getDb(), getSettings()]);
  const doc = await db.collection("quizzes").findOne({ _id: oid });
  if (!doc) return Response.json({ error: "Quiz not found" }, { status: 404 });
  const quiz = serializeQuiz(doc);
  const subs = db.collection("submissions");
  const [rows, total] = await Promise.all([
    subs
      .find({ quizId: id }, { projection: { name: 1, team: 1, score: 1, maxScore: 1, durationMs: 1, createdAt: 1 } })
      .sort({ score: -1, durationMs: 1, createdAt: 1 })
      .limit(50)
      .toArray(),
    subs.countDocuments({ quizId: id }),
  ]);
  const now = Date.now();
  return Response.json({
    title: quiz.title,
    questionCount: quiz.questions.length,
    maxScore: quiz.questions.reduce((n, q) => n + q.points, 0),
    total,
    ...quizWindow(quiz, settings, now),
    serverNow: now,
    rows: rows.map((r) => ({
      _id: String(r._id),
      name: r.name,
      team: r.team,
      score: r.score,
      maxScore: r.maxScore,
      durationMs: r.durationMs,
    })),
  });
}
