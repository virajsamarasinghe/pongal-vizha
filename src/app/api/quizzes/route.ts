import { connection } from "next/server";
import { getDb } from "@/lib/mongodb";
import { eventStarted, getSettings, quizWindow } from "@/lib/data";

/** Public list of active quizzes (titles and timers only). */
export async function GET() {
  await connection();
  const [db, settings] = await Promise.all([getDb(), getSettings()]);
  const docs = await db
    .collection("quizzes")
    .find({ isActive: true }, { projection: { title: 1, description: 1, questions: 1, createdAt: 1, opensAt: 1, closesAt: 1 } })
    .sort({ createdAt: 1 })
    .toArray();
  const now = Date.now();
  const quizzes = docs.map((d) => {
    const w = quizWindow(
      {
        opensAt: d.opensAt ? new Date(d.opensAt).toISOString() : null,
        closesAt: d.closesAt ? new Date(d.closesAt).toISOString() : null,
      },
      settings,
      now,
    );
    return {
      _id: String(d._id),
      title: d.title,
      description: d.description,
      questionCount: (d.questions ?? []).length,
      ...w,
    };
  });
  // "locked" = the waiting screen: the event has not started and no quiz has been opened by its own timer.
  const locked = settings.lockQuizzesUntilStart && !eventStarted(settings) && quizzes.every((q) => q.status === "scheduled");
  return Response.json({ locked, startAt: settings.startAt, serverNow: now, quizzes });
}
