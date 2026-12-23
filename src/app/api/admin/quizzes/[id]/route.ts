import { connection } from "next/server";
import type { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { saveSettings, sanitizeQuizInput, serializeQuiz, toObjectId } from "@/lib/data";

export async function GET(_req: Request, ctx: RouteContext<"/api/admin/quizzes/[id]">) {
  await connection();
  const denied = await requireAdmin();
  if (denied) return denied;
  const oid = toObjectId((await ctx.params).id);
  if (!oid) return Response.json({ error: "Not found" }, { status: 404 });
  const doc = await (await getDb()).collection("quizzes").findOne({ _id: oid });
  if (!doc) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(serializeQuiz(doc));
}

export async function PUT(req: Request, ctx: RouteContext<"/api/admin/quizzes/[id]">) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const oid = toObjectId((await ctx.params).id);
  if (!oid) return Response.json({ error: "Not found" }, { status: 404 });
  const input = sanitizeQuizInput(await req.json().catch(() => null));
  if (typeof input === "string") return Response.json({ error: input }, { status: 400 });
  const res = await (await getDb())
    .collection("quizzes")
    .updateOne({ _id: oid }, { $set: { ...input, updatedAt: new Date() } });
  if (!res.matchedCount) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json({ ok: true });
}

type PatchBody = {
  isActive?: boolean;
  revealAnswers?: boolean;
  /** Timer: open now for this many minutes */
  startNowMin?: number;
  /** Timer: open at a set time for a number of minutes */
  schedule?: { opensAt: string; durationMin: number };
  /** Timer: add (or remove, if negative) minutes to the closing time */
  extendMin?: number;
  /** Timer: close the quiz now */
  closeNow?: boolean;
  /** Timer: remove the timer (the quiz follows the event start again) */
  clearTimer?: boolean;
  /** Also delete every answer, so the quiz can be run again */
  clearAnswers?: boolean;
};

const MAX_MIN = 24 * 60;
const minutes = (n: unknown) => (typeof n === "number" && Number.isFinite(n) && n > 0 && n <= MAX_MIN ? n : null);

/** Quick toggles and the quiz timer, without resending the whole quiz. Times use the server clock. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/admin/quizzes/[id]">) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const id = (await ctx.params).id;
  const oid = toObjectId(id);
  if (!oid) return Response.json({ error: "Not found" }, { status: 404 });
  const body = (await req.json().catch(() => ({}))) as PatchBody;
  const db = await getDb();
  const doc = await db.collection("quizzes").findOne({ _id: oid });
  if (!doc) return Response.json({ error: "Not found" }, { status: 404 });

  const now = Date.now();
  const set: Record<string, unknown> = {};
  if (typeof body.isActive === "boolean") set.isActive = body.isActive;
  if (typeof body.revealAnswers === "boolean") set.revealAnswers = body.revealAnswers;

  let timerStarted = false;
  if (body.startNowMin !== undefined) {
    const m = minutes(body.startNowMin);
    if (!m) return Response.json({ error: "Enter a duration between 1 and 1440 minutes" }, { status: 400 });
    Object.assign(set, { opensAt: new Date(now), closesAt: new Date(now + m * 60000), isActive: true });
    timerStarted = true;
  }
  if (body.schedule) {
    const at = new Date(body.schedule.opensAt).getTime();
    const m = minutes(body.schedule.durationMin);
    if (Number.isNaN(at)) return Response.json({ error: "Invalid opening time" }, { status: 400 });
    if (!m) return Response.json({ error: "Enter a duration between 1 and 1440 minutes" }, { status: 400 });
    Object.assign(set, { opensAt: new Date(at), closesAt: new Date(at + m * 60000), isActive: true });
    timerStarted = true;
  }
  if (typeof body.extendMin === "number" && Number.isFinite(body.extendMin)) {
    if (!doc.closesAt) return Response.json({ error: "This quiz has no closing time to extend" }, { status: 400 });
    // Extending a quiz that already closed re-opens it from now.
    const base = Math.max(new Date(doc.closesAt).getTime(), body.extendMin > 0 ? now : 0);
    set.closesAt = new Date(Math.max(now, base + body.extendMin * 60000));
  }
  if (body.closeNow) {
    set.closesAt = new Date(now);
    if (!doc.opensAt) set.opensAt = new Date(now);
  }
  if (body.clearTimer) Object.assign(set, { opensAt: null, closesAt: null });

  if (Object.keys(set).length) await db.collection("quizzes").updateOne({ _id: oid }, { $set: set });
  if (body.clearAnswers) await db.collection("submissions").deleteMany({ quizId: id });
  // Starting a timer puts that quiz on the projector.
  if (timerStarted) await saveSettings({ screenQuizId: id });

  const updated = await db.collection("quizzes").findOne({ _id: oid });
  return Response.json({ ok: true, quiz: serializeQuiz(updated!), serverNow: Date.now() });
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/admin/quizzes/[id]">) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const id = (await ctx.params).id;
  const oid = toObjectId(id);
  if (!oid) return Response.json({ error: "Not found" }, { status: 404 });
  const db = await getDb();
  await db.collection("quizzes").deleteOne({ _id: oid });
  await db.collection("submissions").deleteMany({ quizId: id });
  // Don't leave the projector pointing at a quiz that no longer exists.
  await db
    .collection("settings")
    .updateOne({ _id: "event" as unknown as ObjectId, screenQuizId: id }, { $set: { screenQuizId: null } });
  return Response.json({ ok: true });
}
