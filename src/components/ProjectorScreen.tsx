"use client";

import { useEffect, useRef, useState } from "react";
import type { EventSettings } from "@/lib/types";
import { useFestiveAudio } from "@/lib/useFestiveAudio";
import { Sugarcane, Sun, Thoranam } from "./Decor";
import { PongalPot } from "./PongalPot";
import { Petals } from "./Petals";
import { Embers, FinalCountdown, KolamDraw, LampRow, Sky } from "./Scene";
import { JoinQR } from "./JoinQR";
import { QuizStage } from "./QuizStage";

const SAYINGS = [
  { ta: "தை பிறந்தால் வழி பிறக்கும்", en: "When Thai is born, a new path is born" },
  { ta: "பொங்கலோ பொங்கல்!", en: "May it overflow — with joy, harvest and good fortune" },
  { ta: "உழவுக்கும் தொழிலுக்கும் வந்தனை செய்வோம்", en: "We honour the farmer and every craft" },
  { ta: "நன்றி சூரியனுக்கு", en: "Gratitude to the Sun, to the land, to the team" },
];

const UNITS = [
  { key: "d", en: "Days", ta: "நாட்கள்" },
  { key: "h", en: "Hours", ta: "மணி" },
  { key: "m", en: "Minutes", ta: "நிமிடம்" },
  { key: "s", en: "Seconds", ta: "விநாடி" },
] as const;

function split(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

/** The big-screen hero for the projector (admin only): countdown, pot, sound and the join QR. */
export function ProjectorScreen() {
  const [settings, setSettings] = useState<EventSettings | null>(null);
  const [offset, setOffset] = useState(0); // server clock - local clock
  const [now, setNow] = useState(0); // set on the client only
  const [celebrating, setCelebrating] = useState(0); // increments to replay petals
  const [sayingIdx, setSayingIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [stirs, setStirs] = useState(0);
  const [stirUntil, setStirUntil] = useState(0);
  const lastSecond = useRef<number | null>(null);

  const audio = useFestiveAudio(settings?.musicId ? `/api/media/${settings.musicId}` : null);

  // Poll the event so admin changes to the start time show up live.
  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const t0 = Date.now();
        const res = await fetch("/api/event", { cache: "no-store" });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "Could not load event");
        const data = (await res.json()) as { settings: EventSettings; serverNow: number };
        if (!alive) return;
        const rtt = Date.now() - t0;
        setOffset(data.serverNow + rtt / 2 - Date.now());
        setNow(Date.now());
        setSettings(data.settings);
        setError(null);
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    };
    load();
    const id = setInterval(load, 4000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setSayingIdx((i) => (i + 1) % SAYINGS.length), 6000);
    return () => clearInterval(id);
  }, []);

  const startAt = settings?.startAt ? new Date(settings.startAt).getTime() : null;
  const remaining = startAt ? startAt - (now + offset) : null;
  const started = remaining !== null && remaining <= 0;
  const parts = split(remaining ?? 0);
  // Heat rises through the final hour so the milk climbs and bubbles faster.
  const baseHeat = remaining === null ? 0.15 : started ? 1 : Math.min(1, Math.max(0.1, 1 - remaining / 3600000));
  const stirring = now < stirUntil;
  const heat = stirring ? 1 : baseHeat;
  // The sky brightens from night to sunrise over the last six hours.
  const dawn = remaining === null ? 0.25 : started ? 1 : Math.min(1, Math.max(0.05, 1 - remaining / (6 * 3600000)));

  // Ticks every second, and the big moment exactly at zero.
  const secondsLeft = remaining === null ? null : Math.ceil(remaining / 1000);
  const { tick, celebrate } = audio;
  useEffect(() => {
    if (secondsLeft === null) return;
    const prev = lastSecond.current;
    if (settings?.screenQuizId) {
      // A quiz is on screen: its own clock does the ticking.
      lastSecond.current = secondsLeft;
      return;
    }
    lastSecond.current = secondsLeft;
    if (prev === null || prev === secondsLeft) return;
    if (secondsLeft > 0 && secondsLeft <= 60) tick(secondsLeft <= 10);
    if (prev > 0 && secondsLeft <= 0) {
      celebrate();
      setCelebrating((c) => c + 1);
    }
  }, [secondsLeft, tick, celebrate, settings?.screenQuizId]);

  // Already started when the page opened: a gentle welcome shower.
  const welcomed = useRef(false);
  useEffect(() => {
    if (started && !welcomed.current) {
      welcomed.current = true;
      setCelebrating((c) => (c === 0 ? 1 : c));
    }
  }, [started]);

  const toggleSound = async () => {
    if (audio.enabled) audio.disable();
    else {
      await audio.enable();
      if (started) audio.celebrate();
    }
  };

  /** Tap the pot to give it a stir: it bubbles up with a chime and a few petals. */
  const stirPot = (auto = false) => {
    if (!auto) audio.chime(); // the automatic stirs stay silent so the music and ticks are not interrupted
    setStirs((n) => n + 1);
    setStirUntil(Date.now() + 2200);
  };

  // The pot stirs itself every so often, more often as the time gets closer.
  // It pauses during the last 15 seconds so the big 10…1 count and the boil-over have the stage.
  const stirPhase =
    settings?.screenQuizId ? "final" : secondsLeft === null ? "idle" : started ? "started" : secondsLeft <= 15 ? "final" : secondsLeft <= 300 ? "near" : "far";
  const stirRef = useRef(stirPot);
  useEffect(() => {
    stirRef.current = stirPot;
  });
  useEffect(() => {
    const every = { idle: 16000, far: 14000, near: 7000, final: 0, started: 18000 }[stirPhase];
    if (!every) return;
    const first = setTimeout(() => stirRef.current(true), 3000);
    const id = setInterval(() => stirRef.current(true), every);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [stirPhase]);

  const goFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => {});
  };

  // Hide the controls while in full screen (Esc leaves full screen and brings them back).
  const [isFullscreen, setIsFullscreen] = useState(false);
  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Keyboard shortcuts so the hidden controls still work: F = full screen, M = sound.
  const keysRef = useRef({ goFullscreen, toggleSound });
  useEffect(() => {
    keysRef.current = { goFullscreen, toggleSound };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.closest?.("input, textarea")) return;
      if (e.key === "f" || e.key === "F") keysRef.current.goFullscreen();
      if (e.key === "m" || e.key === "M") keysRef.current.toggleSound();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const saying = SAYINGS[sayingIdx];

  const quizOnScreen = settings?.screenQuizId ?? null;
  const finalSeconds = !quizOnScreen && !started && secondsLeft !== null && secondsLeft > 0 && secondsLeft <= 10 ? secondsLeft : null;

  return (
    // A fixed stage that always fits the window exactly (no scrolling): every size is tied to vh/vw.
    <main className="kolam-dots relative flex h-dvh w-full flex-col overflow-hidden">
      <Sky dawn={dawn} />
      <Thoranam className="h-[clamp(70px,min(10.5vw,19vh),210px)]" />
      {celebrating > 0 && <Petals key={celebrating} seed={celebrating} count={started ? 140 : 60} />}
      {stirs > 0 && <Petals key={`stir-${stirs}`} seed={100 + stirs} count={24} duration={4} />}
      {finalSeconds !== null && <FinalCountdown seconds={finalSeconds} />}

      {/* tied sugarcane on both sides of the stage */}
      <Sugarcane className="pointer-events-none absolute bottom-[2vh] left-[0.5vw] hidden h-[72vh] w-[12vw] md:block" />
      <Sugarcane className="pointer-events-none absolute bottom-[2vh] right-[0.5vw] hidden h-[72vh] w-[12vw] md:block" flip />

      {/* sound & full screen, tucked in the top-right corner under the garland */}
      {!isFullscreen && (
        <div className="absolute right-[1.2vw] top-[clamp(70px,min(10.5vw,19vh),210px)] z-30 flex items-center gap-1 rounded-full bg-cs-night/50 p-1 opacity-70 backdrop-blur transition hover:opacity-100">
          <button
            onClick={toggleSound}
            aria-pressed={audio.enabled}
            aria-label={audio.enabled ? "Mute sound" : "Enable sound"}
            title={audio.enabled ? "Mute (M)" : "Enable sound (M)"}
            className={`grid h-8 w-8 place-items-center rounded-full text-sm transition ${
              audio.enabled ? "bg-turmeric text-cs-deep" : "text-rice hover:bg-white/15"
            } ${!audio.enabled && startAt && !started ? "animate-pulse" : ""}`}
          >
            {audio.enabled ? "🔊" : "🔈"}
          </button>
          <button
            onClick={goFullscreen}
            aria-label="Full screen"
            title="Full screen (F) · Esc to exit"
            className="grid h-8 w-8 place-items-center rounded-full text-sm text-rice transition hover:bg-white/15"
          >
            ⛶
          </button>
        </div>
      )}

      {quizOnScreen ? (
        <section className="relative z-10 min-h-0 w-full flex-1 px-[4vw] pb-[1vh] pt-[clamp(70px,min(10.5vw,19vh),210px)] md:px-[12vw]">
          <QuizStage key={`${quizOnScreen}-${settings?.ceremonyAt ?? 0}`} quizId={quizOnScreen} audio={audio} />
        </section>
      ) : (
        <>
      {/* ===== Stage ===== */}
      <section className="relative z-10 grid min-h-0 w-full flex-1 grid-cols-1 items-center gap-[2vw] px-[4vw] pt-[clamp(70px,min(10.5vw,19vh),210px)] md:grid-cols-[1.15fr_1fr] md:px-[12vw]">
        <div className="min-w-0 text-center md:text-left">
          <p className="chip mb-[1.2vh] bg-white/10 text-[clamp(0.7rem,1.5vh,1.1rem)] text-turmeric">🌾 {settings?.tagline ?? "Harvest of Joy"}</p>
          <h1 className="font-display font-bold leading-[1.15]">
            <span className="text-gradient-sun block whitespace-nowrap pr-2 text-[clamp(1.6rem,min(3.2vw,6.6vh),5.5rem)]">
              {started ? "பொங்கலோ பொங்கல்!" : "இனிய பொங்கல்"}
            </span>
            <span className="mt-[0.6vh] block text-[clamp(1.3rem,min(2.4vw,4.4vh),3.4rem)] font-semibold text-rice">
              {settings?.title ?? "Pongal Vizha"}
            </span>
          </h1>

          <div className="mt-[1.6vh]" aria-live="polite">
            <p key={sayingIdx} className="animate-pop font-display text-[clamp(1rem,2.4vh,1.9rem)] text-turmeric-soft">
              {saying.ta}
            </p>
            <p className="text-[clamp(0.75rem,1.6vh,1.2rem)] text-rice/70">{saying.en}</p>
          </div>

          {/* Countdown */}
          <div className="mt-[2.4vh]">
            {error && !settings && <p className="card text-kumkum">⚠️ {error}</p>}
            {settings && !startAt && (
              <div className="card inline-block">
                <p className="font-display text-[clamp(1.1rem,2.8vh,2.2rem)] text-turmeric">The auspicious time will be announced soon ✨</p>
                <p className="mt-1 text-[clamp(0.8rem,1.7vh,1.3rem)] text-rice/70">Keep this page open — the countdown appears the moment it is set.</p>
              </div>
            )}
            {startAt && !started && (
              <>
                <p className="mb-[1vh] text-[clamp(0.7rem,1.5vh,1.1rem)] uppercase tracking-[0.3em] text-rice/70">The celebration begins in</p>
                <div className="flex justify-center gap-[1vw] md:justify-start">
                  {UNITS.filter((u) => u.key !== "d" || parts.d > 0).map((u) => {
                    const max = u.key === "h" ? 24 : u.key === "d" ? Math.max(parts.d, 1) : 60;
                    const pct = (parts[u.key] / max) * 100;
                    return (
                      <div
                        key={u.key}
                        className="relative w-[clamp(4.5rem,min(6.2vw,11vh),9rem)] overflow-hidden rounded-2xl border border-turmeric/30 bg-gradient-to-b from-cs-violet/60 to-maroon/70 px-2 py-[1.2vh] text-center shadow-xl shadow-black/30"
                      >
                        {/* the tile fills like a pot as time runs */}
                        <span
                          className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-saffron/35 to-turmeric/5 transition-[height] duration-700"
                          style={{ height: `${pct}%` }}
                        />
                        <span className="absolute inset-x-3 top-1 h-1 rounded-full bg-gradient-to-r from-turmeric via-saffron to-kumkum" />
                        <span
                          key={`${u.key}-${parts[u.key]}`}
                          className="tick-flip relative block font-display text-[clamp(2rem,min(3.4vw,6vh),4.8rem)] font-bold leading-none tabular-nums text-rice"
                        >
                          {String(parts[u.key]).padStart(2, "0")}
                        </span>
                        <span className="relative mt-[0.5vh] block text-[clamp(0.6rem,1.3vh,1rem)] uppercase tracking-wider text-turmeric-soft">{u.en}</span>
                        <span className="relative block font-display text-[clamp(0.6rem,1.3vh,1rem)] text-rice/60">{u.ta}</span>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-[1.2vh] text-[clamp(0.75rem,1.6vh,1.2rem)] text-rice/70">
                  {new Date(startAt).toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })}
                </p>
              </>
            )}
            {started && (
              <div className="animate-pop">
                <p className="text-[clamp(1rem,2.2vh,1.7rem)] text-rice/90">The pot has overflowed — prosperity is here! Let the games begin.</p>
                <p className="mt-[1.2vh] inline-block rounded-full bg-gradient-to-r from-turmeric to-saffron px-6 py-2 font-display text-[clamp(1.2rem,3vh,2.4rem)] font-bold text-cs-deep shadow-lg">
                  📱 Scan the code and join the quiz!
                </p>
              </div>
            )}
            <div className="mt-[2vh] flex justify-center md:justify-start">
              <JoinQR path="/" big />
            </div>
          </div>
        </div>

        {/* pot stage: as large as the free height allows, always square */}
        <div className="relative mx-auto hidden aspect-square h-[min(100%,40vw)] max-h-full md:block">
          {/* the sun rising behind the pot; it climbs as the time approaches */}
          <div
            className="absolute left-[-6%] top-[-2%] w-[42%] transition-transform duration-[3000ms]"
            style={{ transform: `translateY(${(1 - dawn) * 35}%)` }}
          >
            <Sun className="w-full animate-glow" />
          </div>
          {/* a kolam drawn on the ground in front of the hearth */}
          <div className="absolute inset-x-[4%] bottom-[-6%] aspect-square" style={{ transform: "scaleY(0.26)", transformOrigin: "50% 100%" }}>
            <KolamDraw className="h-full w-full opacity-45" />
          </div>
          <Embers intensity={heat} />
          <button
            type="button"
            onClick={() => stirPot()}
            title="Give the pot a stir!"
            aria-label="Stir the Pongal pot"
            className="absolute inset-x-0 bottom-0 mx-auto block w-[86%] cursor-pointer focus:outline-none"
          >
            <span key={stirs} className={`block ${stirs ? "stir" : ""}`}>
              <PongalPot heat={heat} overflow={started} className="w-full animate-float" />
            </span>
          </button>
        </div>
      </section>
        </>
      )}

      {/* bottom strip: lamps, and the sound tip until sound is on */}
      <div className="relative z-10 flex shrink-0 flex-col items-center gap-[0.6vh] pb-[1.4vh] pt-[1vh]">
        <LampRow size="h-[clamp(2rem,5.5vh,4.5rem)] w-[clamp(2rem,5.5vh,4.5rem)]" />
      </div>
    </main>
  );
}
