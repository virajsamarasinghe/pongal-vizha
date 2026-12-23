"use client";

import { Crown, Play, RotateCcw, SkipForward } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Petals } from "./Petals";
import { formatDuration } from "@/lib/client";

export type Winner = { _id: string; name: string; team: string; score: number; maxScore: number; durationMs: number };
type Place = 1 | 2 | 3;
type CeremonyAudio = { drumroll: (s: number) => void; fanfare: (p: Place) => void; applause: (s: number) => void };

type Step = { stage: "open" | "roll" | "reveal" | "done"; place?: Place; ms: number };

const METAL: Record<Place, { podium: string; ring: string; text: string; label: string; glow: string }> = {
  1: { podium: "from-[#fff3b0] via-[#f6b40e] to-[#b7791f]", ring: "from-[#fff3b0] to-[#d69e2e]", text: "text-[#ffd34d]", label: "1st", glow: "shadow-[0_0_80px_20px_rgba(246,180,14,0.55)]" },
  2: { podium: "from-[#ffffff] via-[#cbd5e1] to-[#64748b]", ring: "from-white to-[#94a3b8]", text: "text-[#e2e8f0]", label: "2nd", glow: "shadow-[0_0_60px_14px_rgba(226,232,240,0.4)]" },
  3: { podium: "from-[#ffd2a8] via-[#cd7f32] to-[#7c3f12]", ring: "from-[#ffd2a8] to-[#b8692b]", text: "text-[#f0a868]", label: "3rd", glow: "shadow-[0_0_60px_14px_rgba(205,127,50,0.45)]" },
};
/** Podium order on stage: 2nd left, 1st centre, 3rd right. */
const COLUMNS: { place: Place; x: number; h: number }[] = [
  { place: 2, x: 22, h: 18 },
  { place: 1, x: 50, h: 25 },
  { place: 3, x: 78, h: 12 },
];
const ORDINAL: Record<Place, string> = { 1: "1st place", 2: "2nd place", 3: "3rd place" };

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "?";
}

/** A burst of sparks from one point; positions are fixed per index (no randomness during render). */
function Firework({ x, y, delay, hue }: { x: number; y: number; delay: number; hue: string }) {
  return (
    <span className="pointer-events-none absolute" style={{ left: `${x}%`, top: `${y}%` }} aria-hidden>
      {Array.from({ length: 18 }).map((_, i) => {
        const a = (i / 18) * Math.PI * 2;
        const r = 9 + (i % 3) * 3;
        return (
          <span
            key={i}
            className="firework-spark absolute size-[0.9cqh] rounded-full"
            style={
              {
                background: hue,
                boxShadow: `0 0 1.2cqh ${hue}`,
                "--dx": `${Math.round(Math.cos(a) * r * 10) / 10}cqh`,
                "--dy": `${Math.round(Math.sin(a) * r * 10) / 10}cqh`,
                animationDelay: `${delay}s`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </span>
  );
}

const FIREWORKS = [
  { x: 14, y: 22, d: 0, hue: "#ffd34d" },
  { x: 86, y: 18, d: 0.35, hue: "#ff6b9a" },
  { x: 34, y: 12, d: 0.7, hue: "#7ee0a1" },
  { x: 66, y: 14, d: 1.05, hue: "#b794f6" },
  { x: 50, y: 8, d: 1.4, hue: "#fff3b0" },
  { x: 22, y: 30, d: 1.9, hue: "#ff9f1a" },
  { x: 78, y: 28, d: 2.3, hue: "#ffd34d" },
];

/**
 * The winners' ceremony on a theatre stage: the curtains open, then 3rd, 2nd and 1st are revealed one by one,
 * each after a drumroll, with spotlights, their own victory music, confetti and, for the champion, fireworks.
 * It fills its container (sizes use container-query units, so it fits a projector or a page section).
 */
export function WinnersCeremony({
  rows,
  title,
  audio,
  autoStart = false,
  onStart,
  onDone,
  controls = true,
}: {
  rows: Winner[];
  title: string;
  audio?: CeremonyAudio;
  /** start straight away (projector); otherwise a Start button waits for a click (sound needs one) */
  autoStart?: boolean;
  /** called when the Start button is pressed (e.g. to unlock sound) */
  onStart?: () => Promise<void> | void;
  onDone?: () => void;
  controls?: boolean;
}) {
  // The cast is fixed when the show starts, so a late refresh can't reshuffle the stage mid-ceremony.
  const [cast, setCast] = useState(rows);
  const steps = useMemo<Step[]>(() => {
    const s: Step[] = [{ stage: "open", ms: 2200 }];
    for (const p of [3, 2, 1] as Place[]) {
      if (!cast[p - 1]) continue;
      s.push({ stage: "roll", place: p, ms: p === 1 ? 3600 : 2500 });
      s.push({ stage: "reveal", place: p, ms: p === 1 ? 6500 : 3400 });
    }
    s.push({ stage: "done", ms: 0 });
    return s;
  }, [cast]);

  const [idx, setIdx] = useState(autoStart ? 0 : -1);
  const [run, setRun] = useState(0); // bumps on replay so effects/animations restart
  const [opened, setOpened] = useState(false);
  const step = idx >= 0 ? steps[Math.min(idx, steps.length - 1)] : null;

  // Places already revealed (the current reveal included).
  const revealed = useMemo(() => {
    const set = new Set<Place>();
    if (idx < 0) return set;
    steps.slice(0, idx + 1).forEach((s) => s.stage === "reveal" && s.place && set.add(s.place));
    if (step?.stage === "done") cast.slice(0, 3).forEach((_, i) => set.add((i + 1) as Place));
    return set;
  }, [idx, steps, step, cast]);

  // Latest callbacks, so the parent re-rendering (e.g. a ticking clock) never restarts the timeline.
  const cb = useRef({ audio, onDone, steps });
  useEffect(() => {
    cb.current = { audio, onDone, steps };
  });

  // The timeline: sound on entering each step, then move on. Depends only on the step number (and replays).
  useEffect(() => {
    if (idx < 0) return;
    const { audio: a, onDone: done, steps: all } = cb.current;
    const st = all[Math.min(idx, all.length - 1)];
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (st.stage === "open") timers.push(setTimeout(() => setOpened(true), 350));
    if (st.stage === "roll" && st.place) a?.drumroll(st.ms / 1000);
    if (st.stage === "reveal" && st.place) {
      a?.fanfare(st.place);
      a?.applause(st.place === 1 ? 6 : 2.5);
    }
    if (st.stage === "done") done?.();
    else timers.push(setTimeout(() => setIdx((i) => i + 1), st.ms));
    return () => timers.forEach(clearTimeout);
  }, [idx, run]);

  const start = useCallback(async () => {
    await onStart?.();
    setCast(rows);
    setOpened(false);
    setRun((r) => r + 1);
    setIdx(0);
  }, [onStart, rows]);
  const skip = () => {
    setOpened(true);
    setIdx(steps.length - 1);
  };

  const curtainsOpen = idx >= 0 && opened;
  const rolling = step?.stage === "roll" ? step.place : undefined;
  const revealing = step?.stage === "reveal" ? step.place : undefined;
  const champion = revealed.has(1);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[2.5cqh] bg-[#14061f] [container-type:size]" key={run}>
      {/* back wall and floor */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#3b1360_0%,#1a0829_55%,#0c0414_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[24%] bg-gradient-to-b from-[#3a1020] to-[#12040a]" />
      <div className="absolute inset-x-0 bottom-[24%] h-[0.5cqh] bg-gradient-to-r from-transparent via-turmeric/60 to-transparent" />

      {/* spotlights: sweeping during a drumroll, fixed on each winner once revealed */}
      {rolling && <div className="spot-sweep absolute -top-[10%] left-1/2 h-[120%] w-[26%] origin-top bg-[linear-gradient(to_bottom,rgba(255,244,200,0.45),rgba(255,244,200,0.04)_85%,transparent)] [clip-path:polygon(42%_0,58%_0,100%_100%,0_100%)]" />}
      {COLUMNS.map((c) =>
        revealed.has(c.place) ? (
          <div
            key={`spot-${c.place}`}
            className="spot-on absolute -top-[5%] h-[105%] w-[24%] -translate-x-1/2 bg-[linear-gradient(to_bottom,rgba(255,240,190,0.5),rgba(255,240,190,0.06)_88%,transparent)] [clip-path:polygon(44%_0,56%_0,100%_100%,0_100%)]"
            style={{ left: `${c.x}%`, opacity: revealing && revealing !== c.place ? 0.35 : 1 }}
          />
        ) : null,
      )}

      {/* rays behind the champion */}
      {champion && (
        <div
          className="rays-spin absolute left-1/2 top-[34%] aspect-square w-[70cqh] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40"
          style={{ background: "repeating-conic-gradient(rgba(255,211,77,0.55) 0 6deg, transparent 6deg 18deg)", maskImage: "radial-gradient(circle, black 20%, transparent 70%)" }}
        />
      )}

      {/* heading */}
      <div className="absolute inset-x-0 top-[11%] z-20 text-center">
        <p className="text-[2.6cqh] font-semibold uppercase tracking-[0.45em] text-turmeric-soft">Winners ceremony</p>
        <h2 className="font-display text-[6.4cqh] font-bold leading-tight text-gradient-sun">{title}</h2>
      </div>

      {/* drumroll caption */}
      {rolling && (
        <div className="absolute inset-x-0 top-[36%] z-30 text-center">
          <p className="drum-pulse font-display text-[7cqh] font-bold text-rice drop-shadow-[0_0_2cqh_rgba(255,211,77,0.6)]">
            {ORDINAL[rolling]} goes to<span className="dots" />
          </p>
        </div>
      )}

      {/* podiums and winners */}
      <div className="absolute inset-x-[6%] bottom-[6%] top-[27%] z-10">
        {COLUMNS.map((c) => {
          const w = cast[c.place - 1];
          const m = METAL[c.place];
          const on = revealed.has(c.place);
          return (
            <div key={c.place} className="absolute bottom-0 flex w-[26%] -translate-x-1/2 flex-col items-center" style={{ left: `${(c.x - 6) / 0.88}%` }}>
              {/* the winner */}
              {w && on && (
                <div className={`winner-pop relative mb-[1.5cqh] flex flex-col items-center text-center ${revealing === c.place ? "winner-pop-active" : ""}`}>
                  {c.place === 1 && <Crown className="crown-bob mb-[0.3cqh] size-[6.5cqh] fill-[#ffd34d] text-[#b7791f]" strokeWidth={1.5} />}
                  <div className={`grid aspect-square place-items-center rounded-full bg-gradient-to-br ${m.ring} p-[0.6cqh] ${m.glow}`} style={{ width: `${c.place === 1 ? 13 : 10.5}cqh` }}>
                    <div className="grid size-full place-items-center rounded-full bg-gradient-to-br from-cs-violet to-maroon font-display text-[4.4cqh] font-bold text-rice">
                      {initials(w.name)}
                    </div>
                  </div>
                  <p className={`mt-[1cqh] max-w-[28cqw] truncate font-display font-bold text-rice ${c.place === 1 ? "text-[5.6cqh]" : "text-[4.4cqh]"}`}>{w.name}</p>
                  {w.team && <p className="max-w-[28cqw] truncate text-[2.4cqh] text-rice/70">{w.team}</p>}
                  <p className={`font-display text-[3.8cqh] font-bold leading-tight ${m.text}`}>
                    {w.score}
                    <span className="text-[0.6em] text-rice/50"> / {w.maxScore}</span>
                    <span className="ml-[1cqh] text-[0.55em] font-normal text-rice/50">{formatDuration(w.durationMs)}</span>
                  </p>
                </div>
              )}
              {/* the podium block */}
              <div
                className={`relative w-full overflow-hidden rounded-t-[1.5cqh] transition-all duration-700 ${
                  on ? `bg-gradient-to-b ${m.podium} ${m.glow}` : "bg-gradient-to-b from-white/15 to-white/5"
                }`}
                style={{ height: `${c.h}cqh` }}
              >
                {on && <span className="podium-shine absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent" />}
                <span className={`absolute inset-x-0 top-[0.5cqh] text-center font-display text-[6.5cqh] font-black ${on ? "text-black/35" : "text-white/20"}`}>
                  {c.place}
                </span>
                <span className={`absolute inset-x-0 bottom-[0.8cqh] text-center text-[1.8cqh] font-bold uppercase tracking-[0.3em] ${on ? "text-black/40" : "text-white/20"}`}>
                  {m.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* celebration */}
      {revealing && revealing !== 1 && <Firework x={COLUMNS.find((c) => c.place === revealing)!.x} y={34} delay={0.1} hue={revealing === 2 ? "#e2e8f0" : "#f0a868"} />}
      {champion && (
        <>
          <Petals key={`petals-${run}`} seed={run + 11} count={180} />
          {revealing === 1 && FIREWORKS.map((f, i) => <Firework key={i} x={f.x} y={f.y} delay={f.d} hue={f.hue} />)}
        </>
      )}

      {/* velvet curtains + valance */}
      <div className={`curtain absolute inset-y-0 left-0 z-40 w-[51%] ${curtainsOpen ? "-translate-x-[92%]" : ""}`} />
      <div className={`curtain absolute inset-y-0 right-0 z-40 w-[51%] scale-x-[-1] ${curtainsOpen ? "translate-x-[92%]" : ""}`} />
      <div className="valance absolute inset-x-0 top-0 z-50 h-[9%]" />

      {/* waiting to start */}
      {idx < 0 && (
        <div className="absolute inset-0 z-[60] grid place-items-center">
          {cast.length ? (
            <button onClick={start} className="group flex flex-col items-center gap-[1.5cqh]">
              <span className="grid size-[14cqh] place-items-center rounded-full bg-gradient-to-br from-turmeric to-saffron text-cs-deep shadow-[0_0_60px_10px_rgba(246,180,14,0.45)] transition group-hover:scale-105">
                <Play className="ml-[0.8cqh] size-[6cqh] fill-current" />
              </span>
              <span className="font-display text-[4cqh] font-bold text-rice drop-shadow">Start the winners ceremony</span>
              <span className="text-[2cqh] text-rice/70">Turn your sound up 🔊</span>
            </button>
          ) : (
            <p className="rounded-2xl bg-black/40 px-[3cqh] py-[2cqh] font-display text-[3.5cqh] text-rice">No one played this quiz. 🌾</p>
          )}
        </div>
      )}

      {/* replay / skip */}
      {controls && idx >= 0 && (
        <div className="absolute bottom-[2cqh] right-[2cqh] z-[60] flex gap-2 opacity-60 transition hover:opacity-100">
          {step?.stage !== "done" ? (
            <button onClick={skip} className="inline-flex items-center gap-1 rounded-full bg-black/40 px-3 py-1.5 text-xs text-rice backdrop-blur">
              <SkipForward className="size-3.5" /> Skip
            </button>
          ) : (
            <button onClick={start} className="inline-flex items-center gap-1 rounded-full bg-black/40 px-3 py-1.5 text-xs text-rice backdrop-blur">
              <RotateCcw className="size-3.5" /> Replay ceremony
            </button>
          )}
        </div>
      )}
    </div>
  );
}
