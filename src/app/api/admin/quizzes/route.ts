import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { sanitizeQuizInput, serializeQuiz } from "@/lib/data";

export async function GET() {
  await connection();
  const denied = await requireAdmin();
  if (denied) return denied;
  const db = await getDb();
  const docs = await db.collection("quizzes").find().sort({ createdAt: -1 }).toArray();
  const counts = await db
    .collection("submissions")
    .aggregate<{ _id: string; n: number }>([{ $group: { _id: "$quizId", n: { $sum: 1 } } }])
    .toArray();
  const countMap = new Map(counts.map((c) => [c._id, c.n]));
  return Response.json(
    docs.map((d) => {
      const q = serializeQuiz(d);
      return { ...q, submissionCount: countMap.get(q._id) ?? 0 };
    }),
  );
}

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const input = sanitizeQuizInput(await req.json().catch(() => null));
  if (typeof input === "string") return Response.json({ error: input }, { status: 400 });
  const db = await getDb();
  const res = await db.collection("quizzes").insertOne({ ...input, createdAt: new Date() });
  return Response.json({ _id: String(res.insertedId) });
}
