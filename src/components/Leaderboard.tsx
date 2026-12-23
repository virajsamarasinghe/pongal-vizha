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
        <h1 className="mt-2 break-words font-display text-[clamp(1.75rem,8vw,3rem)] font-bold leading-tight text-gradient-sun">{data?.title ?? "…"}</h1>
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
                <RankRow key={r._id} r={r} place={i + 4} />
              ))}
            </ol>
          )}
        </>
      )}

      {data && !closed && data.rows.length > 0 && (
        <>
          <div className="mx-auto mt-8 flex max-w-2xl items-end justify-center gap-2 sm:mt-10 sm:gap-3">
            {PODIUM.map((p) => {
              const row = data.rows[p.place - 1];
              return (
                <div key={p.place} className="flex w-1/3 flex-col items-center">
                  {row ? (
                    <>
                      <span className="text-[clamp(1.75rem,9vw,2.25rem)]">{p.medal}</span>
                      <span className="mt-1 line-clamp-2 max-w-full break-words text-center text-sm font-semibold leading-tight sm:text-base">{row.name}</span>
                      <span className="line-clamp-1 max-w-full break-all text-center text-[11px] text-rice/60 sm:text-xs">{row.team}</span>
                      <span className="font-display text-lg text-turmeric sm:text-xl">{row.score} pts</span>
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
              <RankRow key={r._id} r={r} place={i + 4} />
            ))}
          </ol>
        </>
      )}
    </Shell>
  );
}

/** One ranking line (4th place onwards): name and team/time stack so names stay readable on small phones. */
function RankRow({ r, place }: { r: { name: string; team: string; durationMs: number; score: number; maxScore: number }; place: number }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2.5 ring-1 ring-white/10 sm:gap-4 sm:px-4 sm:py-3">
      <span className="w-7 shrink-0 text-center font-display text-xl text-turmeric sm:w-8">{place}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate font-semibold">{r.name}</span>
        <span className="block truncate text-xs text-rice/50 sm:text-sm">
          {r.team ? `${r.team} · ` : ""}
          {formatDuration(r.durationMs)}
        </span>
      </span>
      <span className="shrink-0 text-right font-bold tabular-nums">
        {r.score}
        <span className="text-rice/40">/{r.maxScore}</span>
      </span>
    </li>
  );
}
