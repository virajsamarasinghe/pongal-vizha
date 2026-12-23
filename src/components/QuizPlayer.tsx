"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Shell } from "./Shell";
import { WatchVideo } from "./WatchVideo";
import { api, OPTION_STYLES } from "@/lib/client";
import { useFestiveAudio } from "@/lib/useFestiveAudio";
import { clockOffset, formatClock, useServerNow } from "@/lib/useClock";
import type { PublicQuiz, QuizWindow } from "@/lib/types";

type Phase = "join" | "intro" | "play" | "submitting";
type LiveQuiz = PublicQuiz & QuizWindow;
/** What the server says when the quiz can't be played right now. */
type Gate = QuizWindow & { title: string; description: string; questionCount: number; error: string };

export function QuizPlayer({ id }: { id: string }) {
  const router = useRouter();
  const [quiz, setQuiz] = useState<LiveQuiz | null>(null);
  const [gate, setGate] = useState<Gate | null>(null);
  const [offset, setOffset] = useState(0);
  const [timeUp, setTimeUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("join");
  const [name, setName] = useState("");
  const [team, setTeam] = useState("");
  const [previous, setPrevious] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [deadline, setDeadline] = useState<number | null>(null);
  /** For a question with a video: answers unlock once it has been watched to the end. */
  const [watched, setWatched] = useState(true);
  const [now, setNow] = useState(0);
  const startedAt = useRef(0);
  const audio = useFestiveAudio(null);

  /**
   * Load the quiz. Before it opens / after it closes the server answers 403 with the timer,
   * which shows the waiting or closed screen. While playing, this only refreshes the closing
   * time (the host may extend or end the quiz early).
   */
  const load = useCallback(
    async (refreshOnly = false) => {
      const sent = Date.now();
      const res = await fetch(`/api/quizzes/${id}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (typeof data.serverNow === "number") setOffset(clockOffset(data.serverNow, sent));
      if (res.ok) {
        const q = data as LiveQuiz;
        if (refreshOnly) {
          setQuiz((cur) => (cur ? { ...cur, closesAt: q.closesAt, status: q.status } : q));
          return;
        }
        setQuiz(q);
        setGate(null);
        setName(localStorage.getItem("pv_name") ?? "");
        setTeam(localStorage.getItem("pv_team") ?? "");
        const prev = localStorage.getItem(`pv_done_${id}`);
        // The host may have cleared the answers to run the quiz again: forget a result that no longer exists.
        if (prev && (await fetch(`/api/submissions/${prev}`, { cache: "no-store" })).status === 404) {
          localStorage.removeItem(`pv_done_${id}`);
          setPrevious(null);
        } else setPrevious(prev);
      } else if (data.locked || data.closed) {
        if (refreshOnly) {
          // Closed by the host mid-quiz: the time-up handler sends the answers.
          setQuiz((cur) => (cur ? { ...cur, closesAt: data.closesAt, status: data.status } : cur));
          return;
        }
        setGate(data as Gate);
        setPrevious(localStorage.getItem(`pv_done_${id}`));
      } else if (!refreshOnly) setError(data.error || "Could not load the quiz");
    },
    [id],
  );

  useEffect(() => {
    const t = setTimeout(() => load().catch(() => setError("Can't reach the quiz right now. Please refresh.")), 0);
    return () => clearTimeout(t);
  }, [load]);

  const serverNow = useServerNow(offset, 500);

  const question = quiz?.questions[idx];

  /** Show question i and start its timer (if it has one). */
  const goTo = useCallback(
    (i: number) => {
      const q = quiz?.questions[i];
      setIdx(i);
      setSelected(null);
      setNow(Date.now());
      // With a video, the answer timer waits until the video has been watched.
      setWatched(!q?.videoId);
      setDeadline(q?.timeLimitSec && !q.videoId ? Date.now() + q.timeLimitSec * 1000 : null);
    },
    [quiz],
  );

  const submit = useCallback(
    async (final: Record<string, number | null>) => {
      if (!quiz) return;
      setPhase("submitting");
      try {
        const res = await api<{ submissionId: string }>(`/api/quizzes/${id}/submit`, {
          method: "POST",
          json: {
            name,
            team,
            durationMs: Date.now() - startedAt.current,
            answers: quiz.questions.map((q) => ({ questionId: q.id, selectedIndex: final[q.id] ?? null })),
          },
        });
        localStorage.setItem(`pv_done_${id}`, res.submissionId);
        router.push(`/result/${res.submissionId}`);
      } catch (e) {
        setError((e as Error).message);
        setPhase("play");
        // Too late even for the grace period: show the closed screen.
        if (/closed/i.test((e as Error).message)) await load();
      }
    },
    [quiz, id, name, team, router, load],
  );

  const lockAnswer = useCallback(
    (choice: number | null) => {
      if (!quiz || !question) return;
      const next = { ...answers, [question.id]: choice };
      setAnswers(next);
      if (choice !== null) audio.chime();
      else audio.thud();
      if (idx + 1 < quiz.questions.length) goTo(idx + 1);
      else {
        setDeadline(null);
        void submit(next);
      }
    },
    [quiz, question, answers, idx, submit, audio, goTo],
  );

  /** The quiz clock ran out: send what has been answered so far (including the current pick). */
  const onTimeUp = useCallback(() => {
    if (!quiz) return;
    setTimeUp(true);
    setDeadline(null);
    if (phase === "play" || phase === "intro") {
      const final = question && phase === "play" ? { ...answers, [question.id]: answers[question.id] ?? selected } : answers;
      audio.thud();
      void submit(final);
    } else if (phase === "join") {
      // Never started: just show the closed screen.
      void load(false);
    }
  }, [quiz, phase, question, answers, selected, audio, submit, load]);

  // Keep the latest handlers/selection for the timer callbacks.
  const latest = useRef({ lockAnswer, selected, onTimeUp });
  useEffect(() => {
    latest.current = { lockAnswer, selected, onTimeUp };
  });

  // Quiz clock: when the closing time passes, time is up for everyone at once.
  const closesAt = quiz?.closesAt ? new Date(quiz.closesAt).getTime() : null;
  useEffect(() => {
    if (closesAt === null) return;
    const t = setInterval(() => {
      if (Date.now() + offset >= closesAt) {
        clearInterval(t);
        latest.current.onTimeUp();
      }
    }, 300);
    return () => clearInterval(t);
  }, [closesAt, offset]);

  // While a timed quiz is open, check now and then whether the host extended or ended it.
  useEffect(() => {
    if (!quiz || closesAt === null) return;
    const t = setInterval(() => void load(true).catch(() => {}), 15000);
    return () => clearInterval(t);
  }, [quiz, closesAt, load]);

  // Waiting for the quiz to open: check again often, and right when the countdown ends.
  const opensAt = gate?.status === "scheduled" && gate.opensAt ? new Date(gate.opensAt).getTime() : null;
  useEffect(() => {
    if (gate?.status !== "scheduled") return;
    const t = setInterval(() => void load().catch(() => {}), opensAt && opensAt - (Date.now() + offset) < 6000 ? 1000 : 5000);
    return () => clearInterval(t);
  }, [gate, opensAt, offset, load]);

  // Per-question clock: when time is up, lock whatever is selected (or nothing).
  useEffect(() => {
    if (deadline === null) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= deadline) {
        clearInterval(t);
        latest.current.lockAnswer(latest.current.selected);
      }
    }, 250);
    return () => clearInterval(t);
  }, [deadline]);

  const timeLeft = deadline === null ? null : Math.max(0, Math.ceil((deadline - now) / 1000));

  // Tense ticks in the last five seconds.
  const { tick } = audio;
  useEffect(() => {
    if (timeLeft !== null && timeLeft > 0 && timeLeft <= 5) tick(true);
  }, [timeLeft, tick]);

  /** The question video reached the end (or could not load): unlock the answers and start their timer. */
  // WatchVideo calls this once per question (it is re-mounted for every question).
  const unlockAnswers = useCallback(() => {
    setWatched(true);
    if (question?.timeLimitSec) {
      setNow(Date.now());
      setDeadline(Date.now() + question.timeLimitSec * 1000);
    }
    audio.chime();
  }, [question, audio]);

  const startPlaying = () => {
    setPhase("play");
    goTo(0);
  };

  const begin = async () => {
    if (!name.trim()) return;
    localStorage.setItem("pv_name", name.trim());
    localStorage.setItem("pv_team", team.trim());
    await audio.enable().catch(() => {});
    startedAt.current = Date.now();
    if (quiz?.introVideoId) setPhase("intro");
    else startPlaying();
  };

  if (gate) {
    const waiting = gate.status === "scheduled";
    const left = opensAt && serverNow ? opensAt - serverNow : null;
    return (
      <Shell>
        <div className="card-rice relative overflow-hidden text-center">
          <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-turmeric via-saffron via-60% to-kumkum" />
          <p className="text-5xl">{waiting ? "🪔" : "⏰"}</p>
          <h1 className="mt-2 break-words font-display text-[clamp(1.5rem,6.5vw,1.875rem)] font-bold leading-tight text-maroon">{gate.title}</h1>
          {waiting ? (
            <>
              <p className="mt-2 text-cs-deep/70">{gate.questionCount} questions · get ready!</p>
              {left !== null ? (
                <>
                  <p className="mt-5 text-xs font-semibold uppercase tracking-[0.3em] text-cs-violet">Quiz starts in</p>
                  <p className="font-display text-[clamp(2.75rem,15vw,3.75rem)] font-extrabold tabular-nums text-cs-deep">{formatClock(left)}</p>
                </>
              ) : (
                <p className="mt-5 font-display text-xl text-cs-violet">The host will start it soon ✨</p>
              )}
              <p className="mt-3 text-sm text-cs-deep/60">Keep this page open — it opens by itself.</p>
            </>
          ) : (
            <>
              <p className="mt-2 font-display text-2xl text-kumkum">Time is up — this quiz has closed.</p>
              <p className="mt-1 text-cs-deep/70">The marks are in. See who topped the harvest!</p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {previous && <Link href={`/result/${previous}`} className="btn-sun">🎯 My result</Link>}
                <Link href={`/leaderboard/${id}`} className="btn-violet">🏆 Final ranking</Link>
              </div>
            </>
          )}
        </div>
      </Shell>
    );
  }

  if (error && !quiz)
    return (
      <Shell>
        <div className="card text-center">
          <p className="text-5xl">🪔</p>
          <p className="mt-3 font-display text-2xl text-turmeric">{error}</p>
          <Link href="/quiz" className="btn-ghost mt-5">← Back to quizzes</Link>
        </div>
      </Shell>
    );

  if (!quiz)
    return (
      <Shell>
        <p className="animate-pulse text-rice/60">Lighting the fire…</p>
      </Shell>
    );

  if (phase === "join")
    return (
      <Shell>
        <div className="card-rice relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-r from-turmeric via-saffron via-60% to-kumkum" />
          <p className="chip bg-cs-violet/10 text-cs-violet">{quiz.questions.length} questions</p>
          <h1 className="mt-3 break-words font-display text-[clamp(1.75rem,7.5vw,2.25rem)] font-bold leading-tight text-maroon">{quiz.title}</h1>
          {quiz.description && <p className="mt-2 text-cs-deep/70">{quiz.description}</p>}
          {closesAt !== null && serverNow > 0 && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-kumkum/10 px-3 py-1 text-sm font-semibold text-kumkum">
              ⏳ Closes in <span className="tabular-nums">{formatClock(closesAt - serverNow)}</span>
            </p>
          )}
          {previous ? (
            <div className="mt-5 rounded-2xl bg-turmeric/20 p-4">
              <p className="font-semibold text-cs-deep">You have already played this quiz. One try each! 🙏</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href={`/result/${previous}`} className="btn-violet text-sm">🎯 My result &amp; rank</Link>
                <Link href={`/leaderboard/${id}`} className="btn border border-cs-deep/20 text-sm text-cs-deep hover:bg-cs-deep/5">🏆 Ranking</Link>
              </div>
            </div>
          ) : (
          <form
            className="mt-5 grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              void begin();
            }}
          >
            <div>
              <label className="mb-1 block text-sm font-semibold text-cs-deep/80" htmlFor="name">Your name</label>
              <input
                id="name"
                required
                autoComplete="name"
                enterKeyHint="next"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-12 w-full rounded-xl border-2 border-cs-deep/15 bg-white px-4 py-2.5 text-base text-cs-deep outline-none focus:border-saffron"
                placeholder="e.g. Kavya"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-cs-deep/80" htmlFor="team">Team (optional)</label>
              <input
                id="team"
                maxLength={60}
                autoComplete="organization"
                enterKeyHint="go"
                value={team}
                onChange={(e) => setTeam(e.target.value)}
                className="min-h-12 w-full rounded-xl border-2 border-cs-deep/15 bg-white px-4 py-2.5 text-base text-cs-deep outline-none focus:border-saffron"
                placeholder="e.g. Team Karumbu"
              />
            </div>
            <button className="btn-violet min-h-12 py-3 text-lg sm:col-span-2" disabled={!name.trim()}>
              Let&apos;s go! 🚀
            </button>
          </form>
          )}
        </div>
      </Shell>
    );

  if (phase === "intro" && quiz.introVideoId)
    return (
      <Shell>
        <div className="card">
          <h2 className="font-display text-2xl text-turmeric">Watch first 🎬</h2>
          <video src={`/api/media/${quiz.introVideoId}`} controls autoPlay playsInline className="mt-4 w-full rounded-2xl bg-black" />
          <button className="btn-sun mt-5 w-full py-3" onClick={startPlaying}>Start the quiz ▶</button>
        </div>
      </Shell>
    );

  if (!question)
    return (
      <Shell>
        <p className="card">This quiz has no questions yet.</p>
      </Shell>
    );

  const progress = (idx / quiz.questions.length) * 100;
  const timePct = question.timeLimitSec && timeLeft !== null ? (timeLeft / question.timeLimitSec) * 100 : null;

  const quizLeft = closesAt !== null && serverNow ? closesAt - serverNow : null;
  const quizTotal = closesAt !== null && quiz.opensAt ? closesAt - new Date(quiz.opensAt).getTime() : null;

  if (timeUp || (phase === "submitting" && quizLeft !== null && quizLeft <= 0))
    return (
      <Shell>
        <div className="card text-center">
          <p className="text-6xl">⏰</p>
          <p className="mt-3 font-display text-3xl font-bold text-turmeric">Time&apos;s up!</p>
          <p className="mt-1 text-rice/70">{error ? `⚠️ ${error}` : "Sending your answers and counting your marks…"}</p>
        </div>
      </Shell>
    );

  return (
    <Shell compact>
      {quizLeft !== null && (
        <div
          className={`mb-2.5 flex items-center gap-2.5 rounded-2xl px-3 py-1.5 ring-1 sm:px-4 sm:py-2 ${
            quizLeft <= 30000 ? "animate-pulse bg-kumkum/20 ring-kumkum/50" : "bg-white/5 ring-white/10"
          }`}
        >
          <span className="whitespace-nowrap text-xs text-rice/70 sm:text-sm">
            ⏳<span className="hidden min-[380px]:inline"> Quiz closes in</span>
          </span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10 sm:h-2">
            <div
              className={`h-full rounded-full ${quizLeft <= 30000 ? "bg-kumkum" : "bg-gradient-to-r from-turmeric to-saffron"}`}
              style={{ width: `${quizTotal ? Math.max(0, Math.min(100, (quizLeft / quizTotal) * 100)) : 100}%` }}
            />
          </div>
          <span className="font-display text-lg font-bold tabular-nums sm:text-xl">{formatClock(quizLeft)}</span>
        </div>
      )}
      {/* Sugarcane-joint progress bar */}
      <div className="mb-[clamp(0.9rem,3dvh,1.5rem)] flex items-center gap-2.5">
        <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-white/10 sm:h-4">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sugarcane via-turmeric to-saffron transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
          <div className="absolute inset-0 flex">
            {quiz.questions.map((q) => (
              <span key={q.id} className="flex-1 border-r-2 border-cs-night/60 last:border-0" />
            ))}
          </div>
        </div>
        <span className="text-sm font-semibold tabular-nums text-rice/80">
          {idx + 1}/{quiz.questions.length}
        </span>
      </div>

      <div key={question.id} className="animate-pop">
        <div className="card relative">
          {timePct !== null && (
            <div
              className="absolute -top-4 right-3 grid size-12 place-items-center rounded-full text-base font-bold shadow-lg sm:-top-5 sm:right-5 sm:size-14 sm:text-lg"
              style={{
                background: `conic-gradient(${timeLeft! <= 5 ? "#e7004c" : "#f6b40e"} ${timePct}%, rgb(255 255 255 / 0.12) 0)`,
              }}
              aria-label={`${timeLeft} seconds left`}
            >
              <span className="grid size-[2.35rem] place-items-center rounded-full bg-cs-deep tabular-nums sm:size-11">{timeLeft}</span>
            </div>
          )}
          <p className="text-[11px] uppercase tracking-[0.25em] text-turmeric sm:text-xs">
            Question {idx + 1} · {question.points} pts
          </p>
          <h2 className="mt-1.5 break-words pr-12 font-display text-[clamp(1.05rem,min(3.4vw+0.45rem,5.2dvh),1.875rem)] font-bold leading-snug sm:pr-14">
            {question.text}
          </h2>
          {question.videoId && <WatchVideo key={question.id} src={`/api/media/${question.videoId}`} watched={watched} onWatched={unlockAnswers} />}
        </div>

        {!watched && (
          <p className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-white/5 px-4 py-3 text-center text-sm text-turmeric-soft ring-1 ring-turmeric/30">
            🔒 Watch the video to the end to unlock the answers
          </p>
        )}
        <div
          className={`mt-[clamp(0.75rem,2.4dvh,1.25rem)] grid gap-2.5 sm:grid-cols-2 sm:gap-3 transition ${watched ? "" : "pointer-events-none opacity-35 blur-[1px]"}`}
          aria-disabled={!watched}
        >
          {question.options.map((opt, i) => {
            const s = OPTION_STYLES[i % OPTION_STYLES.length];
            const active = selected === i;
            return (
              <button
                key={i}
                onClick={() => watched && setSelected(i)}
                disabled={!watched}
                className={`group flex min-h-[clamp(2.75rem,9dvh,3.5rem)] items-center gap-3 rounded-2xl bg-gradient-to-br ${s.bg} ${s.text} px-3 py-2.5 text-left text-[clamp(0.9rem,min(2.6vw+0.45rem,4.4dvh),1.125rem)] font-semibold leading-snug shadow-lg transition sm:gap-4 sm:p-4
                  ${active ? `scale-[1.015] ring-4 ${s.ring} ring-offset-2 ring-offset-cs-deep sm:ring-offset-4` : "opacity-90 hover:-translate-y-0.5 hover:opacity-100"}
                  ${selected !== null && !active ? "opacity-60" : ""}`}
                aria-pressed={active}
              >
                <span className="grid size-9 shrink-0 rotate-45 place-items-center rounded-lg bg-white/25 font-display text-lg sm:size-11 sm:text-xl">
                  <span className="-rotate-45">{s.latin}</span>
                </span>
                <span className="min-w-0 flex-1 break-words">{opt}</span>
                {active && <span className="text-xl sm:text-2xl">✔</span>}
              </button>
            );
          })}
        </div>

        {error && <p className="mt-4 text-kumkum">⚠️ {error}</p>}

        {/* the action stays reachable under the thumb, however long the question is */}
        <div className="sticky bottom-0 z-20 -mx-4 mt-3 bg-gradient-to-t from-cs-night via-cs-night/85 to-transparent px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-5 sm:-mx-5 sm:flex sm:justify-end sm:px-5">
          <button
            className="btn-sun min-h-13 w-full px-8 py-3 text-lg sm:w-auto"
            disabled={!watched || selected === null || phase === "submitting"}
            onClick={() => lockAnswer(selected)}
          >
            {phase === "submitting" ? "Sending…" : idx + 1 === quiz.questions.length ? "Finish 🎉" : "Lock answer →"}
          </button>
        </div>
      </div>
    </Shell>
  );
}
