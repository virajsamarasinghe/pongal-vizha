"use client";

import { useSyncExternalStore, type ReactNode } from "react";

/** How long each language stays on screen before switching. */
const PERIOD_MS = 4500;

// One shared clock for the whole page, so every bilingual line switches language at the same moment.
const listeners = new Set<() => void>();
let english = false;
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  if (!timer) {
    timer = setInterval(() => {
      const next = Math.floor(Date.now() / PERIOD_MS) % 2 === 1;
      if (next !== english) {
        english = next;
        listeners.forEach((l) => l());
      }
    }, 250);
  }
  return () => {
    listeners.delete(onChange);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

/** true while the page is showing English (starts in Tamil, same on server and client). */
export function useEnglish() {
  return useSyncExternalStore(
    subscribe,
    () => english,
    () => false,
  );
}

/** Text that switches between Tamil and English every few seconds, with a soft fade. */
export function Bi({ ta, en, className = "" }: { ta: ReactNode; en: ReactNode; className?: string }) {
  const showEn = useEnglish();
  return (
    <span key={showEn ? "en" : "ta"} lang={showEn ? "en" : "ta"} className={`lang-swap ${className}`}>
      {showEn ? en : ta}
    </span>
  );
}
