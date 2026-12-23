"use client";

import { useEffect, useState } from "react";
import type { EventSettings } from "@/lib/types";
import { Kolam, Sun, Thoranam } from "./Decor";
import { PongalPot } from "./PongalPot";
import { Sky } from "./Scene";
import { QuizCardStatus, type QuizListItem } from "./QuizCardStatus";

type QuizItem = QuizListItem;

function split(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

const STEPS = [
  { icon: "🙋", ta: "பெயர்", en: "Enter your name" },
  { icon: "🎯", ta: "பதில்", en: "Answer quickly" },
  { icon: "🏆", ta: "வெற்றி", en: "Top the leaderboard" },
];

const CARD_TONES = ["from-turmeric/30 to-saffron/10", "from-kumkum/30 to-maroon/10", "from-sugarcane/35 to-leaf/10", "from-cs-violet/40 to-cs-deep/10"];

/** The page players open on their phones (via the QR on the projector). */
export function PlayerWelcome() {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(0);
  const [quizzes, setQuizzes] = useState<QuizItem[] | null>(null);
  const [locked, setLocked] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const t0 = Date.now();
        const [ev, qz] = await Promise.all([
          fetch("/api/event", { cache: "no-store" }).then((r) => r.json()),
          fetch("/api/quizzes", { cache: "no-store" }).then((r) => r.json()),
        ]);
        if (!alive) return;
        const rtt = Date.now() - t0;
        setOffset(ev.serverNow + rtt / 2 - Date.now());
        setNow(Date.now());
        setSettings(ev.settings);
        setQuizzes(qz.quizzes ?? []);
        setLocked(!!qz.locked);
        setError(null);
      } catch {
        if (alive) setError("Can't reach the celebration right now. Pull to refresh in a moment.");
      }
    };
    load();
    const id = setInterval(load, 10000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const startAt = settings?.startAt ? new Date(settings.startAt).getTime() : null;
  const remaining = startAt ? startAt - (now + offset) : null;
  const started = remaining !== null && remaining <= 0;
  // The lock lifts at start time; reflect that immediately instead of waiting for the next poll.
  const isLocked = locked && !started;
  const parts = split(remaining ?? 0);
  const dawn = remaining === null ? 0.3 : started ? 1 : Math.min(1, Math.max(0.1, 1 - remaining / (6 * 3600000)));

  return (
    <main className="kolam-dots relative flex min-h-screen flex-1 flex-col overflow-x-hidden">
      <Sky dawn={dawn} />
      <Thoranam className="h-16 opacity-90" />
      <Kolam className="pointer-events-none absolute -right-24 top-28 h-72 w-72 animate-spin-slow opacity-10" color="#f6b40e" />

      <div className="relative z-10 mx-auto w-full max-w-xl flex-1 px-5 pb-10 pt-20 text-center">
        {/* greeting */}
        <div className="relative mx-auto h-44 w-44">
          <Sun className="absolute inset-x-6 top-0 animate-glow" />
          <PongalPot heat={started ? 1 : 0.6} overflow={started} className="absolute inset-x-0 -bottom-4 w-full" />
        </div>
        <h1 className="mt-6 font-display text-4xl font-bold leading-tight sm:text-5xl">
          <span className="text-gradient-sun">இனிய பொங்கல்</span>
          <span className="block font-display text-2xl text-turmeric-soft">நல்வாழ்த்துக்கள்!</span>
        </h1>
        <p className="mt-3 text-lg font-semibold">{settings?.title ?? "Pongal Vizha"}</p>
        <p className="text-sm text-rice/70">Welcome! Join the Pongal quiz, play from your phone and race your teammates to the top. 🌾</p>

        {error && <p className="card mt-6 text-kumkum">⚠️ {error}</p>}

        {/* waiting for the start */}
        {settings && isLocked && (
          <div className="card mt-8">
            {startAt ? (
              <>
                <p className="text-xs uppercase tracking-[0.3em] text-rice/70">Quiz opens in</p>
                <div className="mt-3 flex justify-center gap-2">
                  {(["d", "h", "m", "s"] as const)
                    .filter((k) => k !== "d" || parts.d > 0)
                    .map((k) => (
                      <div key={k} className="w-16 rounded-2xl bg-gradient-to-b from-cs-violet/70 to-maroon/70 py-2 shadow-lg">
                        <span key={`${k}-${parts[k]}`} className="tick-flip block font-display text-3xl font-bold tabular-nums">
                          {String(parts[k]).padStart(2, "0")}
                        </span>
                        <span className="text-[10px] uppercase tracking-wider text-turmeric-soft">
                          {{ d: "days", h: "hours", m: "mins", s: "secs" }[k]}
                        </span>
                      </div>
                    ))}
                </div>
                <p className="mt-3 text-sm text-rice/70">Keep this page open — the quizzes appear here automatically. 🪔</p>
              </>
            ) : (
              <>
                <p className="font-display text-xl text-turmeric">The celebration starts soon ✨</p>
                <p className="mt-1 text-sm text-rice/70">Keep this page open — the quizzes appear here the moment they open.</p>
              </>
            )}
          </div>
        )}

        {/* quizzes, once open */}
        {settings && !isLocked && (
          <section className="mt-8 text-left">
            <h2 className="text-center font-display text-2xl font-bold">
              {started ? "🎉 பொங்கலோ பொங்கல்! Let's play" : "🎯 Choose your quiz"}
            </h2>
            <div className="mt-4 space-y-3">
              {quizzes?.map((q, i) => (
                <div
                  key={q._id}
                  className={`rounded-3xl border border-white/10 bg-gradient-to-br ${CARD_TONES[i % CARD_TONES.length]} p-4 shadow-xl`}
                >
                  <div className="flex items-center gap-4">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-2xl">
                      {["🍚", "☀️", "🐄", "🌾"][i % 4]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-xl font-bold">{q.title}</span>
                      <span className="block text-xs text-rice/60">
                        {q.questionCount} questions{q.description ? ` · ${q.description}` : ""}
                      </span>
                    </span>
                  </div>
                  <div className="mt-3 pl-16">
                    <QuizCardStatus q={q} now={now ? now + offset : 0} compact />
                  </div>
                </div>
              ))}
              {quizzes && quizzes.length === 0 && (
                <p className="card text-center text-rice/70">The quizzes are still cooking — they&apos;ll appear here shortly. 🍚</p>
              )}
            </div>
          </section>
        )}

        {/* how to play */}
        <div className="mt-8 grid grid-cols-3 gap-2">
          {STEPS.map((s, i) => (
            <div key={s.en} className="rounded-2xl bg-white/5 px-2 py-3 ring-1 ring-white/10">
              <span className="text-2xl">{s.icon}</span>
              <p className="mt-1 font-display text-sm text-turmeric-soft">
                {i + 1}. {s.ta}
              </p>
              <p className="text-[11px] leading-tight text-rice/60">{s.en}</p>
            </div>
          ))}
        </div>
      </div>

      <footer className="relative z-10 py-4 text-center text-xs text-rice/50">Happy Thai Pongal 🌾☀️🐄</footer>
    </main>
  );
}
