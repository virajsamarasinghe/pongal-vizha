"use client";

import { useEffect, useState } from "react";

/**
 * Server time, ticking. `offset` is (server clock − local clock), measured from a response's
 * serverNow, so every phone and the projector count down to the same moment.
 * Returns 0 until mounted (keeps the first render the same on server and client).
 */
export function useServerNow(offset: number, everyMs = 500) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now() + offset);
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, everyMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [offset, everyMs]);
  return now;
}

/** Offset from a response that carries serverNow, correcting for half the round trip. */
export function clockOffset(serverNow: number, sentAt: number) {
  const rtt = Date.now() - sentAt;
  return serverNow + rtt / 2 - Date.now();
}

/** 75_000 → "1:15", 3_725_000 → "1:02:05" */
export function formatClock(ms: number) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}
