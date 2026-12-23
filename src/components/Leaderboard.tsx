"use client";

import { useState } from "react";
import { Shell } from "./Shell";
import { WinnersCeremony } from "./WinnersCeremony";
import { useFestiveAudio } from "@/lib/useFestiveAudio";
import { useBoard } from "./QuizStage";
import { formatDuration } from "@/lib/client";
import { formatClock } from "@/lib/useClock";

const PODIUM = [
  { place: 2, h: "h-28", bg: "from-slate-200 to-slate-400", medal: "🥈" },
  { place: 1, h: "h-40", bg: "from-turmeric to-saffron", medal: "🥇" },
  { place: 3, h: "h-20", bg: "from-clay to-maroon", medal: "🥉" },
];

/** Live leaderboard — refreshes every few seconds, great on the big screen. */
export function Leaderboard({ id }: { id: string }) {
  const { board: data, error, now, status, opensAt, closesAt } = useBoard(id, 4000);
  const audio = useFestiveAudio(null);
  const [ceremonyDone, setCeremonyDone] = useState(false);
  const closed = status === "closed";

  return (
    <Shell wide>
      <div className="text-center">
        <p className={`chip ${status === "closed" ? "bg-turmeric text-cs-deep" : "bg-white/10 text-turmeric"}`}>
          {status === "closed" ? "🏁 Final ranking" : "🏆 Live ranking"}
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold text-gradient-sun sm:text-5xl">{data?.title ?? "…"}</h1>
        {data && (
          <p className="mt-2 text-sm text-rice/70">
            {data.total} {data.total === 1 ? "player" : "players"} · out of {data.maxScore} marks
            {now > 0 && status === "scheduled" && opensAt !== null && <> · starts in <b className="tabular-nums">{formatClock(opensAt - now)}</b></>}
            {now > 0 && status === "live" && closesAt !== null && <> · closes in <b className="tabular-nums text-turmeric">{formatClock(closesAt - now)}</b></>}
          </p>
        )}
        <p className="mt-1 text-xs text-rice/50">Highest marks first · on a tie, the faster player ranks higher</p>
      </div>
      {error && <p className="card mt-6 text-kumkum">⚠️ {error}</p>}
      {data && data.rows.length === 0 && (
        <p className="card mx-auto mt-8 max-w-md text-center text-rice/70">No one has played yet — be the first! 🌾</p>
      )}

      {/* closed: the winners ceremony on stage, then everyone else */}
      {data && closed && data.rows.length > 0 && (
        <>
          <div className="mx-auto mt-8 h-[min(78vh,46rem)] max-w-5xl">
            <WinnersCeremony
              rows={data.rows}
              title={data.title}
              audio={audio}
              onStart={async () => {
                // Don't let a browser that blocks sound hold up the show.
                if (!audio.enabled) await Promise.race([audio.enable().catch(() => {}), new Promise((r) => setTimeout(r, 1200))]);
              }}
              onDone={() => setCeremonyDone(true)}
            />
          </div>
          {ceremonyDone && data.rows.length > 3 && (
            <ol className="animate-pop mx-auto mt-8 max-w-2xl space-y-2">
              {data.rows.slice(3).map((r, i) => (
                <li key={r._id} className="flex items-center gap-4 rounded-2xl bg-white/5 px-4 py-3 ring-1 ring-white/10">
                  <span className="w-8 text-center font-display text-xl text-turmeric">{i + 4}</span>
                  <span className="flex-1 truncate">
                    <span className="font-semibold">{r.name}</span>
                    {r.team && <span className="ml-2 text-sm text-rice/50">{r.team}</span>}
                  </span>
                  <span className="text-sm text-rice/50">{formatDuration(r.durationMs)}</span>
                  <span className="w-24 text-right font-bold">
                    {r.score}
                    <span className="text-rice/40">/{r.maxScore}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}

      {data && !closed && data.rows.length > 0 && (
        <>
          <div className="mx-auto mt-10 flex max-w-2xl items-end justify-center gap-3">
            {PODIUM.map((p) => {
              const row = data.rows[p.place - 1];
              return (
                <div key={p.place} className="flex w-1/3 flex-col items-center">
                  {row ? (
                    <>
                      <span className="text-4xl">{p.medal}</span>
                      <span className="mt-1 max-w-full truncate text-center font-semibold">{row.name}</span>
                      <span className="text-xs text-rice/60">{row.team}</span>
                      <span className="font-display text-xl text-turmeric">{row.score} pts</span>
                    </>
                  ) : (
                    <span className="text-rice/30">—</span>
                  )}
                  <div className={`mt-2 w-full rounded-t-2xl bg-gradient-to-b ${p.bg} ${p.h} grid place-items-center font-display text-4xl font-bold text-cs-deep/70 shadow-xl`}>
                    {p.place}
                  </div>
                </div>
              );
            })}
          </div>

          <ol className="mx-auto mt-8 max-w-2xl space-y-2">
            {data.rows.slice(3).map((r, i) => (
              <li key={r._id} className="flex items-center gap-4 rounded-2xl bg-white/5 px-4 py-3 ring-1 ring-white/10">
                <span className="w-8 text-center font-display text-xl text-turmeric">{i + 4}</span>
                <span className="flex-1 truncate">
                  <span className="font-semibold">{r.name}</span>
                  {r.team && <span className="ml-2 text-sm text-rice/50">{r.team}</span>}
                </span>
                <span className="text-sm text-rice/50">{formatDuration(r.durationMs)}</span>
                <span className="w-24 text-right font-bold">
                  {r.score}
                  <span className="text-rice/40">/{r.maxScore}</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      )}
    </Shell>
  );
}
