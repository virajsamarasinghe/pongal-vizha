"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import type { EventSettings } from "@/lib/types";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { PongalPot } from "@/components/PongalPot";
import { ExternalLink, MonitorPlay, Music, Plus, RotateCcw, Zap } from "lucide-react";

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function minutesFromNow(minutes: number) {
  return new Date(Date.now() + minutes * 60000).toISOString();
}

function describe(ms: number) {
  if (ms <= 0) return "Started 🎉";
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${d ? `${d}d ` : ""}${h}h ${m}m ${s % 60}s to go`;
}

export default function EventAdmin() {
  const [s, setS] = useState<EventSettings | null>(null);
  const [startLocal, setStartLocal] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    api<EventSettings>("/api/admin/settings").then((d) => {
      setNow(Date.now());
      setS(d);
      setStartLocal(toLocalInput(d.startAt));
    });
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const save = async (patch: Partial<EventSettings>, note = "Saved") => {
    setSaving(true);
    setMsg(null);
    try {
      const d = await api<EventSettings>("/api/admin/settings", { method: "PUT", json: patch });
      setS(d);
      setStartLocal(toLocalInput(d.startAt));
      setMsg({ ok: true, text: note });
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  };

  if (!s) return <p className="animate-pulse text-rice/60">Loading…</p>;

  const startMs = s.startAt ? new Date(s.startAt).getTime() : null;
  const quick = (minutes: number) =>
    save({ startAt: minutesFromNow(minutes) }, `Countdown set: ${minutes} min from now`);

  return (
    <>
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className="card">
        <h1 className="font-display text-3xl font-bold text-gradient-sun">Event &amp; countdown</h1>
        <p className="text-sm text-rice/60">Changes appear on the welcome screen within ~10 seconds — no refresh needed.</p>

        <form
          className="mt-6 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void save({
              title: s.title,
              tagline: s.tagline,
              startAt: startLocal ? new Date(startLocal).toISOString() : null,
              lockQuizzesUntilStart: s.lockQuizzesUntilStart,
            });
          }}
        >
          <div>
            <label className="label" htmlFor="title">Event title</label>
            <input id="title" className="input" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="tagline">Tagline</label>
            <input id="tagline" className="input" value={s.tagline} onChange={(e) => setS({ ...s, tagline: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="start">Celebration start time (your local time)</label>
            <input
              id="start"
              type="datetime-local"
              className="input max-w-xs"
              value={startLocal}
              onChange={(e) => setStartLocal(e.target.value)}
            />
            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              <span className="text-rice/50">Quick set:</span>
              {[1, 5, 15, 60].map((m) => (
                <button key={m} type="button" className="chip bg-white/10 hover:bg-white/20" onClick={() => quick(m)}>
                  <Plus className="size-3" />{m} min
                </button>
              ))}
              <button type="button" className="chip bg-kumkum/80 text-white hover:bg-kumkum" onClick={() => quick(0)}>
                <Zap className="size-3 fill-current" /> Start now
              </button>
              <button type="button" className="chip bg-white/10 hover:bg-white/20" onClick={() => save({ startAt: null }, "Countdown cleared")}>
                <RotateCcw className="size-3" /> Clear
              </button>
            </div>
          </div>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              className="h-5 w-5 accent-turmeric"
              checked={s.lockQuizzesUntilStart}
              onChange={(e) => setS({ ...s, lockQuizzesUntilStart: e.target.checked })}
            />
            <span>Lock quizzes until the countdown reaches zero</span>
          </label>
          <div className="flex items-center gap-3">
            <button className="btn-sun" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
            {msg && <span className={msg.ok ? "text-sugarcane" : "text-kumkum"}>{msg.text}</span>}
          </div>
        </form>

        <hr className="my-8 border-white/10" />
        <h2 className="flex items-center gap-2 font-display text-xl font-bold text-turmeric"><Music className="size-5" /> Background music</h2>
        <p className="mb-3 text-sm text-rice/60">
          Leave empty to use the built-in nadaswaram &amp; thavil melody, or upload your own track (MP3/OGG/WAV).
        </p>
        <MediaPicker kind="music" value={s.musicId} onChange={(id) => save({ musicId: id }, id ? "Music set" : "Using built-in melody")} />
      </section>

      <aside className="card-rice h-fit text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-cs-violet">Live status</p>
        <div className="mx-auto -mt-8 w-40">
          <PongalPot
            heat={startMs ? Math.min(1, Math.max(0.1, 1 - (startMs - now) / 3600000)) : 0.15}
            overflow={!!startMs && startMs <= now}
          />
        </div>
        <p className="font-display text-2xl font-bold text-maroon">
          {startMs ? describe(startMs - now) : "No start time set"}
        </p>
        {startMs && (
          <p className="text-sm text-cs-deep/60">
            {new Date(startMs).toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })}
          </p>
        )}
        <a href="/admin/screen" target="_blank" className="btn-violet mt-5"><MonitorPlay className="size-4" /> Open projector screen <ExternalLink className="size-3.5 opacity-70" /></a>
      </aside>
    </div>
    </>
  );
}
