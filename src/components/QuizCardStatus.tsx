"use client";

import Link from "next/link";
import { formatClock } from "@/lib/useClock";
import type { QuizStatus, QuizWindow } from "@/lib/types";

export type QuizListItem = QuizWindow & { _id: string; title: string; description: string; questionCount: number };

/** The status right now (by the ticking server clock), so cards flip without waiting for a refresh. */
export function liveStatus(q: QuizWindow, now: number): QuizStatus {
  const o = q.opensAt ? new Date(q.opensAt).getTime() : null;
  const c = q.closesAt ? new Date(q.closesAt).getTime() : null;
  let s = q.status;
  if (now && s === "scheduled" && o !== null && now >= o) s = c !== null ? "live" : "open";
  if (now && (s === "live" || s === "open") && c !== null && now >= c) s = "closed";
  return s;
}

/** Timer line + the right button for a quiz card: wait, play, or see the ranking. */
export function QuizCardStatus({ q, now, compact = false }: { q: QuizListItem; now: number; compact?: boolean }) {
  const s = liveStatus(q, now);
  const o = q.opensAt ? new Date(q.opensAt).getTime() : null;
  const c = q.closesAt ? new Date(q.closesAt).getTime() : null;
  const pad = compact ? "px-4 py-2 text-sm" : "";
  return (
    <div className="flex flex-wrap items-center gap-2">
      {s === "scheduled" && (
        <span className={`btn-ghost cursor-default ${pad}`}>
          🔒 {o !== null && now ? <>Opens in <b className="ml-1 tabular-nums">{formatClock(o - now)}</b></> : "Opens soon"}
        </span>
      )}
      {(s === "live" || s === "open") && (
        <>
          <Link href={`/quiz/${q._id}`} className={`btn-sun ${pad}`}>Play ▶</Link>
          {s === "live" && c !== null && now > 0 && (
            <span className={`text-sm font-semibold tabular-nums ${c - now <= 60000 ? "animate-pulse text-kumkum" : "text-turmeric-soft"}`}>
              ⏳ {formatClock(c - now)} left
            </span>
          )}
        </>
      )}
      {s === "closed" && (
        <Link href={`/leaderboard/${q._id}`} className={`btn-violet ${pad}`}>🏁 Final ranking</Link>
      )}
    </div>
  );
}
