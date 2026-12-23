"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, OPTION_STYLES } from "@/lib/client";
import type { Question, Quiz } from "@/lib/types";
import { MediaPicker } from "./MediaPicker";
import { ArrowDown, ArrowLeft, ArrowUp, ChartColumn, Check, Plus, Trash2, X } from "lucide-react";

type Draft = Omit<Quiz, "_id" | "createdAt" | "opensAt" | "closesAt">;

let tmpId = 0;
const blankQuestion = (): Question => ({
  id: `new-${tmpId++}`,
  text: "",
  options: ["", "", "", ""],
  correctIndex: 0,
  points: 10,
  timeLimitSec: 30,
  videoId: null,
  explanation: "",
});

const SAMPLE: Question[] = [
  {
    ...blankQuestion(),
    text: "Thai Pongal marks the beginning of which Tamil month?",
    options: ["Chithirai", "Thai", "Aadi", "Margazhi"],
    correctIndex: 1,
    explanation: "Pongal is celebrated on the first day of Thai, when the sun begins its northward journey (Uttarayanam).",
  },
  {
    ...blankQuestion(),
    text: "What do families shout when the milk boils over the pot?",
    options: ["Vanakkam!", "Pongalo Pongal!", "Vazhga!", "Jaya Jaya!"],
    correctIndex: 1,
    explanation: "The overflowing pot symbolises abundance, and everyone cheers “Pongalo Pongal!”.",
  },
];

export function QuizEditor({ id }: { id?: string }) {
  const router = useRouter();
  const [quiz, setQuiz] = useState<Draft | null>(
    id ? null : { title: "", description: "", introVideoId: null, isActive: false, revealAnswers: false, questions: SAMPLE },
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (id) api<Quiz>(`/api/admin/quizzes/${id}`).then(setQuiz).catch((e) => setMsg({ ok: false, text: e.message }));
  }, [id]);

  if (!quiz) return <p className="animate-pulse text-rice/60">{msg?.text ?? "Loading…"}</p>;

  const setQ = (i: number, patch: Partial<Question>) =>
    setQuiz({ ...quiz, questions: quiz.questions.map((q, k) => (k === i ? { ...q, ...patch } : q)) });
  const move = (i: number, dir: -1 | 1) => {
    const qs = [...quiz.questions];
    const j = i + dir;
    if (j < 0 || j >= qs.length) return;
    [qs[i], qs[j]] = [qs[j], qs[i]];
    setQuiz({ ...quiz, questions: qs });
  };

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      // Drop temporary ids so the server assigns real ones.
      const body = { ...quiz, questions: quiz.questions.map((q) => ({ ...q, id: q.id.startsWith("new-") ? "" : q.id })) };
      if (id) {
        await api(`/api/admin/quizzes/${id}`, { method: "PUT", json: body });
        const fresh = await api<Quiz>(`/api/admin/quizzes/${id}`);
        setQuiz(fresh);
        setMsg({ ok: true, text: "Saved" });
      } else {
        const res = await api<{ _id: string }>("/api/admin/quizzes", { method: "POST", json: body });
        router.replace(`/admin/quizzes/${res._id}`);
      }
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const totalPoints = quiz.questions.reduce((a, q) => a + (Number(q.points) || 0), 0);

  return (
    <div className="pb-28">
      <Link href="/admin/quizzes" className="inline-flex items-center gap-1 text-sm text-rice/60 hover:text-rice"><ArrowLeft className="size-4" /> All quizzes</Link>
      <h1 className="mt-2 font-display text-3xl font-bold text-gradient-sun">{id ? "Edit quiz" : "New quiz"}</h1>

      <section className="card mt-6 grid gap-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <label className="label" htmlFor="qt">Quiz title</label>
          <input id="qt" className="input text-lg" value={quiz.title} placeholder="e.g. Pongal Trivia Blast" onChange={(e) => setQuiz({ ...quiz, title: e.target.value })} />
        </div>
        <div className="md:col-span-2">
          <label className="label" htmlFor="qd">Description</label>
          <textarea id="qd" rows={2} className="input" value={quiz.description} onChange={(e) => setQuiz({ ...quiz, description: e.target.value })} />
        </div>
        <MediaPicker kind="video" label="Intro video (optional, shown before the first question)" value={quiz.introVideoId} onChange={(v) => setQuiz({ ...quiz, introVideoId: v })} />
        <div className="flex flex-col gap-3">
          <label className="flex items-center gap-3">
            <input type="checkbox" className="h-5 w-5 accent-turmeric" checked={quiz.isActive} onChange={(e) => setQuiz({ ...quiz, isActive: e.target.checked })} />
            Live for participants
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" className="h-5 w-5 accent-turmeric" checked={quiz.revealAnswers} onChange={(e) => setQuiz({ ...quiz, revealAnswers: e.target.checked })} />
            Reveal correct answers on result pages
          </label>
          <p className="text-sm text-rice/50">{quiz.questions.length} questions · {totalPoints} points total</p>
        </div>
      </section>

      <div className="mt-6 space-y-5">
        {quiz.questions.map((q, i) => (
          <section key={q.id} className="card relative">
            <div className="mb-4 flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-turmeric to-saffron font-bold text-cs-deep">{i + 1}</span>
              <span className="font-display text-lg">Question {i + 1}</span>
              <div className="ml-auto flex gap-1">
                <button className="btn-ghost px-3 py-1 text-sm" onClick={() => move(i, -1)} disabled={i === 0} title="Move up" aria-label="Move up"><ArrowUp className="size-4" /></button>
                <button className="btn-ghost px-3 py-1 text-sm" onClick={() => move(i, 1)} disabled={i === quiz.questions.length - 1} title="Move down" aria-label="Move down"><ArrowDown className="size-4" /></button>
                <button
                  className="btn px-3 py-1 text-sm text-kumkum hover:bg-kumkum/10"
                  onClick={() => setQuiz({ ...quiz, questions: quiz.questions.filter((_, k) => k !== i) })}
                  title="Delete question"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>

            <textarea rows={2} className="input text-lg" placeholder="Type the question…" value={q.text} onChange={(e) => setQ(i, { text: e.target.value })} />

            <p className="label mt-4">Options — tap the circle to mark the correct answer</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((o, oi) => {
                const st = OPTION_STYLES[oi % OPTION_STYLES.length];
                const correct = q.correctIndex === oi;
                return (
                  <div key={oi} className={`flex items-center gap-2 rounded-xl p-1.5 ${correct ? "bg-sugarcane/25 ring-2 ring-sugarcane" : "bg-white/5"}`}>
                    <button
                      type="button"
                      onClick={() => setQ(i, { correctIndex: oi })}
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br ${st.bg} ${st.text} font-bold`}
                      title="Mark as correct"
                      aria-pressed={correct}
                    >
                      {correct ? <Check className="size-4" strokeWidth={3} /> : st.latin}
                    </button>
                    <input
                      className="w-full bg-transparent px-2 py-1.5 outline-none placeholder:text-rice/30"
                      placeholder={`Option ${st.latin}`}
                      value={o}
                      onChange={(e) => setQ(i, { options: q.options.map((x, k) => (k === oi ? e.target.value : x)) })}
                    />
                    {q.options.length > 2 && (
                      <button
                        type="button"
                        className="px-2 text-rice/40 hover:text-kumkum"
                        title="Remove option"
                        onClick={() =>
                          setQ(i, {
                            options: q.options.filter((_, k) => k !== oi),
                            correctIndex: q.correctIndex === oi ? 0 : q.correctIndex > oi ? q.correctIndex - 1 : q.correctIndex,
                          })
                        }
                      >
                        <X className="size-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {q.options.length < 6 && (
              <button className="mt-2 text-sm text-turmeric hover:underline" onClick={() => setQ(i, { options: [...q.options, ""] })}>
                <Plus className="size-4" /> Add option
              </button>
            )}

            <div className="mt-5 grid gap-4 md:grid-cols-[auto_auto_1fr]">
              <div>
                <label className="label">Points</label>
                <input type="number" min={1} max={100} className="input w-28" value={q.points} onChange={(e) => setQ(i, { points: Number(e.target.value) })} />
              </div>
              <div>
                <label className="label">{q.videoId ? "Answer timer after video (sec, 0 = none)" : "Timer (sec, 0 = none)"}</label>
                <input type="number" min={0} max={600} className="input w-36" value={q.timeLimitSec} onChange={(e) => setQ(i, { timeLimitSec: Number(e.target.value) })} />
              </div>
              <div>
                <label className="label">Explanation shown with the answer</label>
                <input className="input" value={q.explanation} placeholder="Why is this the answer? (optional)" onChange={(e) => setQ(i, { explanation: e.target.value })} />
              </div>
            </div>
            <div className="mt-4">
              <MediaPicker kind="video" label="Question video (optional). Players must watch it to the end before the answers unlock; the answer timer starts after it." value={q.videoId} onChange={(v) => setQ(i, { videoId: v })} />
            </div>
          </section>
        ))}
      </div>

      <button
        className="mt-5 w-full rounded-3xl border-2 border-dashed border-turmeric/40 py-6 font-display text-lg text-turmeric hover:bg-turmeric/10"
        onClick={() => setQuiz({ ...quiz, questions: [...quiz.questions, blankQuestion()] })}
      >
        <Plus className="size-4" /> Add question
      </button>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-cs-night/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-3">
          {msg && <span className={msg.ok ? "text-sugarcane" : "text-kumkum"}>{msg.text}</span>}
          <div className="ml-auto flex gap-2">
            {id && <Link href={`/admin/quizzes/${id}/answers`} className="btn-ghost"><ChartColumn className="size-4" /> Answers</Link>}
            <button className="btn-sun px-8" onClick={save} disabled={saving}>{saving ? "Saving…" : id ? "Save quiz" : "Create quiz"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
