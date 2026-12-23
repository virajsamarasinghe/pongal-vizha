"use client";

import { useEffect, useState } from "react";
import { api, uploadMedia } from "@/lib/client";
import type { MediaFile } from "@/lib/types";
import { Upload } from "lucide-react";

/** Choose a file from the library or upload a new one on the spot. */
export function MediaPicker({
  kind,
  value,
  onChange,
  label,
}: {
  kind: "video" | "music";
  value: string | null;
  onChange: (id: string | null) => void;
  label?: string;
}) {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => api<MediaFile[]>(`/api/admin/media?kind=${kind}`).then(setFiles).catch(() => {});
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    setProgress(0);
    try {
      const res = await uploadMedia(f, kind, setProgress);
      await load();
      onChange(res._id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setProgress(null);
    }
  };

  return (
    <div>
      {label && <span className="label">{label}</span>}
      <div className="flex flex-wrap items-center gap-2">
        <select className="input max-w-xs" value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
          <option value="">— None —</option>
          {files.map((f) => (
            <option key={f._id} value={f._id}>
              {f.filename}
            </option>
          ))}
        </select>
        <label className="btn-ghost cursor-pointer text-sm">
          <Upload className="size-4" /> Upload {kind}
          <input
            type="file"
            accept={kind === "video" ? "video/*" : "audio/*"}
            className="hidden"
            onChange={(e) => {
              void onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {progress !== null && (
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-gradient-to-r from-turmeric to-saffron" style={{ width: `${progress * 100}%` }} />
        </div>
      )}
      {error && <p className="mt-1 text-sm text-kumkum">{error}</p>}
      {value && kind === "video" && (
        <video src={`/api/media/${value}`} controls preload="metadata" className="mt-3 max-h-48 rounded-xl bg-black" />
      )}
      {value && kind === "music" && <audio src={`/api/media/${value}`} controls className="mt-3 w-full max-w-sm" />}
    </div>
  );
}
