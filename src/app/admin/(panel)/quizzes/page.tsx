"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { clockOffset, useServerNow } from "@/lib/useClock";
import { QuizTimer } from "@/components/admin/QuizTimer";
import type { EventSettings, Quiz } from "@/lib/types";
import { ChartColumn, ExternalLink, Eye, EyeOff, ListChecks, PencilLine, Plus, Trash2, Trophy } from "lucide-react";

type Row = Quiz & { submissionCount: number };

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className="flex items-center gap-2 text-sm" aria-pressed={on}>
      <span className={`relative h-6 w-11 rounded-full transition ${on ? "bg-sugarcane" : "bg-white/20"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-rice shadow transition-all ${on ? "left-[1.4rem]" : "left-0.5"}`} />
      </span>
      {label}
    </button>
  );
}

export default function QuizzesAdmin() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [screenQuizId, setScreenQuizId] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const now = useServerNow(offset, 500);
  const load = () => api<Row[]>("/api/admin/quizzes").then(setRows);
  useEffect(() => {
    const sent = Date.now();
    void load();
    // the server clock (so the timers here match the players' phones) and what the projector shows
    api<{ serverNow: number }>("/api/event").then((e) => setOffset(clockOffset(e.serverNow, sent)));
    api<EventSettings>("/api/admin/settings").then((s) => setScreenQuizId(s.screenQuizId));
    // answer counts keep coming in while a quiz runs
    const t = setInterval(() => void load(), 5000);
    return () => clearInterval(t);
  }, []);

  const patch = async (id: string, body: Partial<Quiz>) => {
    setRows((r) => r?.map((q) => (q._id === id ? { ...q, ...body } : q)) ?? null);
    await api(`/api/admin/quizzes/${id}`, { method: "PATCH", json: body });
  };

  const remove = async (q: Row) => {
    if (!confirm(`Delete “${q.title}” and its ${q.submissionCount} answers?`)) return;
    await api(`/api/admin/quizzes/${q._id}`, { method: "DELETE" });
    await load();
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-gradient-sun">Quizzes</h1>
          <p className="text-sm text-rice/60">
            Build quizzes, start the timer, and the projector shows the countdown and then the final ranking.
          </p>
        </div>
        <Link href="/admin/quizzes/new" className="btn-sun"><Plus className="size-4" /> New quiz</Link>
      </div>

      <div className="mt-6 space-y-4">
        {rows?.map((q) => (
          <div key={q._id} className="card">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-bold">{q.title}</h2>
                {q.isActive ? <span className="chip bg-sugarcane text-white"><Eye className="size-3.5" /> Visible</span> : <span className="chip bg-white/10"><EyeOff className="size-3.5" /> Draft</span>}
              </div>
              <p className="text-sm text-rice/60">
                {q.questions.length} questions · {q.submissionCount} answers
              </p>
              <div className="mt-3 flex flex-wrap gap-5">
                <Toggle on={q.isActive} onClick={() => patch(q._id, { isActive: !q.isActive })} label="Live for participants" />
                <Toggle on={q.revealAnswers} onClick={() => patch(q._id, { revealAnswers: !q.revealAnswers })} label="Reveal answers" />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/admin/quizzes/${q._id}`} className="btn-ghost text-sm"><PencilLine className="size-4" /> Edit</Link>
              <Link href={`/admin/quizzes/${q._id}/answers`} className="btn-violet text-sm"><ChartColumn className="size-4" /> Answers</Link>
              <a href={`/leaderboard/${q._id}`} target="_blank" className="btn-ghost text-sm"><Trophy className="size-4" /> Board <ExternalLink className="size-3 opacity-60" /></a>
              <button onClick={() => remove(q)} className="btn text-sm text-kumkum hover:bg-kumkum/10" title="Delete quiz" aria-label="Delete quiz"><Trash2 className="size-4" /></button>
            </div>
          </div>
          <QuizTimer
            quiz={q}
            now={now}
            onScreen={screenQuizId === q._id}
            submissionCount={q.submissionCount}
            onChanged={(updated) => setRows((r) => r?.map((x) => (x._id === updated._id ? { ...x, ...updated } : x)) ?? null)}
            onScreenChange={setScreenQuizId}
            onAnswersCleared={() => void load()}
          />
          </div>
        ))}
        {rows && rows.length === 0 && (
          <div className="card text-center">
            <ListChecks className="mx-auto size-10 text-turmeric" strokeWidth={1.5} />
            <p className="mt-2 text-rice/70">No quizzes yet — create the first one!</p>
          </div>
        )}
        {!rows && <p className="animate-pulse text-rice/60">Loading…</p>}
      </div>
    </div>
  );
}
