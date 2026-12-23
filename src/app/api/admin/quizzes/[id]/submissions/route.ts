import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";

/** All answers for a quiz, for the admin "Answers" view. */
export async function GET(_req: Request, ctx: RouteContext<"/api/admin/quizzes/[id]/submissions">) {
  await connection();
  const denied = await requireAdmin();
  if (denied) return denied;
  const id = (await ctx.params).id;
  const rows = await (await getDb())
    .collection("submissions")
    .find({ quizId: id })
    .sort({ score: -1, durationMs: 1 })
    .toArray();
  return Response.json(
    rows.map((r) => ({ ...r, _id: String(r._id), createdAt: new Date(r.createdAt).toISOString() })),
  );
}

/** Clear all answers for a quiz (e.g. after a rehearsal). */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/admin/quizzes/[id]/submissions">) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const id = (await ctx.params).id;
  const res = await (await getDb()).collection("submissions").deleteMany({ quizId: id });
  return Response.json({ deleted: res.deletedCount });
}
