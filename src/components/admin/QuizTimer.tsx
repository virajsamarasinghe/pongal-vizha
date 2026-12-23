"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { formatClock } from "@/lib/useClock";
import type { Quiz, QuizStatus } from "@/lib/types";
import { Trophy, CalendarClock, CalendarPlus, CircleDot, Eraser, Flag, MonitorPlay, MonitorX, Play, Plus, Square, Timer, TimerReset, TriangleAlert } from "lucide-react";

type Props = {
  quiz: Quiz;
  /** server time (ticking) */
  now: number;
  onScreen: boolean;
  submissionCount: number;
  onChanged: (quiz: Quiz) => void;
  onScreenChange: (quizId: string | null) => void;
  onAnswersCleared: () => void;
};

function statusOf(q: Quiz, now: number): QuizStatus | "none" {
  if (!q.opensAt && !q.closesAt) return "none";
  const o = q.opensAt ? new Date(q.opensAt).getTime() : null;
  const c = q.closesAt ? new Date(q.closesAt).getTime() : null;
  if (o !== null && now < o) return "scheduled";
  if (c !== null && now >= c) return "closed";
  return c !== null ? "live" : "open";
}

/** A datetime-local value for "now + n minutes" in the admin's own timezone. */
function localInput(ms: number) {
  const d = new Date(ms);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

/** The quiz clock: start it, schedule it, extend or end it, and put the quiz on the projector. */
export function QuizTimer({ quiz, now, onScreen, submissionCount, onChanged, onScreenChange, onAnswersCleared }: Props) {
  const [minutes, setMinutes] = useState(10);
  const [scheduling, setScheduling] = useState(false);
  const [at, setAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const status = now ? statusOf(quiz, now) : "none";
  const opens = quiz.opensAt ? new Date(quiz.opensAt).getTime() : 0;
  const closes = quiz.closesAt ? new Date(quiz.closesAt).getTime() : 0;

  const send = async (body: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ quiz: Quiz }>(`/api/admin/quizzes/${quiz._id}`, { method: "PATCH", json: body });
      onChanged(res.quiz);
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const showOnScreen = async (id: string | null) => {
    await api("/api/admin/settings", { method: "PUT", json: { screenQuizId: id } });
    onScreenChange(id);
  };

  const playCeremony = async () => {
    await api("/api/admin/settings", { method: "PUT", json: { screenQuizId: quiz._id, playCeremony: true } });
    onScreenChange(quiz._id);
  };

  const start = async () => {
    if (status === "closed" && submissionCount > 0 && !confirm(`Run “${quiz.title}” again? The ${submissionCount} earlier answers stay in the ranking unless you clear them first.`))
      return;
    if (await send({ startNowMin: minutes })) onScreenChange(quiz._id);
  };

  const schedule = async () => {
    if (!at) return setError("Pick the opening time");
    if (await send({ schedule: { opensAt: new Date(at).toISOString(), durationMin: minutes } })) {
      setScheduling(false);
      onScreenChange(quiz._id);
    }
  };

  const clearAnswers = async () => {
    if (!confirm(`Delete all ${submissionCount} answers for “${quiz.title}”? Their marks and ranking will be gone. This cannot be undone.`)) return;
    if (await send({ clearAnswers: true })) onAnswersCleared();
  };

  const chip = {
    none: <span className="chip bg-white/10 text-rice/70"><Timer className="size-3.5" /> No timer · follows the event start</span>,
    scheduled: (
      <span className="chip bg-cs-violet text-white">
        <CalendarClock className="size-3.5" /> Opens in <b className="ml-1 tabular-nums">{formatClock(opens - now)}</b>
        <span className="ml-1 opacity-70">· runs {Math.round((closes - opens) / 60000)} min</span>
      </span>
    ),
    live: (
      <span className={`chip text-white ${closes - now <= 30000 ? "animate-pulse bg-kumkum" : "bg-sugarcane"}`}>
        <span className="relative mr-0.5 flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-white/80" /><span className="relative size-2 rounded-full bg-white" /></span> Live · closes in <b className="ml-1 tabular-nums">{formatClock(closes - now)}</b>
      </span>
    ),
    open: <span className="chip bg-sugarcane text-white"><CircleDot className="size-3.5" /> Open · no closing time</span>,
    closed: <span className="chip bg-maroon text-white"><Flag className="size-3.5" /> Closed · final ranking ready</span>,
  }[status];

  return (
    <div className="mt-4 rounded-2xl bg-black/20 p-4 ring-1 ring-white/10">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-widest text-rice/50">Quiz timer</span>
        {chip}
        {onScreen && <span className="chip bg-kumkum/80 text-white"><MonitorPlay className="size-3.5" /> On the projector</span>}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {(status === "live" || status === "open") && (
          <>
            {status === "live" && (
              <>
                <button disabled={busy} onClick={() => send({ extendMin: 1 })} className="btn-ghost text-sm"><Plus className="size-4" />1 min</button>
                <button disabled={busy} onClick={() => send({ extendMin: 5 })} className="btn-ghost text-sm"><Plus className="size-4" />5 min</button>
              </>
            )}
            <button
              disabled={busy}
              onClick={() => confirm("End the quiz now? Answers in progress are sent automatically.") && send({ closeNow: true })}
              className="btn-kumkum text-sm"
            >
              <Square className="size-3.5 fill-current" /> End now
            </button>
          </>
        )}

        {status !== "live" && status !== "open" && (
          <>
            <label className="flex items-center gap-2 text-sm text-rice/80">
              Run for
              <input
                type="number"
                min={1}
                max={1440}
                value={minutes}
                onChange={(e) => setMinutes(Math.max(1, Math.min(1440, Number(e.target.value) || 1)))}
                className="input w-20 py-1.5 text-center"
              />
              min
            </label>
            {[5, 10, 15].map((m) => (
              <button key={m} onClick={() => setMinutes(m)} className={`btn-ghost px-3 py-1 text-xs ${minutes === m ? "ring-2 ring-turmeric" : ""}`}>
                {m}
              </button>
            ))}
            <button disabled={busy} onClick={start} className="btn-sun text-sm">
              <Play className="size-4 fill-current" /> {status === "closed" ? "Run again now" : "Start now"}
            </button>
            <button
              disabled={busy}
              onClick={() => {
                setScheduling((v) => !v);
                if (!at) setAt(localInput((now || Date.now()) + 5 * 60000));
              }}
              className="btn-ghost text-sm"
            >
              <CalendarPlus className="size-4" /> Schedule…
            </button>
          </>
        )}

        {status !== "none" && (
          <button
            disabled={busy}
            onClick={() => confirm("Remove the timer? The quiz then follows the event start time again.") && send({ clearTimer: true })}
            className="btn-ghost text-sm"
          >
            <TimerReset className="size-4" /> Remove timer
          </button>
        )}
      </div>

      {scheduling && status !== "live" && status !== "open" && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="text-sm text-rice/80" htmlFor={`at-${quiz._id}`}>Opens at</label>
          <input id={`at-${quiz._id}`} type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className="input w-auto py-1.5" />
          <span className="text-sm text-rice/60">and runs {minutes} min</span>
          <button disabled={busy} onClick={schedule} className="btn-violet text-sm">Save schedule</button>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2 border-t border-white/10 pt-3">
        {status === "closed" && (
          <button onClick={playCeremony} className="btn-sun text-sm">
            <Trophy className="size-4" /> {onScreen ? "Replay winners ceremony" : "Play winners ceremony on projector"}
          </button>
        )}
        {onScreen ? (
          <button onClick={() => showOnScreen(null)} className="btn-ghost text-sm"><MonitorX className="size-4" /> Back to welcome on projector</button>
        ) : (
          <button onClick={() => showOnScreen(quiz._id)} className="btn-ghost text-sm"><MonitorPlay className="size-4" /> Show this quiz on projector</button>
        )}
        {submissionCount > 0 && status !== "live" && (
          <button disabled={busy} onClick={clearAnswers} className="btn text-sm text-kumkum hover:bg-kumkum/10"><Eraser className="size-4" /> Clear answers</button>
        )}
      </div>
      {error && <p className="mt-2 flex items-center gap-1.5 text-sm text-kumkum"><TriangleAlert className="size-4" /> {error}</p>}
    </div>
  );
}
