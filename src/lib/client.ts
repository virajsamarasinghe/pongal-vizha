"use client";

export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(url, {
    cache: "no-store",
    ...rest,
    headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...rest.headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}

type SignResponse =
  | { mode: "gridfs" }
  | {
      mode: "cloudinary";
      cloudName: string;
      apiKey: string;
      resourceType: string;
      params: Record<string, string | number>;
      signature: string;
    };

type Uploaded = { _id: string; filename: string };

const CHUNK = 20 * 1024 * 1024; // Cloudinary chunked upload: 20 MB pieces

function xhrSend(
  url: string,
  body: XMLHttpRequestBodyInit,
  headers: Record<string, string>,
  onProgress: (loaded: number) => void,
) {
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => onProgress(e.loaded);
    xhr.onload = () => {
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else {
        const err = data.error as { message?: string } | string | undefined;
        reject(new Error((typeof err === "string" ? err : err?.message) || `Upload failed (${xhr.status})`));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(body);
  });
}

/** Fallback: stream the file into MongoDB GridFS through our server. */
async function uploadToGridFs(file: File, kind: "video" | "music", onProgress: (p: number) => void) {
  const data = await xhrSend(
    "/api/admin/media",
    file,
    {
      "Content-Type": file.type || (kind === "video" ? "video/mp4" : "audio/mpeg"),
      "x-filename": encodeURIComponent(file.name),
      "x-kind": kind,
    },
    (loaded) => onProgress(loaded / file.size),
  );
  return data as Uploaded;
}

/** Upload straight from the browser to Cloudinary, in chunks for large files. */
async function uploadToCloudinary(
  file: File,
  kind: "video" | "music",
  sign: Extract<SignResponse, { mode: "cloudinary" }>,
  onProgress: (p: number) => void,
) {
  const url = `https://api.cloudinary.com/v1_1/${sign.cloudName}/${sign.resourceType}/upload`;
  const uploadId = `pv-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let result: Record<string, unknown> = {};
  for (let start = 0; start < file.size; start += CHUNK) {
    const end = Math.min(start + CHUNK, file.size);
    const form = new FormData();
    form.append("file", file.slice(start, end), file.name);
    form.append("api_key", sign.apiKey);
    form.append("signature", sign.signature);
    for (const [k, v] of Object.entries(sign.params)) form.append(k, String(v));
    const headers: Record<string, string> =
      file.size > CHUNK
        ? { "X-Unique-Upload-Id": uploadId, "Content-Range": `bytes ${start}-${end - 1}/${file.size}` }
        : {};
    result = await xhrSend(url, form, headers, (loaded) => onProgress(Math.min(1, (start + loaded) / file.size)));
  }
  // The last chunk's response describes the finished asset; register it with our server.
  return api<Uploaded>("/api/admin/media/register", {
    method: "POST",
    json: { kind, filename: file.name, contentType: file.type, result },
  });
}

/** Upload a video or music file with progress (0..1): Cloudinary when configured, MongoDB otherwise. */
export async function uploadMedia(file: File, kind: "video" | "music", onProgress: (p: number) => void) {
  if (kind === "video" && !file.type.startsWith("video/")) throw new Error("Please choose a video file");
  if (kind === "music" && !file.type.startsWith("audio/")) throw new Error("Please choose an audio file");
  const sign = await api<SignResponse>("/api/admin/media/sign", { method: "POST", json: { kind } });
  return sign.mode === "cloudinary"
    ? uploadToCloudinary(file, kind, sign, onProgress)
    : uploadToGridFs(file, kind, onProgress);
}

export function formatDuration(ms: number) {
  const s = Math.round(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
}

export function formatBytes(n: number) {
  if (n > 1024 * 1024 * 1024) return `${(n / 1024 / 1024 / 1024).toFixed(1)} GB`;
  if (n > 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(n / 1024))} KB`;
}

export const OPTION_STYLES = [
  { bg: "from-turmeric to-saffron", text: "text-cs-deep", ring: "ring-turmeric", letter: "அ", latin: "A" },
  { bg: "from-sugarcane to-leaf", text: "text-white", ring: "ring-sugarcane", letter: "ஆ", latin: "B" },
  { bg: "from-kumkum to-maroon", text: "text-white", ring: "ring-kumkum", letter: "இ", latin: "C" },
  { bg: "from-cs-violet to-cs-deep", text: "text-white", ring: "ring-cs-violet", letter: "ஈ", latin: "D" },
  { bg: "from-saffron to-clay", text: "text-white", ring: "ring-saffron", letter: "உ", latin: "E" },
  { bg: "from-sky-500 to-indigo-700", text: "text-white", ring: "ring-sky-400", letter: "ஊ", latin: "F" },
];
