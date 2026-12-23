"use client";

import { Bi } from "./Bilingual";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "./Shell";
import { PongalPot } from "./PongalPot";
import { Petals } from "./Petals";
import { formatDuration, OPTION_STYLES } from "@/lib/client";
import { clockOffset, formatClock, useServerNow } from "@/lib/useClock";
import type { QuizWindow } from "@/lib/types";

type Result = QuizWindow & {
  total: number;
  serverNow: number;
  _id: string;
  quizId: string;
  quizTitle: string;
  name: string;
  team: string;
  score: number;
  maxScore: number;
  durationMs: number;
  rank: number;
  revealAnswers: boolean;
  questions: {
    id: string;
    text: string;
    options: string[];
    selectedIndex: number | null;
    correct: boolean | null;
    correctIndex: number | null;
    explanation: string;
    points: number;
  }[];
};

function verdict(pct: number) {
  if (pct >= 0.9) return { ta: "அருமை!", word: "Brilliant!", en: "Sweet as sakkarai pongal! You're a Pongal legend." };
  if (pct >= 0.7) return { ta: "சூப்பர்!", word: "Super!", en: "A bountiful harvest — brilliant work!" };
  if (pct >= 0.4) return { ta: "நல்லது!", word: "Well done!", en: "Good crop! The pot is warming up." };
  return { ta: "முயற்சி!", word: "Nice try!", en: "Every harvest starts with a seed. Great effort!" };
}

export function ResultView({ id }: { id: string }) {
  const [r, setR] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const now = useServerNow(offset, 1000);

  // Poll so the rank stays current while others finish, and answers appear the moment the host reveals them.
  useEffect(() => {
    let stop = false;
    const load = async () => {
      const sent = Date.now();
      try {
        const res = await fetch(`/api/submissions/${id}`, { cache: "no-store" });
        const d = await res.json();
        if (stop) return;
        if (!res.ok) throw new Error(d.error || "Could not load your result");
        setOffset(clockOffset(d.serverNow, sent));
        setR(d);
      } catch (e) {
        if (!stop) setError((e as Error).message);
      }
    };
    const first = setTimeout(load, 0);
    const t = setInterval(load, 5000);
    return () => {
      stop = true;
      clearTimeout(first);
      clearInterval(t);
    };
  }, [id]);

  if (error && !r)
    return (
      <Shell>
        <p className="card text-kumkum">⚠️ {error}</p>
      </Shell>
    );
  if (!r)
    return (
      <Shell>
        <p className="animate-pulse text-rice/60">Counting your harvest…</p>
      </Shell>
    );

  const pct = r.maxScore ? r.score / r.maxScore : 0;
  const v = verdict(pct);
  const closesAt = r.closesAt ? new Date(r.closesAt).getTime() : null;
  // Final once the quiz has closed (by its clock, even before the next refresh).
  const final = r.status === "closed" || (closesAt !== null && now >= closesAt);
  const medal = r.rank === 1 ? "🥇" : r.rank === 2 ? "🥈" : r.rank === 3 ? "🥉" : "🏅";

  return (
    <Shell>
      {pct >= 0.4 && <Petals count={70} />}
      <div className="card-rice relative overflow-hidden text-center">
        <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-turmeric via-saffron to-kumkum" />
        <p className="text-sm font-semibold uppercase tracking-widest text-cs-violet">{r.quizTitle}</p>
        <div className="mx-auto -mt-4 w-[clamp(7rem,34vw,10rem)]">
          <PongalPot heat={0.3 + pct * 0.7} overflow={pct >= 0.7} />
        </div>
        <Bi ta={v.ta} en={v.word} className="block font-display text-4xl font-bold text-maroon" />
        <p className="text-cs-deep/70">{v.en}</p>
        <p className="mt-3 font-display text-[clamp(3rem,15vw,3.75rem)] font-extrabold leading-none text-cs-deep">
          {r.score}
          <span className="text-2xl text-cs-deep/50"> / {r.maxScore}</span>
        </p>
        {/* rank: live while the quiz is open, final when it closes */}
        <div className={`mx-auto mt-5 max-w-sm rounded-2xl p-4 ${final ? "bg-gradient-to-br from-turmeric to-saffron" : "bg-cs-violet/10"}`}>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cs-deep/70">
            {final ? "🏁 Final rank" : "📈 Live rank"}
          </p>
          <p className="font-display text-[clamp(2.25rem,12vw,3rem)] font-extrabold text-cs-deep">
            {medal} #{r.rank}
            <span className="text-xl font-semibold text-cs-deep/60"> of {r.total}</span>
          </p>
          {!final && closesAt !== null && now > 0 && (
            <p className="mt-1 text-sm text-cs-deep/70">
              Others are still playing — final ranking in <b className="tabular-nums">{formatClock(closesAt - now)}</b>
            </p>
          )}
          {!final && closesAt === null && <p className="mt-1 text-sm text-cs-deep/70">Updates as more players finish.</p>}
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2 text-sm">
          <span className="chip bg-sugarcane text-white">⏱ {formatDuration(r.durationMs)}</span>
          <span className="chip max-w-full bg-turmeric text-cs-deep"><span className="truncate">🙋 {r.name}{r.team ? ` · ${r.team}` : ""}</span></span>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href={`/leaderboard/${r.quizId}`} className="btn-violet min-h-12 w-full sm:w-auto">🏆 {final ? "Watch the winners ceremony" : "Live ranking"}</Link>
          <Link href="/quiz" className="btn min-h-12 w-full border border-cs-deep/20 text-cs-deep hover:bg-cs-deep/5 sm:w-auto">More quizzes</Link>
        </div>
      </div>

      <h2 className="mt-8 font-display text-[clamp(1.6rem,7vw,1.875rem)] font-bold">
        <span className="text-gradient-sun">Answers</span> 📜
      </h2>
      {!r.revealAnswers ? (
        <div className="card mt-4 text-center">
          <p className="text-4xl">🪔</p>
          <p className="mt-2 font-display text-xl text-turmeric">The answers are still simmering…</p>
          <p className="text-sm text-rice/70">The host will reveal them soon — this page updates by itself.</p>
        </div>
      ) : (
        <ol className="mt-4 space-y-4">
          {r.questions.map((q, qi) => (
            <li key={q.id} className={`card border-l-[6px] ${q.correct ? "border-l-sugarcane" : "border-l-kumkum"}`}>
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 break-words font-semibold">
                  <span className="text-turmeric">Q{qi + 1}.</span> {q.text}
                </p>
                <span className={`chip shrink-0 ${q.correct ? "bg-sugarcane text-white" : "bg-kumkum text-white"}`}>
                  {q.correct ? `+${q.points}` : q.selectedIndex === null ? "No answer" : "Missed"}
                </span>
              </div>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.options.map((o, i) => {
                  const isCorrect = i === q.correctIndex;
                  const isMine = i === q.selectedIndex;
                  return (
                    <li
                      key={i}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${
                        isCorrect
                          ? "bg-sugarcane/30 ring-2 ring-sugarcane"
                          : isMine
                            ? "bg-kumkum/25 ring-2 ring-kumkum"
                            : "bg-white/5"
                      }`}
                    >
                      <span className="font-bold text-turmeric-soft">{OPTION_STYLES[i % OPTION_STYLES.length].latin}</span>
                      <span className="min-w-0 flex-1 break-words">{o}</span>
                      {isCorrect && <span>✅</span>}
                      {isMine && !isCorrect && <span>❌</span>}
                      {isMine && <span className="text-xs text-rice/60">you</span>}
                    </li>
                  );
                })}
              </ul>
              {q.explanation && <p className="mt-3 rounded-xl bg-turmeric/10 p-3 text-sm text-turmeric-soft">💡 {q.explanation}</p>}
            </li>
          ))}
        </ol>
      )}
    </Shell>
  );
}
