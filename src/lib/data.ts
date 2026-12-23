import { ObjectId, type WithId, type Document } from "mongodb";
import { getDb } from "./mongodb";
import type { EventSettings, PublicQuiz, Quiz, Question, QuizWindow } from "./types";

export const DEFAULT_SETTINGS: EventSettings = {
  title: "Pongal Vizha 2027",
  tagline: "Harvest of Joy · Creative Software",
  startAt: null,
  musicId: null,
  lockQuizzesUntilStart: true,
  screenQuizId: null,
  ceremonyAt: null,
};

/** Answers sent this long after closing still count (slow phone networks). */
export const SUBMIT_GRACE_MS = 15000;

export function toObjectId(id: string): ObjectId | null {
  return ObjectId.isValid(id) && String(new ObjectId(id)) === id ? new ObjectId(id) : null;
}

export async function getSettings(): Promise<EventSettings> {
  const db = await getDb();
  const doc = await db.collection("settings").findOne({ _id: "event" as unknown as ObjectId });
  if (!doc) return DEFAULT_SETTINGS;
  return {
    title: doc.title ?? DEFAULT_SETTINGS.title,
    tagline: doc.tagline ?? DEFAULT_SETTINGS.tagline,
    startAt: doc.startAt ? new Date(doc.startAt).toISOString() : null,
    musicId: doc.musicId ?? null,
    lockQuizzesUntilStart: doc.lockQuizzesUntilStart ?? true,
    screenQuizId: doc.screenQuizId ?? null,
    ceremonyAt: typeof doc.ceremonyAt === "number" ? doc.ceremonyAt : null,
  };
}

export async function saveSettings(patch: Partial<EventSettings>): Promise<EventSettings> {
  const db = await getDb();
  const set: Document = { ...patch, updatedAt: new Date() };
  if ("startAt" in patch) set.startAt = patch.startAt ? new Date(patch.startAt) : null;
  await db
    .collection("settings")
    .updateOne({ _id: "event" as unknown as ObjectId }, { $set: set }, { upsert: true });
  return getSettings();
}

export function eventStarted(s: EventSettings): boolean {
  return !!s.startAt && new Date(s.startAt).getTime() <= Date.now();
}

export function serializeQuiz(doc: WithId<Document>): Quiz {
  return {
    _id: String(doc._id),
    title: doc.title ?? "",
    description: doc.description ?? "",
    introVideoId: doc.introVideoId ?? null,
    isActive: !!doc.isActive,
    revealAnswers: !!doc.revealAnswers,
    questions: (doc.questions ?? []) as Question[],
    createdAt: new Date(doc.createdAt ?? Date.now()).toISOString(),
    opensAt: doc.opensAt ? new Date(doc.opensAt).toISOString() : null,
    closesAt: doc.closesAt ? new Date(doc.closesAt).toISOString() : null,
  };
}

/**
 * Whether a quiz can be played right now. A quiz with its own timer follows that timer;
 * a quiz without one follows the event start (when "lock quizzes until start" is on).
 */
export function quizWindow(
  q: { opensAt: string | null; closesAt: string | null },
  s: EventSettings,
  now = Date.now(),
): QuizWindow {
  if (q.opensAt || q.closesAt) {
    if (q.opensAt && now < new Date(q.opensAt).getTime()) return { status: "scheduled", opensAt: q.opensAt, closesAt: q.closesAt };
    if (q.closesAt && now >= new Date(q.closesAt).getTime()) return { status: "closed", opensAt: q.opensAt, closesAt: q.closesAt };
    return { status: q.closesAt ? "live" : "open", opensAt: q.opensAt, closesAt: q.closesAt };
  }
  if (s.lockQuizzesUntilStart && !eventStarted(s)) return { status: "scheduled", opensAt: s.startAt, closesAt: null };
  return { status: "open", opensAt: null, closesAt: null };
}

export function toPublicQuiz(q: Quiz): PublicQuiz {
  return {
    ...q,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    questions: q.questions.map(({ correctIndex, explanation, ...rest }) => rest),
  };
}

/** Validate and normalise quiz input coming from the admin form. */
export function sanitizeQuizInput(body: unknown): Omit<Quiz, "_id" | "createdAt" | "opensAt" | "closesAt"> | string {
  if (!body || typeof body !== "object") return "Invalid body";
  const b = body as Record<string, unknown>;
  const title = String(b.title ?? "").trim();
  if (!title) return "Title is required";
  const rawQs = Array.isArray(b.questions) ? b.questions : [];
  const questions: Question[] = [];
  for (const [i, raw] of rawQs.entries()) {
    const q = raw as Record<string, unknown>;
    const text = String(q.text ?? "").trim();
    // Drop blank options while keeping the correct answer pointing at the same option.
    const opts = (Array.isArray(q.options) ? q.options : []).map((o, idx) => ({ text: String(o ?? "").trim(), idx }));
    const kept = opts.filter((o) => o.text);
    const options = kept.map((o) => o.text);
    const correctIndex = kept.findIndex((o) => o.idx === Number(q.correctIndex));
    if (!text) return `Question ${i + 1}: text is required`;
    if (options.length < 2) return `Question ${i + 1}: at least 2 options are required`;
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length)
      return `Question ${i + 1}: pick the correct answer`;
    questions.push({
      id: typeof q.id === "string" && q.id ? q.id : new ObjectId().toHexString(),
      text,
      options,
      correctIndex,
      points: Math.max(1, Math.min(100, Number(q.points) || 10)),
      timeLimitSec: Math.max(0, Math.min(600, Number(q.timeLimitSec) || 0)),
      videoId: typeof q.videoId === "string" && q.videoId ? q.videoId : null,
      explanation: String(q.explanation ?? "").trim(),
    });
  }
  return {
    title,
    description: String(b.description ?? "").trim(),
    introVideoId: typeof b.introVideoId === "string" && b.introVideoId ? b.introVideoId : null,
    isActive: !!b.isActive,
    revealAnswers: !!b.revealAnswers,
    questions,
  };
}
