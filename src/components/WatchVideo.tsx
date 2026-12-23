"use client";

import { useEffect, useRef, useState } from "react";
import { formatClock } from "@/lib/useClock";

type Props = {
  src: string;
  /** already unlocked: free to rewatch and skip */
  watched: boolean;
  /** called once, when the video reaches the end (or cannot be played at all) */
  onWatched: () => void;
};

/**
 * A question video that must be watched to the end before the answers unlock.
 * Skipping ahead and speeding up are blocked until then; going back is always fine.
 */
export function WatchVideo({ src, watched, onWatched }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const furthest = useRef(0);
  const done = useRef(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [needsTap, setNeedsTap] = useState(false);
  const [failed, setFailed] = useState(false);
  const [warned, setWarned] = useState(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    setProgress(1);
    onWatched();
  };
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  });

  // Start playing straight away; phones that block autoplay with sound get a big play button instead.
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const t = setTimeout(() => {
      v.play().catch(() => setNeedsTap(true));
    }, 0);
    return () => clearTimeout(t);
  }, []);

  // If the video can't be played at all, don't lock the player out of the question.
  useEffect(() => {
    if (!failed) return;
    const t = setTimeout(() => finishRef.current(), 0);
    return () => clearTimeout(t);
  }, [failed]);

  const locked = !watched;

  return (
    <div className="mt-4">
      <div className="relative overflow-hidden rounded-2xl bg-black">
        <video
          ref={ref}
          src={src}
          controls
          playsInline
          preload="auto"
          disablePictureInPicture
          controlsList="nodownload noplaybackrate noremoteplayback"
          className="max-h-[50vh] w-full"
          onLoadedMetadata={(e) => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
          onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
          onPlay={() => setNeedsTap(false)}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (!v.seeking && v.currentTime > furthest.current) furthest.current = v.currentTime;
            if (Number.isFinite(v.duration) && v.duration > 0) setProgress(Math.min(1, furthest.current / v.duration));
          }}
          onSeeking={(e) => {
            const v = e.currentTarget;
            // No skipping ahead before the end has been reached once.
            if (locked && !done.current && v.currentTime > furthest.current + 0.75) {
              v.currentTime = furthest.current;
              setWarned(true);
            }
          }}
          onRateChange={(e) => {
            if (locked && !done.current && e.currentTarget.playbackRate > 1) e.currentTarget.playbackRate = 1;
          }}
          onEnded={() => finish()}
          onError={() => setFailed(true)}
        />
        {needsTap && locked && (
          <button
            type="button"
            onClick={() => ref.current?.play().catch(() => {})}
            className="absolute inset-0 grid place-items-center bg-black/55 text-center"
          >
            <span>
              <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-turmeric to-saffron text-4xl text-cs-deep shadow-2xl">
                ▶
              </span>
              <span className="mt-3 block font-display text-lg font-bold">Tap to watch the video</span>
            </span>
          </button>
        )}
      </div>

      {/* watch progress */}
      <div className="mt-3 flex items-center gap-3 text-sm">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-[width] duration-300 ${progress >= 1 ? "bg-sugarcane" : "bg-gradient-to-r from-turmeric to-saffron"}`}
            style={{ width: `${progress * 100}%` }}
          />
        </div>
        <span className="shrink-0 tabular-nums text-rice/70">
          {failed
            ? "⚠️ Video unavailable — answer now"
            : progress >= 1 || watched
              ? "✅ Watched"
              : duration
                ? `🎬 ${formatClock((1 - progress) * duration * 1000)} to go`
                : "🎬 Loading…"}
        </span>
      </div>
      {warned && locked && progress < 1 && (
        <p className="mt-1 text-xs text-turmeric-soft">No skipping ahead — watch the whole video to unlock the answers. 🙂</p>
      )}
    </div>
  );
}
