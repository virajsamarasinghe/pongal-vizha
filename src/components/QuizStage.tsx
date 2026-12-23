"use client";

import { useEffect, useRef, useState } from "react";
import { JoinQR } from "./JoinQR";
import { WinnersCeremony } from "./WinnersCeremony";
import { clockOffset, formatClock, useServerNow } from "@/lib/useClock";
import type { QuizWindow } from "@/lib/types";

export type BoardRow = { _id: string; name: string; team: string; score: number; maxScore: number; durationMs: number };
export type Board = QuizWindow & {
  title: string;
  questionCount: number;
  maxScore: number;
  total: number;
  serverNow: number;
  rows: BoardRow[];
};

/** Polls a quiz's ranking + timer. The status flips to "closed" by the clock, without waiting for the next poll. */
export function useBoard(quizId: string, everyMs = 3000) {
  const [board, setBoard] = useState<Board | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let stop = false;
    const load = async () => {
      const sent = Date.now();
      try {
        const res = await fetch(`/api/quizzes/${quizId}/leaderboard`, { cache: "no-store" });
        const d = await res.json();
        if (stop) return;
        if (!res.ok) throw new Error(d.error || "Could not load the ranking");
        setOffset(clockOffset(d.serverNow, sent));
        setBoard(d);
        setError(null);
      } catch (e) {
        if (!stop) setError((e as Error).message);
      }
    };
    const first = setTimeout(load, 0);
    const t = setInterval(load, everyMs);
    return () => {
      stop = true;
      clearTimeout(first);
      clearInterval(t);
    };
  }, [quizId, everyMs]);

  const now = useServerNow(offset, 250);
  const opensAt = board?.opensAt ? new Date(board.opensAt).getTime() : null;
  const closesAt = board?.closesAt ? new Date(board.closesAt).getTime() : null;
  let status = board?.status ?? "scheduled";
  if (now && status === "scheduled" && opensAt !== null && now >= opensAt) status = closesAt ? "live" : "open";
  if (now && (status === "live" || status === "open") && closesAt !== null && now >= closesAt) status = "closed";
  return { board, error, now, status, opensAt, closesAt };
}

const MEDALS = ["🥇", "🥈", "🥉"];

type Audio = {
  tick: (urgent: boolean) => void;
  drumroll: (s: number) => void;
  fanfare: (p: 1 | 2 | 3) => void;
  applause: (s: number) => void;
};

/** The projector's quiz view: countdown → live timer and top 5 → final podium. Sized to fit the stage. */
export function QuizStage({ quizId, audio }: { quizId: string; audio: Audio }) {
  const { board, error, now, status, opensAt, closesAt } = useBoard(quizId);
  const left = status === "scheduled" ? (opensAt !== null ? opensAt - now : null) : closesAt !== null ? closesAt - now : null;
  const secs = left !== null && now ? Math.ceil(left / 1000) : null;

  // Ticks in the last 10 seconds before opening or closing.
  const lastSec = useRef<number | null>(null);
  const { tick } = audio;
  useEffect(() => {
    if (secs !== null && secs !== lastSec.current && secs > 0 && secs <= 10) tick(secs <= 5);
    lastSec.current = secs;
  }, [secs, tick]);
  const [ceremonyDone, setCeremonyDone] = useState(false);
  // Freeze the winners when the ceremony starts, so a late answer can't reshuffle the stage mid-show.
  const [frozen, setFrozen] = useState<Board["rows"] | null>(null);
  useEffect(() => {
    if (status === "closed" && board && !frozen) {
      const t = setTimeout(() => setFrozen(board.rows), 0);
      return () => clearTimeout(t);
    }
  }, [status, board, frozen]);

  if (!board)
    return (
      <div className="grid h-full place-items-center text-[2.5vh] text-rice/60">
        {error ? `⚠️ ${error}` : "Loading the quiz…"}
      </div>
    );

  const rows = board.rows;
  const total = closesAt !== null && board.opensAt ? closesAt - new Date(board.opensAt).getTime() : null;
  const pct = left !== null && total ? Math.max(0, Math.min(1, left / total)) : 1;
  const urgent = secs !== null && secs <= 30;

  /* ---------- Final ranking: the winners ceremony, then the rest of the top 10 ---------- */
  if (status === "closed") {
    const final = frozen ?? rows;
    const rest = final.slice(3, 10);
    return (
      <div className={`grid h-full min-h-0 gap-[1.5vw] transition-all duration-700 ${ceremonyDone && rest.length ? "grid-cols-[1fr_26%]" : "grid-cols-[1fr_0%]"}`}>
        <div className="min-h-0">
          <WinnersCeremony rows={final} title={board.title} audio={audio} autoStart controls={false} onDone={() => setCeremonyDone(true)} />
        </div>
        <ol className={`flex min-h-0 flex-col justify-center gap-[0.8vh] overflow-hidden ${ceremonyDone ? "opacity-100" : "opacity-0"} transition-opacity duration-700`}>
          {rest.length > 0 && <p className="mb-[0.5vh] font-display text-[2.4vh] font-bold text-turmeric">Also in the top 10</p>}
          {rest.map((r, i) => (
            <li key={r._id} className="flex items-center gap-[0.8vw] rounded-xl bg-white/5 px-[0.8vw] py-[0.8vh] ring-1 ring-white/10">
              <span className="w-[2vw] text-center font-display text-[2.3vh] text-turmeric">{i + 4}</span>
              <span className="min-w-0 flex-1 truncate text-[2vh] font-semibold">{r.name}</span>
              <span className="text-[2.1vh] font-bold">{r.score}</span>
            </li>
          ))}
          <p className="mt-[0.5vh] text-[1.5vh] text-rice/50">{board.total} players took part</p>
        </ol>
      </div>
    );
  }

  /* ---------- Before it opens, and while it runs ---------- */
  const waiting = status === "scheduled";
  return (
    <div className="grid h-full min-h-0 grid-cols-[1.1fr_1fr] items-center gap-[3vw]">
      <div className="min-w-0">
        <p className="chip bg-white/10 text-[1.6vh] text-turmeric">
          {waiting ? "🪔 Get ready" : status === "live" ? "🔴 Quiz is live" : "🟢 Quiz is open"}
        </p>
        <h2 className="mt-[1vh] font-display text-[min(4.2vw,7vh)] font-bold leading-tight text-gradient-sun">{board.title}</h2>
        <p className="text-[2vh] text-rice/70">
          {board.questionCount} questions · {board.maxScore} marks
        </p>

        <div className="mt-[3vh] flex items-center gap-[2vw]">
          {/* timer ring */}
          <div
            className={`grid aspect-square w-[min(15vw,26vh)] place-items-center rounded-full shadow-2xl ${urgent ? "animate-pulse" : ""}`}
            style={{
              background: `conic-gradient(${urgent ? "#e7004c" : "#f6b40e"} ${(waiting ? 1 : pct) * 100}%, rgb(255 255 255 / 0.1) 0)`,
            }}
          >
            <div className="grid aspect-square w-[86%] place-items-center rounded-full bg-cs-night text-center">
              <div>
                <p className="text-[1.5vh] uppercase tracking-[0.25em] text-rice/60">{waiting ? "Starts in" : "Time left"}</p>
                <p className="font-display text-[min(4.4vw,7.5vh)] font-bold leading-none tabular-nums">
                  {left !== null && now ? formatClock(left) : waiting ? "Soon" : "∞"}
                </p>
              </div>
            </div>
          </div>
          <div>
            <p className="font-display text-[min(4vw,7vh)] font-bold leading-none text-turmeric">{board.total}</p>
            <p className="text-[2vh] text-rice/70">{board.total === 1 ? "player has" : "players have"} finished</p>
          </div>
        </div>

        <div className="mt-[3vh]">
          <JoinQR path={`/quiz/${quizId}`} big />
        </div>
      </div>

      {/* live top 5 */}
      <div className="card min-w-0 self-center">
        <p className="font-display text-[2.6vh] font-bold text-turmeric">{waiting ? "📜 How it works" : "📈 Live top 5"}</p>
        {waiting ? (
          <ul className="mt-[1.5vh] space-y-[1vh] text-[2vh] text-rice/80">
            <li>📱 Scan the code and enter your name</li>
            <li>⚡ Answer fast — on a tie, the quicker player wins</li>
            <li>⏰ When the time is up, answers are sent automatically</li>
            <li>🏆 The final ranking appears right here</li>
          </ul>
        ) : rows.length === 0 ? (
          <p className="mt-[1.5vh] text-[2vh] text-rice/60">Waiting for the first player to finish…</p>
        ) : (
          <ol className="mt-[1.5vh] space-y-[0.8vh]">
            {rows.slice(0, 5).map((r, i) => (
              <li key={r._id} className="flex items-center gap-[1vw] rounded-xl bg-white/5 px-[1vw] py-[0.8vh]">
                <span className="w-[2.4vw] text-center text-[2.6vh]">{MEDALS[i] ?? <span className="font-display text-turmeric">{i + 1}</span>}</span>
                <span className="min-w-0 flex-1 truncate text-[2.1vh] font-semibold">{r.name}</span>
                <span className="text-[2.2vh] font-bold">
                  {r.score}
                  <span className="text-[0.7em] text-rice/40">/{r.maxScore}</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
