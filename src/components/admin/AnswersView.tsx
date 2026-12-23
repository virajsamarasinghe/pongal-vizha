"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, formatDuration, OPTION_STYLES } from "@/lib/client";
import type { Quiz, Submission } from "@/lib/types";
import { ArrowLeft, CircleCheck, CircleX, Download, Eraser, ExternalLink, Eye, EyeOff, Minus, Trophy } from "lucide-react";

/** Admin "answer section": per-question stats and every participant's answers, live. */
export function AnswersView({ id }: { id: string }) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [subs, setSubs] = useState<Submission[]>([]);
  const [tab, setTab] = useState<"questions" | "people">("questions");

  const load = () => {
    void api<Quiz>(`/api/admin/quizzes/${id}`).then(setQuiz);
    void api<Submission[]>(`/api/admin/quizzes/${id}/submissions`).then(setSubs);
  };
  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!quiz) return <p className="animate-pulse text-rice/60">Loading…</p>;

  const toggleReveal = async () => {
    setQuiz({ ...quiz, revealAnswers: !quiz.revealAnswers });
    await api(`/api/admin/quizzes/${id}`, { method: "PATCH", json: { revealAnswers: !quiz.revealAnswers } });
  };

  const clearAll = async () => {
    if (!confirm(`Delete all ${subs.length} answers for this quiz? (e.g. after a rehearsal)`)) return;
    await api(`/api/admin/quizzes/${id}/submissions`, { method: "DELETE" });
    load();
  };

  const avg = subs.length ? subs.reduce((a, s) => a + s.score, 0) / subs.length : 0;
  const max = subs[0]?.maxScore ?? quiz.questions.reduce((a, q) => a + q.points, 0);

  const exportCsv = () => {
    const header = ["Name", "Team", "Score", "Max", "Time (s)", ...quiz.questions.map((_, i) => `Q${i + 1}`)];
    const lines = subs.map((s) => {
      const by = new Map(s.answers.map((a) => [a.questionId, a]));
      return [
        s.name,
        s.team,
        s.score,
        s.maxScore,
        Math.round(s.durationMs / 1000),
        ...quiz.questions.map((q) => {
          const a = by.get(q.id);
          return a?.selectedIndex == null ? "" : `${q.options[a.selectedIndex] ?? ""}${a.correct ? " ✔" : ""}`;
        }),
      ];
    });
    const csv = [header, ...lines].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${quiz.title.replace(/[^\w]+/g, "-")}-answers.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <Link href="/admin/quizzes" className="inline-flex items-center gap-1 text-sm text-rice/60 hover:text-rice"><ArrowLeft className="size-4" /> All quizzes</Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-gradient-sun">Answers · {quiz.title}</h1>
          <p className="text-sm text-rice/60">Updates live every 5 seconds.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={toggleReveal} className={quiz.revealAnswers ? "btn-kumkum" : "btn-sun"}>
            {quiz.revealAnswers ? <><EyeOff className="size-4" /> Hide answers from players</> : <><Eye className="size-4" /> Reveal answers to players</>}
          </button>
          <button onClick={exportCsv} className="btn-ghost" disabled={!subs.length}><Download className="size-4" /> CSV</button>
          <a href={`/leaderboard/${id}`} target="_blank" className="btn-ghost"><Trophy className="size-4" /> Board <ExternalLink className="size-3 opacity-60" /></a>
          <button onClick={clearAll} className="btn text-kumkum hover:bg-kumkum/10" disabled={!subs.length}><Eraser className="size-4" /> Clear answers</button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { k: "Players", v: subs.length, c: "from-cs-violet to-cs-deep" },
          { k: "Average", v: `${avg.toFixed(1)} / ${max}`, c: "from-sugarcane to-leaf" },
          { k: "Top score", v: subs[0] ? `${subs[0].score}` : "—", c: "from-turmeric to-saffron text-cs-deep" },
          { k: "Questions", v: quiz.questions.length, c: "from-kumkum to-maroon" },
        ].map((x) => (
          <div key={x.k} className={`rounded-2xl bg-gradient-to-br ${x.c} p-4 shadow-lg`}>
            <p className="text-xs uppercase tracking-wider opacity-80">{x.k}</p>
            <p className="font-display text-3xl font-bold">{x.v}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 inline-flex rounded-full bg-white/5 p-1">
        {(["questions", "people"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-sm ${tab === t ? "bg-turmeric font-semibold text-cs-deep" : ""}`}
          >
            {t === "questions" ? "By question" : "By participant"}
          </button>
        ))}
      </div>

      {tab === "questions" && (
        <div className="mt-4 space-y-4">
          {quiz.questions.map((q, qi) => {
            const counts = q.options.map(() => 0);
            let blank = 0;
            for (const s of subs) {
              const a = s.answers.find((x) => x.questionId === q.id);
              if (a?.selectedIndex == null) blank++;
              else counts[a.selectedIndex]++;
            }
            const correctPct = subs.length ? Math.round((counts[q.correctIndex] / subs.length) * 100) : 0;
            return (
              <div key={q.id} className="card">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold"><span className="text-turmeric">Q{qi + 1}.</span> {q.text}</p>
                  <span className={`chip shrink-0 ${correctPct >= 50 ? "bg-sugarcane" : "bg-kumkum"} text-white`}>{correctPct}% correct</span>
                </div>
                <div className="mt-3 space-y-2">
                  {q.options.map((o, oi) => {
                    const pct = subs.length ? (counts[oi] / subs.length) * 100 : 0;
                    const st = OPTION_STYLES[oi % OPTION_STYLES.length];
                    return (
                      <div key={oi} className="flex items-center gap-3 text-sm">
                        <span className="w-6 font-bold text-turmeric-soft">{st.latin}</span>
                        <div className="relative h-8 flex-1 overflow-hidden rounded-lg bg-white/5">
                          <div className={`absolute inset-y-0 left-0 bg-gradient-to-r ${st.bg} opacity-80 transition-all`} style={{ width: `${pct}%` }} />
                          <span className="relative flex h-full items-center px-3">
                            {o} {oi === q.correctIndex && <CircleCheck className="ml-2 size-4 text-sugarcane" strokeWidth={2.5} />}
                          </span>
                        </div>
                        <span className="w-10 text-right tabular-nums">{counts[oi]}</span>
                      </div>
                    );
                  })}
                  {blank > 0 && <p className="text-xs text-rice/50">{blank} ran out of time / skipped</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === "people" && (
        <div className="card mt-4 overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="bg-white/5 text-left text-rice/70">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Team</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Time</th>
                {quiz.questions.map((_, i) => (
                  <th key={i} className="px-2 py-3 text-center">Q{i + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subs.map((s, i) => {
                const by = new Map(s.answers.map((a) => [a.questionId, a]));
                return (
                  <tr key={s._id} className="border-t border-white/5">
                    <td className="px-4 py-2 text-turmeric">{i + 1}</td>
                    <td className="px-4 py-2 font-semibold">{s.name}</td>
                    <td className="px-4 py-2 text-rice/60">{s.team}</td>
                    <td className="px-4 py-2 font-bold">{s.score}<span className="text-rice/40">/{s.maxScore}</span></td>
                    <td className="px-4 py-2 text-rice/60">{formatDuration(s.durationMs)}</td>
                    {quiz.questions.map((q) => {
                      const a = by.get(q.id);
                      return (
                        <td key={q.id} className="px-2 py-2 text-center" title={a?.selectedIndex != null ? q.options[a.selectedIndex] : "No answer"}>
                          {a?.selectedIndex == null ? <Minus className="mx-auto size-4 text-rice/30" /> : a.correct ? <CircleCheck className="mx-auto size-5 text-sugarcane" /> : <CircleX className="mx-auto size-5 text-kumkum" />}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
              {!subs.length && (
                <tr>
                  <td colSpan={5 + quiz.questions.length} className="px-4 py-8 text-center text-rice/50">No answers yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
