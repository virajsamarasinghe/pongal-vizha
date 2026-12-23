import { connection } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getSettings, quizWindow, serializeQuiz, toObjectId, toPublicQuiz } from "@/lib/data";

/** A quiz for playing: answers stripped out. Not served before it opens or after it closes. */
export async function GET(_req: Request, ctx: RouteContext<"/api/quizzes/[id]">) {
  await connection();
  const oid = toObjectId((await ctx.params).id);
  if (!oid) return Response.json({ error: "Quiz not found" }, { status: 404 });
  const [db, settings] = await Promise.all([getDb(), getSettings()]);
  const doc = await db.collection("quizzes").findOne({ _id: oid, isActive: true });
  if (!doc) return Response.json({ error: "Quiz not found" }, { status: 404 });
  const quiz = serializeQuiz(doc);
  const now = Date.now();
  const w = quizWindow(quiz, settings, now);
  const head = { title: quiz.title, description: quiz.description, questionCount: quiz.questions.length, ...w, serverNow: now };
  if (w.status === "scheduled") {
    return Response.json({ ...head, error: "This quiz has not opened yet", locked: true }, { status: 403 });
  }
  if (w.status === "closed") {
    return Response.json({ ...head, error: "Time is up — this quiz has closed", closed: true }, { status: 403 });
  }
  return Response.json({ ...toPublicQuiz(quiz), ...w, serverNow: now });
}
