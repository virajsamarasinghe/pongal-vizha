"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/client";
import { clockOffset, useServerNow } from "@/lib/useClock";
import { QuizCardStatus, type QuizListItem } from "@/components/QuizCardStatus";

type Data = { locked: boolean; startAt: string | null; serverNow: number; quizzes: QuizListItem[] };

export default function QuizList() {
  const [data, setData] = useState<Data | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const now = useServerNow(offset, 1000);

  useEffect(() => {
    const load = () => {
      const sent = Date.now();
      return api<Data>("/api/quizzes")
        .then((d) => {
          setOffset(clockOffset(d.serverNow, sent));
          setData(d);
        })
        .catch((e) => setError(e.message));
    };
    load();
    const id = setInterval(load, 8000);
    return () => clearInterval(id);
  }, []);

  return (
    <Shell>
      <h1 className="font-display text-[clamp(2rem,9vw,2.25rem)] font-bold">
        <span className="text-gradient-sun">Quiz Arena</span> 🎯
      </h1>
      <p className="mt-1 text-rice/70">Pick a challenge, test your Pongal wisdom and climb the leaderboard.</p>

      {error && <p className="card mt-6 text-kumkum">⚠️ {error}</p>}
      {!data && !error && <p className="mt-6 animate-pulse text-rice/60">Stirring the pot…</p>}

      {data?.locked && (
        <div className="card mt-6 border-turmeric/40">
          <p className="font-display text-xl text-turmeric">🔒 Quizzes open when the celebration begins</p>
          <p className="text-sm text-rice/70">
            {data.startAt
              ? `Starts ${new Date(data.startAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.`
              : "The start time will be announced soon."}{" "}
            <Link href="/" className="text-turmeric underline">Watch the countdown</Link>
          </p>
        </div>
      )}

      <div className="mt-5 grid gap-3 sm:mt-6 sm:grid-cols-2 sm:gap-4">
        {data?.quizzes.map((q, i) => (
          <div
            key={q._id}
            className="group relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/10 to-white/[0.02] p-[clamp(1rem,4.5vw,1.5rem)] shadow-xl transition hover:-translate-y-1 hover:border-turmeric/50"
          >
            <span
              className={`absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl ${
                ["bg-turmeric/40", "bg-kumkum/40", "bg-sugarcane/50", "bg-cs-violet/50"][i % 4]
              }`}
            />
            <p className="chip bg-white/10 text-turmeric-soft">{q.questionCount} questions</p>
            <h2 className="mt-2.5 break-words font-display text-[clamp(1.3rem,5.6vw,1.5rem)] font-bold leading-tight">{q.title}</h2>
            {q.description && <p className="mt-1 line-clamp-3 text-sm text-rice/70">{q.description}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <QuizCardStatus q={q} now={now} />
              {q.status !== "closed" && <Link href={`/leaderboard/${q._id}`} className="btn-ghost">🏆 Ranking</Link>}
            </div>
          </div>
        ))}
      </div>
      {data && data.quizzes.length === 0 && (
        <p className="card mt-6 text-rice/70">No quizzes are live yet. The organisers are still cooking! 🍚</p>
      )}
    </Shell>
  );
}
