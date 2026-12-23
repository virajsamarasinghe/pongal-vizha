"use client";

import Link from "next/link";
import { Check, ChevronRight, Lightbulb, PencilLine, Play, Sparkles, Trophy, UserRound, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { EventSettings } from "@/lib/types";
import { Bi } from "./Bilingual";
import { Sun, Thoranam } from "./Decor";
import { PongalPot } from "./PongalPot";
import { Petals } from "./Petals";
import { Embers, KolamDraw, Sky } from "./Scene";
import { QuizCardStatus, liveStatus, type QuizListItem } from "./QuizCardStatus";
import { useFestiveAudio } from "@/lib/useFestiveAudio";
import { formatClock } from "@/lib/useClock";

function split(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

const FACTS = [
  { ta: "தை", name: "The month of Thai", en: "Thai Pongal falls on the first day of the Tamil month Thai — a thank-you to the Sun for the harvest." },
  { ta: "பொங்கல்", name: "Pongal", en: "“Pongal” means to boil over. The overflowing pot is a wish for a year of plenty." },
  { ta: "போகி", name: "Bhogi", en: "On Bhogi, the day before, old things are cleared away to welcome the new." },
  { ta: "மாட்டுப் பொங்கல்", name: "Mattu Pongal", en: "Mattu Pongal honours the cattle — their horns are painted and they are decorated with bells." },
  { ta: "கோலம்", name: "Kolam", en: "Kolams are drawn with rice flour at the doorstep — and the flour feeds ants and birds too." },
  { ta: "கரும்பு", name: "Sugarcane", en: "Sugarcane, turmeric and freshly harvested rice are offered to the Sun God." },
  { ta: "காணும் பொங்கல்", name: "Kaanum Pongal", en: "Kaanum Pongal, the fourth day, is for visiting family and friends." },
];

const JOURNEY = [
  { Icon: UserRound, ta: "பெயர்", title: "Your name", en: "Scan & enter your name", note: "One tap — no sign-up", tone: "from-turmeric to-saffron" },
  { Icon: Zap, ta: "பதில்", title: "Answer", en: "Answer fast", note: "On a tie, the quicker player wins", tone: "from-saffron to-kumkum" },
  { Icon: Trophy, ta: "வெற்றி", title: "Victory", en: "Win the stage", note: "Top 3 are crowned on the big screen", tone: "from-kumkum to-cs-violet" },
];

const TICKET_TONES = [
  "from-[#f6b40e]/35 via-[#ff8a00]/15 to-transparent",
  "from-[#e7004c]/35 via-[#7a1028]/15 to-transparent",
  "from-[#4caf50]/35 via-[#1f6b2a]/15 to-transparent",
  "from-[#6941c6]/45 via-[#2a1458]/15 to-transparent",
];
const TICKET_ICONS = ["🍚", "☀️", "🐄", "🌾"];

/** Fades/slides children in the first time they scroll into view. */
function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${shown ? "reveal-in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

/** One countdown unit as a glowing ring dial. */
function Ring({ value, max, label, ta }: { value: number; max: number; label: string; ta: string }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const pct = max ? value / max : 0;
  return (
    <div className="flex flex-col items-center">
      <div className="relative size-[clamp(3.6rem,17vw,4.6rem)]">
        <svg viewBox="0 0 72 72" className="size-full -rotate-90 drop-shadow-[0_0_10px_rgba(246,180,14,0.35)]">
          <circle cx="36" cy="36" r={r} fill="rgb(20 6 31 / 0.55)" stroke="rgb(255 255 255 / 0.1)" strokeWidth="5" />
          <circle
            cx="36"
            cy="36"
            r={r}
            fill="none"
            stroke="url(#ring-grad)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct)}
            className="transition-[stroke-dashoffset] duration-700"
          />
          <defs>
            <linearGradient id="ring-grad" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0%" stopColor="#ffd34d" />
              <stop offset="60%" stopColor="#ff8a00" />
              <stop offset="100%" stopColor="#e7004c" />
            </linearGradient>
          </defs>
        </svg>
        <span key={value} className="tick-flip absolute inset-0 grid place-items-center font-display text-[clamp(1.3rem,6.2vw,1.7rem)] font-bold tabular-nums">
          {String(value).padStart(2, "0")}
        </span>
      </div>
      <Bi ta={ta} en={label} className="mt-1 block text-[clamp(9px,2.8vw,11px)] font-semibold uppercase tracking-wider text-turmeric-soft" />
    </div>
  );
}

/** "Did you know?" cards that change by themselves (and on tap). */
function Facts() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % FACTS.length), 6500);
    return () => clearInterval(t);
  }, []);
  const f = FACTS[i];
  return (
    <button
      type="button"
      onClick={() => setI((n) => (n + 1) % FACTS.length)}
      className="glass relative block w-full overflow-hidden rounded-3xl p-5 text-left"
    >
      <span className="absolute -right-6 -top-6 size-24 rounded-full bg-turmeric/20 blur-2xl" />
      <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-turmeric">
        <Lightbulb className="size-4" /> Did you know?
      </span>
      <span key={i} className="fact-in mt-2 block">
        <Bi ta={f.ta} en={f.name} className="block font-display text-2xl font-bold text-turmeric-soft" />
        <span className="mt-1 block text-[15px] leading-snug text-rice/85">{f.en}</span>
      </span>
      <span className="mt-4 flex gap-1.5">
        {FACTS.map((_, k) => (
          <span key={k} className={`h-1.5 rounded-full transition-all duration-500 ${k === i ? "w-6 bg-turmeric" : "w-1.5 bg-white/25"}`} />
        ))}
      </span>
    </button>
  );
}

/** The page players open on their phones (via the QR on the projector). */
export function PlayerWelcome() {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(0);
  const [quizzes, setQuizzes] = useState<QuizListItem[] | null>(null);
  const [locked, setLocked] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // personal greeting: the same name the quiz uses (saved on this phone)
  const [name, setName] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  // tap-the-pot fun
  const [stirs, setStirs] = useState(0);
  const [boilUntil, setBoilUntil] = useState(0);
  const audio = useFestiveAudio(null);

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
        if (alive) setError("Can't reach the celebration right now. Pull down to refresh in a moment.");
      }
    };
    load();
    const id = setInterval(load, 10000);
    // read the saved name after mount (keeps server and client render the same)
    const t = setTimeout(() => setName(localStorage.getItem("pv_name") || ""), 0);
    return () => {
      alive = false;
      clearInterval(id);
      clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    const v = draft.trim().slice(0, 60);
    if (!v) return;
    localStorage.setItem("pv_name", v);
    setName(v);
    setEditing(false);
  };

  const stir = useCallback(async () => {
    setStirs((n) => n + 1);
    setBoilUntil(Date.now() + 2200);
    navigator.vibrate?.(35);
    if (!audio.enabled) await audio.enable().catch(() => {});
    else audio.chime();
  }, [audio]);

  const serverNow = now ? now + offset : 0;
  const startAt = settings?.startAt ? new Date(settings.startAt).getTime() : null;
  const remaining = startAt ? startAt - serverNow : null;
  const started = remaining !== null && remaining <= 0;
  // The lock lifts at start time; reflect that immediately instead of waiting for the next poll.
  const isLocked = locked && !started;
  const parts = split(remaining ?? 0);
  const dawn = remaining === null ? 0.3 : started ? 1 : Math.min(1, Math.max(0.1, 1 - remaining / (6 * 3600000)));
  const boiling = now < boilUntil;

  // the quiz to push in the floating bar: a live one first, else the next to open
  const live = quizzes?.find((q) => ["live", "open"].includes(liveStatus(q, serverNow)));
  const next = !live ? quizzes?.find((q) => liveStatus(q, serverNow) === "scheduled" && q.opensAt) : undefined;
  const liveLeft = live?.closesAt ? new Date(live.closesAt).getTime() - serverNow : null;

  return (
    <main className="kolam-dots relative flex min-h-dvh flex-1 flex-col overflow-x-clip">
      <Sky dawn={dawn} />
      <Thoranam className="h-[clamp(48px,min(20vw,11dvh),120px)]" />
      {stirs > 0 && <Petals key={stirs} seed={200 + stirs} count={36} duration={4} />}

      <div className={`relative z-10 mx-auto w-full max-w-md flex-1 px-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[clamp(54px,min(20vw,11dvh),120px)] sm:px-5 ${live || next ? "pb-32" : "pb-12"}`}>
        {/* ===== hero ===== */}
        <section className="relative text-center">
          <div className="relative mx-auto aspect-square w-[min(62vw,16.5rem,34dvh)]">
            {/* rays + sun rising behind the pot */}
            <div className="rays-spin absolute inset-[-12%] rounded-full opacity-30 [mask-image:radial-gradient(circle,black_25%,transparent_68%)] [background:repeating-conic-gradient(rgba(255,211,77,0.6)_0_5deg,transparent_5deg_15deg)]" />
            <Sun className="absolute left-[-16%] top-[-8%] w-[46%] animate-glow" />
            <div className="absolute inset-x-[-6%] bottom-[-14%] aspect-square" style={{ transform: "scaleY(0.24)", transformOrigin: "50% 100%" }}>
              <KolamDraw className="h-full w-full opacity-60" />
            </div>
            <Embers count={14} intensity={boiling ? 1 : 0.5} />
            <button type="button" onClick={stir} aria-label="Stir the Pongal pot" className="absolute inset-x-[4%] bottom-0 block focus:outline-none">
              <span key={stirs} className={`block ${stirs ? "stir" : ""}`}>
                <PongalPot heat={boiling || started ? 1 : 0.6} overflow={started || boiling} className="w-full" />
              </span>
            </button>
            {stirs === 0 && (
              <span className="tap-hint pointer-events-none absolute -right-1 bottom-[22%] rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-semibold text-rice backdrop-blur">
                Tap me! 🥄
              </span>
            )}
          </div>

          {/* rotating hello */}
          <Bi ta="வணக்கம்!" en="Welcome!" className="mt-5 block font-display text-base text-turmeric-soft" />
          <h1 className="font-display font-bold leading-[1.15]">
            <span className="block min-h-[1.2em] text-[clamp(1.7rem,8.6vw,2.6rem)]">
              <Bi ta="இனிய பொங்கல்" en="Happy Pongal" className="text-shine inline-block whitespace-nowrap" />
            </span>
            <Bi ta="நல்வாழ்த்துக்கள்!" en="Warm wishes to you!" className="block text-[clamp(1.15rem,5.6vw,1.6rem)] text-rice" />
          </h1>

          {/* personal greeting */}
          <div className="mt-3 min-h-11">
            {name === null ? null : name && !editing ? (
              <p className="fact-in inline-flex max-w-full items-center gap-2 rounded-full bg-white/10 py-1.5 pl-4 pr-1.5 text-[15px] ring-1 ring-white/15 backdrop-blur">
                <Bi
                  ta={<>வணக்கம், <b className="text-turmeric">{name}</b> 🙏</>}
                  en={<>Hello, <b className="text-turmeric">{name}</b> 🙏</>}
                  className="min-w-0 truncate"
                />
                <button
                  type="button"
                  onClick={() => {
                    setDraft(name);
                    setEditing(true);
                  }}
                  aria-label="Change name"
                  className="grid size-7 place-items-center rounded-full bg-white/10 text-rice/70 hover:bg-white/20"
                >
                  <PencilLine className="size-3.5" />
                </button>
              </p>
            ) : (
              <form onSubmit={saveName} className="fact-in mx-auto flex max-w-xs items-center gap-2 rounded-full bg-white/10 p-1.5 ring-1 ring-white/15 backdrop-blur">
                <UserRound className="ml-2 size-4 shrink-0 text-turmeric" />
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={60}
                  autoComplete="name"
                  enterKeyHint="done"
                  placeholder="What's your name?"
                  aria-label="Your name"
                  className="min-w-0 flex-1 bg-transparent text-base text-rice outline-none placeholder:text-rice/50"
                />
                <button disabled={!draft.trim()} className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-turmeric to-saffron text-cs-deep disabled:opacity-40" aria-label="Save name">
                  <Check className="size-4" strokeWidth={3} />
                </button>
              </form>
            )}
          </div>
          <p className="mt-1 text-sm text-rice/60">{settings?.title ?? "Pongal Vizha"} · play from your phone and race to the top 🌾</p>
        </section>

        {error && <p className="glass mt-6 rounded-2xl p-4 text-sm text-kumkum">⚠️ {error}</p>}

        {/* ===== waiting for the start ===== */}
        {settings && isLocked && (
          <Reveal className="mt-6">
            <div className="glass relative overflow-hidden rounded-3xl px-4 py-6 text-center">
              <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-turmeric via-saffron to-kumkum" />
              {startAt ? (
                <>
                  <p className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-rice/70">
                    <Sparkles className="size-4 text-turmeric" /> Quiz opens in
                  </p>
                  <div className="mt-4 flex justify-center gap-[clamp(0.35rem,2.4vw,0.65rem)]">
                    {parts.d > 0 && <Ring value={parts.d} max={Math.max(parts.d, 7)} label="days" ta="நாட்கள்" />}
                    <Ring value={parts.h} max={24} label="hours" ta="மணி" />
                    <Ring value={parts.m} max={60} label="mins" ta="நிமிடம்" />
                    <Ring value={parts.s} max={60} label="secs" ta="விநாடி" />
                  </div>
                  <p className="mt-4 text-sm text-rice/70">Keep this page open — the quizzes appear here by themselves. 🪔</p>
                </>
              ) : (
                <>
                  <p className="font-display text-2xl text-turmeric">The celebration starts soon ✨</p>
                  <p className="mt-1 text-sm text-rice/70">Keep this page open — the quizzes appear here the moment they open.</p>
                </>
              )}
            </div>
          </Reveal>
        )}

        {/* ===== quizzes, once open ===== */}
        {settings && !isLocked && (
          <section className="mt-6">
            <Reveal>
              <h2 className="text-center font-display text-[1.7rem] font-bold">
                {started ? <Bi ta="பொங்கலோ பொங்கல்!" en="Let the games begin!" className="text-shine" /> : <Bi ta="உங்கள் வினாடி வினா" en="Choose your quiz" />}
              </h2>
              <p className="text-center text-sm text-rice/60">Pick a challenge and climb the ranking</p>
            </Reveal>
            <div className="mt-5 space-y-4">
              {quizzes?.map((q, i) => {
                const st = liveStatus(q, serverNow);
                const hot = st === "live" || st === "open";
                return (
                  <Reveal key={q._id} delay={i * 90}>
                    <div className={`ticket relative rounded-3xl p-[1.5px] ${hot ? "ticket-hot" : "bg-white/15"}`}>
                      <div className={`relative overflow-hidden rounded-[calc(1.5rem-1.5px)] bg-[#1d0b2e] bg-gradient-to-br ${TICKET_TONES[i % TICKET_TONES.length]}`}>
                        {/* perforated stub edge */}
                        <span className="absolute left-[4.6rem] top-0 h-full border-l-2 border-dashed border-white/15" />
                        <span className="absolute -top-3 left-[3.95rem] size-6 rounded-full bg-[#160826]" />
                        <span className="absolute -bottom-3 left-[3.95rem] size-6 rounded-full bg-[#160826]" />
                        <div className="flex items-stretch">
                          <div className="grid w-[4.6rem] shrink-0 place-items-center py-5 text-3xl">{TICKET_ICONS[i % TICKET_ICONS.length]}</div>
                          <div className="min-w-0 flex-1 py-4 pl-4 pr-4">
                            <p className="truncate font-display text-xl font-bold">{q.title}</p>
                            <p className="truncate text-xs text-rice/60">
                              {q.questionCount} questions{q.description ? ` · ${q.description}` : ""}
                            </p>
                            <div className="mt-3">
                              <QuizCardStatus q={q} now={serverNow} compact />
                            </div>
                          </div>
                        </div>
                        {hot && <span className="ticket-shine pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent" />}
                      </div>
                    </div>
                  </Reveal>
                );
              })}
              {quizzes && quizzes.length === 0 && (
                <p className="glass rounded-3xl p-5 text-center text-rice/70">The quizzes are still cooking — they&apos;ll appear here shortly. 🍚</p>
              )}
            </div>
          </section>
        )}

        {/* ===== while waiting: a little Pongal wisdom ===== */}
        <Reveal className="mt-8">
          <Facts />
        </Reveal>

        {/* ===== how to play: the sugarcane journey ===== */}
        <section className="mt-10">
          <Reveal>
            <h2 className="text-center font-display text-[1.6rem] font-bold">
              <Bi ta={<>வெல்வது <span className="text-shine">எப்படி?</span></>} en={<>How to <span className="text-shine">win</span></>} />
            </h2>
          </Reveal>
          <ol className="relative mt-6 space-y-5 pl-2">
            {/* the cane: a jointed stalk connecting the steps */}
            <span className="cane-line absolute bottom-6 left-[2.15rem] top-6 w-1.5 rounded-full" aria-hidden />
            {JOURNEY.map((s, i) => (
              <Reveal key={s.ta} delay={i * 140}>
                <li className="relative flex items-center gap-4">
                  <span className={`relative z-10 grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br ${s.tone} text-white shadow-lg ring-4 ring-[#1a0a2b]`}>
                    <s.Icon className="size-6" strokeWidth={2.2} />
                    <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-rice text-[11px] font-bold text-cs-deep">{i + 1}</span>
                  </span>
                  <span className="glass flex-1 rounded-2xl px-4 py-3">
                    <Bi ta={s.ta} en={s.title} className="block font-display text-lg font-bold text-turmeric-soft" />
                    <span className="block font-semibold leading-tight">{s.en}</span>
                    <span className="block text-xs text-rice/55">{s.note}</span>
                  </span>
                </li>
              </Reveal>
            ))}
          </ol>
        </section>

        <footer className="mt-12 text-center">
          <div className="mx-auto mb-3 flex w-40 items-center gap-2">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-turmeric/60" />
            <span className="text-turmeric">✿</span>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-turmeric/60" />
          </div>
          <Bi ta="பொங்கலோ பொங்கல்!" en="Pongalo Pongal — may it overflow!" className="block font-display text-lg text-turmeric-soft" />
          <p className="text-xs text-rice/45">Happy Thai Pongal 🌾☀️🐄</p>
        </footer>
      </div>

      {/* ===== floating action bar ===== */}
      {live && (
        <div className="fixed inset-x-0 bottom-0 z-50 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Link
            href={`/quiz/${live._id}`}
            className="play-bar mx-auto flex max-w-md items-center gap-2.5 rounded-full bg-gradient-to-r from-turmeric via-saffron to-kumkum p-1.5 pr-5 text-cs-deep shadow-[0_10px_40px_rgba(246,120,14,0.55)]"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-cs-deep text-turmeric min-[360px]:size-12">
              <Play className="ml-0.5 size-5 fill-current" />
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[11px] font-bold uppercase tracking-widest opacity-70">Live now<span className="hidden min-[360px]:inline"> · tap to play</span></span>
              <span className="block truncate font-display text-lg font-bold">{live.title}</span>
            </span>
            {liveLeft !== null && <span className="shrink-0 font-display text-lg font-bold tabular-nums">{formatClock(liveLeft)}</span>}
            <ChevronRight className="size-5 shrink-0" />
          </Link>
        </div>
      )}
      {!live && next?.opensAt && (
        <div className="fixed inset-x-0 bottom-0 z-50 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="glass mx-auto flex max-w-md items-center gap-3 rounded-full p-1.5 pr-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 text-xl">⏳</span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block text-[11px] font-semibold uppercase tracking-widest text-rice/60">Next up</span>
              <span className="block truncate font-display text-base font-bold">{next.title}</span>
            </span>
            <span className="shrink-0 font-display text-lg font-bold tabular-nums text-turmeric">
              {formatClock(new Date(next.opensAt).getTime() - serverNow)}
            </span>
          </div>
        </div>
      )}
    </main>
  );
}
