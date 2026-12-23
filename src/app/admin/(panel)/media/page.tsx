"use client";

import { useEffect, useState } from "react";
import { api, formatBytes, uploadMedia } from "@/lib/client";
import type { MediaFile } from "@/lib/types";
import { AudioLines, Cloud, CloudUpload, Database, Film, Music, Trash2 } from "lucide-react";

type Upload = { name: string; progress: number; error?: string };

export default function MediaAdmin() {
  const [files, setFiles] = useState<MediaFile[] | null>(null);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [drag, setDrag] = useState(false);

  const load = () => api<MediaFile[]>("/api/admin/media").then(setFiles);
  useEffect(() => {
    void load();
  }, []);

  const handle = async (list: FileList | null) => {
    if (!list) return;
    for (const f of Array.from(list)) {
      const kind = f.type.startsWith("audio/") ? "music" : "video";
      setUploads((u) => [...u, { name: f.name, progress: 0 }]);
      const update = (patch: Partial<Upload>) =>
        setUploads((u) => u.map((x) => (x.name === f.name ? { ...x, ...patch } : x)));
      try {
        await uploadMedia(f, kind, (p) => update({ progress: p }));
        setUploads((u) => u.filter((x) => x.name !== f.name));
        await load();
      } catch (e) {
        update({ error: (e as Error).message });
      }
    }
  };

  const remove = async (f: MediaFile) => {
    if (!confirm(`Delete “${f.filename}”? Quizzes using it will show no video.`)) return;
    await api(`/api/admin/media/${f._id}`, { method: "DELETE" });
    await load();
  };

  return (
    <div>
      <h1 className="font-display text-3xl font-bold text-gradient-sun">Videos &amp; music</h1>
      <p className="text-sm text-rice/60">Uploaded straight to Cloudinary (or MongoDB if Cloudinary isn&apos;t set up). Use videos in quiz questions or as a quiz intro.</p>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void handle(e.dataTransfer.files);
        }}
        className={`mt-6 flex cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed p-10 text-center transition ${
          drag ? "border-turmeric bg-turmeric/10" : "border-white/20 bg-white/5 hover:border-turmeric/60"
        }`}
      >
        <span className="grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-turmeric to-saffron text-cs-deep shadow-lg"><CloudUpload className="size-8" /></span>
        <span className="mt-2 font-display text-xl">Drop videos or music here, or click to choose</span>
        <span className="text-sm text-rice/50">MP4 / WebM / MOV · MP3 / OGG / WAV</span>
        <input type="file" multiple accept="video/*,audio/*" className="hidden" onChange={(e) => void handle(e.target.files)} />
      </label>

      {uploads.map((u) => (
        <div key={u.name} className="card mt-3 py-3">
          <div className="flex justify-between text-sm">
            <span>{u.name}</span>
            <span className={u.error ? "text-kumkum" : ""}>{u.error ?? `${Math.round(u.progress * 100)}%`}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-gradient-to-r from-turmeric to-saffron transition-all" style={{ width: `${u.progress * 100}%` }} />
          </div>
        </div>
      ))}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {files?.map((f) => (
          <div key={f._id} className="card p-4">
            {f.kind === "video" ? (
              <video src={`/api/media/${f._id}`} controls preload="metadata" className="aspect-video w-full rounded-xl bg-black" />
            ) : (
              <div className="grid aspect-video place-items-center rounded-xl bg-gradient-to-br from-cs-violet to-maroon">
                <AudioLines className="size-12 text-rice/80" strokeWidth={1.5} />
                <audio src={`/api/media/${f._id}`} controls className="w-11/12" />
              </div>
            )}
            <p className="mt-3 truncate font-semibold" title={f.filename}>{f.filename}</p>
            <div className="mt-1 flex items-center justify-between text-xs text-rice/50">
              <span>
                <span className={`chip mr-2 ${f.kind === "video" ? "bg-cs-violet/40" : "bg-sugarcane/50"} text-rice`}>{f.kind === "video" ? <Film className="size-3" /> : <Music className="size-3" />}{f.kind}</span>
                {formatBytes(f.length)} · {f.source === "cloudinary" ? <span className="inline-flex items-center gap-1"><Cloud className="size-3" /> Cloudinary</span> : <span className="inline-flex items-center gap-1"><Database className="size-3" /> MongoDB</span>}
              </span>
              <button onClick={() => remove(f)} className="inline-flex items-center gap-1 text-kumkum hover:underline"><Trash2 className="size-3.5" /> Delete</button>
            </div>
          </div>
        ))}
      </div>
      {files && files.length === 0 && <p className="mt-6 text-rice/50">Nothing uploaded yet.</p>}
    </div>
  );
}
