import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getSettings, saveSettings } from "@/lib/data";
import type { EventSettings } from "@/lib/types";

export async function GET() {
  await connection();
  const denied = await requireAdmin();
  if (denied) return denied;
  return Response.json(await getSettings());
}

export async function PUT(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = (await req.json().catch(() => ({}))) as Partial<EventSettings>;
  const patch: Partial<EventSettings> = {};
  if (typeof body.title === "string") patch.title = body.title.trim().slice(0, 120);
  if (typeof body.tagline === "string") patch.tagline = body.tagline.trim().slice(0, 200);
  if (body.startAt === null || typeof body.startAt === "string") {
    if (body.startAt && Number.isNaN(new Date(body.startAt).getTime())) {
      return Response.json({ error: "Invalid start time" }, { status: 400 });
    }
    patch.startAt = body.startAt;
  }
  if (body.musicId === null || typeof body.musicId === "string") patch.musicId = body.musicId;
  if (body.screenQuizId === null || (typeof body.screenQuizId === "string" && /^[a-f0-9]{24}$/.test(body.screenQuizId)))
    patch.screenQuizId = body.screenQuizId;
  // "Play the winners ceremony": the projector restarts it when this changes.
  if ((body as { playCeremony?: boolean }).playCeremony === true) patch.ceremonyAt = Date.now();
  if (typeof body.lockQuizzesUntilStart === "boolean")
    patch.lockQuizzesUntilStart = body.lockQuizzesUntilStart;
  return Response.json(await saveSettings(patch));
}
