"use client";

import { useMemo } from "react";

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Night-to-dawn sky. `dawn` goes 0 → 1 as the countdown approaches zero:
 * stars fade out and a warm sunrise glow spreads up from the horizon.
 */
export function Sky({ dawn }: { dawn: number }) {
  const stars = useMemo(() => {
    const r = rng(42);
    return Array.from({ length: 90 }).map(() => ({
      x: r() * 100,
      y: r() * 65,
      s: 1 + r() * 2.2,
      d: r() * 4,
      t: 2 + r() * 3,
    }));
  }, []);
  return (
    <div className="pointer-events-none fixed inset-0 -z-0" aria-hidden>
      <div className="absolute inset-0 transition-opacity duration-[3000ms]" style={{ opacity: 1 - dawn * 0.9 }}>
        {stars.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-rice"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.s,
              height: s.s,
              animation: `twinkle ${s.t}s ease-in-out ${s.d}s infinite`,
            }}
          />
        ))}
      </div>
      {/* sunrise glow from the horizon */}
      <div
        className="absolute inset-0 transition-opacity duration-[3000ms]"
        style={{
          opacity: 0.15 + dawn * 0.85,
          background:
            "radial-gradient(120% 70% at 50% 105%, rgb(255 214 102 / 0.75), rgb(255 122 26 / 0.45) 35%, rgb(231 0 76 / 0.22) 60%, transparent 80%)",
        }}
      />
    </div>
  );
}

/** Sparks drifting up from the Pongal fire. */
export function Embers({ count = 26, intensity = 0.5 }: { count?: number; intensity?: number }) {
  const items = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: count }).map(() => ({
      x: 20 + r() * 60,
      d: r() * 5,
      t: 3 + r() * 4,
      s: 2 + r() * 4,
      drift: (r() - 0.5) * 120,
    }));
  }, [count]);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden style={{ opacity: 0.4 + intensity * 0.6 }}>
      {items.map((e, i) => (
        <span
          key={i}
          className="absolute bottom-[8%] rounded-full"
          style={
            {
              left: `${e.x}%`,
              width: e.s,
              height: e.s,
              background: i % 3 ? "#ffcf4d" : "#ff7a1a",
              boxShadow: "0 0 8px 2px rgb(255 160 40 / 0.8)",
              animation: `ember-rise ${e.t}s ease-out ${e.d}s infinite`,
              "--drift": `${e.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** A clay agal vilakku (oil lamp) with a flickering flame. */
function Lamp({ delay, size }: { delay: number; size?: string }) {
  return (
    <svg viewBox="0 0 60 60" className={size ?? "h-12 w-12 sm:h-14 sm:w-14"} aria-hidden>
      <defs>
        <radialGradient id="lamp-flame" cy="0.75">
          <stop offset="0%" stopColor="#fffbe0" />
          <stop offset="45%" stopColor="#ffd34d" />
          <stop offset="100%" stopColor="#ff7a1a" />
        </radialGradient>
      </defs>
      <ellipse cx="30" cy="24" rx="16" ry="16" fill="rgb(255 190 60 / 0.25)" style={{ animation: `glow-pulse 1.8s ease-in-out ${delay}s infinite` }} />
      <path
        d="M30 8 C 36 18, 36 26, 30 30 C 24 26, 24 18, 30 8 Z"
        fill="url(#lamp-flame)"
        style={{ transformBox: "fill-box", transformOrigin: "bottom", animation: `flame ${0.6 + (delay % 0.4)}s ease-in-out ${delay}s infinite` }}
      />
      <path d="M8 36 Q30 30 52 36 Q48 52 30 54 Q12 52 8 36 Z" fill="#b4532a" />
      <path d="M8 36 Q30 42 52 36" stroke="#f6b40e" strokeWidth="2" fill="none" />
      <circle cx="22" cy="45" r="1.6" fill="#fff6e0" />
      <circle cx="30" cy="47" r="1.6" fill="#fff6e0" />
      <circle cx="38" cy="45" r="1.6" fill="#fff6e0" />
    </svg>
  );
}

export function LampRow({ count = 9, size }: { count?: number; size?: string }) {
  return (
    <div className="pointer-events-none flex items-end justify-center gap-3 sm:gap-6" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <Lamp key={i} delay={(i * 0.37) % 1.5} size={size} />
      ))}
    </div>
  );
}

/** A traditional kolam that draws itself, line by line, then keeps glowing. */
export function KolamDraw({ className = "" }: { className?: string }) {
  const dots: [number, number][] = [];
  for (let r = -3; r <= 3; r++) for (let c = -3; c <= 3; c++) if (Math.abs(r) + Math.abs(c) <= 4) dots.push([c * 24, r * 24]);
  const loops = [0, 45, 90, 135];
  return (
    <svg viewBox="-130 -130 260 260" className={className} aria-hidden>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {loops.map((a, i) => (
          <ellipse
            key={a}
            rx="112"
            ry="44"
            transform={`rotate(${a})`}
            stroke={i % 2 ? "#f6b40e" : "#fff6e0"}
            strokeWidth="2.4"
            pathLength={1}
            className="kolam-line"
            style={{ animationDelay: `${i * 0.6}s` }}
          />
        ))}
        <circle r="78" stroke="#ff7a1a" strokeWidth="2" pathLength={1} className="kolam-line" style={{ animationDelay: "2.4s" }} />
        {Array.from({ length: 8 }).map((_, i) => (
          <path
            key={i}
            d="M0 -78 C 22 -98, 22 -116, 0 -124 C -22 -116, -22 -98, 0 -78"
            transform={`rotate(${i * 45})`}
            stroke="#e7004c"
            strokeWidth="2.2"
            pathLength={1}
            className="kolam-line"
            style={{ animationDelay: `${2.8 + i * 0.15}s` }}
          />
        ))}
        <circle r="30" stroke="#fff6e0" strokeWidth="2" pathLength={1} className="kolam-line" style={{ animationDelay: "4.2s" }} />
      </g>
      <g fill="#fff6e0">
        {dots.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.6" className="kolam-dot" style={{ animationDelay: `${(i % 12) * 0.05}s` }} />
        ))}
      </g>
    </svg>
  );
}

/** Huge full-screen numbers for the final ten seconds — made for the projector. */
export function FinalCountdown({ seconds }: { seconds: number }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 grid place-items-center bg-cs-night/55 backdrop-blur-[2px]" aria-live="assertive">
      <div className="text-center">
        <span
          key={seconds}
          className="final-count block font-display font-bold leading-none text-gradient-sun"
          style={{ fontSize: "min(46vw, 62vh)" }}
        >
          {seconds}
        </span>
        <p className="font-display text-2xl text-turmeric-soft sm:text-4xl">பொங்கல் வருகிறது…</p>
      </div>
    </div>
  );
}
