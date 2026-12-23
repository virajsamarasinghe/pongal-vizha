"use client";

import { useMemo } from "react";

const COLORS = ["#f6b40e", "#ff7a1a", "#e7004c", "#ffe08a", "#6941c6", "#2f8f3a", "#fff6e0"];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A burst of falling marigold petals, rice grains and confetti. Re-mount (change key) to replay. */
export function Petals({ count = 90, duration = 6, seed = 7 }: { count?: number; duration?: number; seed?: number }) {
  const items = useMemo(() => {
    const random = rng(seed);
    return Array.from({ length: count }).map((_, i) => ({
        left: random() * 100,
        delay: random() * 2.5,
        dur: duration * (0.6 + random() * 0.7),
        size: 8 + random() * 14,
        drift: (random() - 0.5) * 240,
        color: COLORS[i % COLORS.length],
        shape: i % 3,
      }));
  }, [count, duration, seed]);
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {items.map((p, i) => (
        <span
          key={i}
          className="petal"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.shape === 2 ? p.size / 2.5 : p.size,
              background: p.color,
              borderRadius: p.shape === 0 ? "50% 0 50% 0" : p.shape === 1 ? "50%" : "2px",
              animationDuration: `${p.dur}s`,
              animationDelay: `${p.delay}s`,
              "--drift": `${p.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
