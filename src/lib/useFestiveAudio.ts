"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FestiveAudio } from "./festive-audio";

/**
 * Sound for the event. Plays the admin's uploaded track when there is one,
 * otherwise the synthesized temple band. Ticks, bells and conch are always synthesized.
 */
export function useFestiveAudio(musicUrl: string | null) {
  const engine = useRef<FestiveAudio | null>(null);
  const track = useRef<HTMLAudioElement | null>(null);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    return () => {
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
      engine.current?.dispose();
      track.current?.pause();
    };
  }, []);

  const startBackground = useCallback(() => {
    if (musicUrl) {
      if (!track.current || track.current.src !== new URL(musicUrl, location.href).href) {
        track.current?.pause();
        track.current = new Audio(musicUrl);
        track.current.loop = true;
        track.current.volume = 0.6;
      }
      void track.current.play().catch(() => {});
    } else {
      engine.current?.startMusic();
    }
  }, [musicUrl]);

  const stopBackground = useCallback(() => {
    track.current?.pause();
    engine.current?.stopMusic();
  }, []);

  // Switch source if the admin changes the music while the page is open.
  useEffect(() => {
    if (!enabled) return;
    stopBackground();
    startBackground();
  }, [enabled, musicUrl, startBackground, stopBackground]);

  const enable = useCallback(async () => {
    engine.current ??= new FestiveAudio();
    await engine.current.unlock();
    engine.current.bell(undefined, 880, 0.2);
    setEnabled(true);
  }, []);

  const disable = useCallback(() => {
    stopBackground();
    setEnabled(false);
  }, [stopBackground]);

  const tick = useCallback((urgent: boolean) => {
    if (enabled) engine.current?.tick(urgent);
  }, [enabled]);

  const celebrate = useCallback(() => {
    if (!enabled || !engine.current) return;
    if (musicUrl && track.current) {
      track.current.pause();
      engine.current.celebrate(false);
      setTimeout(() => void track.current?.play().catch(() => {}), 3200);
    } else {
      engine.current.celebrate(true);
    }
  }, [enabled, musicUrl]);

  const chime = useCallback(() => enabled && engine.current?.chime(), [enabled]);
  const thud = useCallback(() => enabled && engine.current?.thud(), [enabled]);

  // Winners ceremony: the band (or uploaded track) pauses for the drumroll and comes back after the fanfare.
  const pauseFor = useCallback(
    (ms: number) => {
      track.current?.pause();
      engine.current?.stopMusic();
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
      resumeTimer.current = setTimeout(() => startBackground(), ms);
    },
    [startBackground],
  );
  const drumroll = useCallback(
    (seconds: number) => {
      if (!enabled || !engine.current) return;
      pauseFor(seconds * 1000 + 6000);
      engine.current.drumroll(seconds);
    },
    [enabled, pauseFor],
  );
  const fanfare = useCallback(
    (place: 1 | 2 | 3) => {
      if (!enabled || !engine.current) return;
      pauseFor(place === 1 ? 7000 : 3500);
      engine.current.fanfare(place);
    },
    [enabled, pauseFor],
  );
  const applause = useCallback((seconds: number) => enabled && engine.current?.applause(seconds), [enabled]);

  return { enabled, enable, disable, tick, celebrate, chime, thud, drumroll, fanfare, applause };
}
