import { connection } from "next/server";
import { Readable } from "stream";
import { pipeline } from "stream/promises";
import type { ReadableStream as NodeWebReadableStream } from "stream/web";
import { requireAdmin } from "@/lib/auth";
import { getDb, getMediaBucket } from "@/lib/mongodb";
import type { MediaFile } from "@/lib/types";

const MAX_BYTES = Number(process.env.MAX_UPLOAD_MB || 500) * 1024 * 1024;

export async function GET(req: Request) {
  await connection();
  const denied = await requireAdmin();
  if (denied) return denied;
  const kind = new URL(req.url).searchParams.get("kind");
  const bucket = await getMediaBucket();
  const files = await bucket
    .find(kind ? { "metadata.kind": kind } : {})
    .sort({ uploadDate: -1 })
    .toArray();
  const gridfs: MediaFile[] = files.map((f) => ({
    _id: String(f._id),
    filename: f.filename,
    contentType: (f.metadata?.contentType as string) ?? "application/octet-stream",
    length: f.length,
    kind: (f.metadata?.kind as "video" | "music") ?? "video",
    uploadDate: f.uploadDate.toISOString(),
    source: "mongodb",
    url: null,
  }));
  const cloud = await (await getDb())
    .collection("media")
    .find(kind ? { kind } : {})
    .toArray();
  const cloudinary: MediaFile[] = cloud.map((d) => ({
    _id: String(d._id),
    filename: d.filename,
    contentType: d.contentType,
    length: d.length,
    kind: d.kind,
    uploadDate: new Date(d.uploadDate).toISOString(),
    source: "cloudinary",
    url: d.url,
  }));
  const list = [...cloudinary, ...gridfs].sort((a, b) => b.uploadDate.localeCompare(a.uploadDate));
  return Response.json(list);
}

/**
 * Fallback upload when Cloudinary is not configured.
 * Upload a file as the raw request body (streamed straight into GridFS, never buffered whole).
 * Headers: content-type, x-filename (URI-encoded), x-kind: video | music.
 */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const contentType = req.headers.get("content-type") || "application/octet-stream";
  const kind = req.headers.get("x-kind") === "music" ? "music" : "video";
  const filename = decodeURIComponent(req.headers.get("x-filename") || `${kind}-${Date.now()}`);
  const declared = Number(req.headers.get("content-length") || 0);

  if (kind === "video" && !contentType.startsWith("video/"))
    return Response.json({ error: "Please upload a video file" }, { status: 400 });
  if (kind === "music" && !contentType.startsWith("audio/"))
    return Response.json({ error: "Please upload an audio file" }, { status: 400 });
  if (declared > MAX_BYTES)
    return Response.json({ error: `File is larger than ${MAX_BYTES / 1024 / 1024} MB` }, { status: 413 });
  if (!req.body) return Response.json({ error: "Empty upload" }, { status: 400 });

  const bucket = await getMediaBucket();
  const upload = bucket.openUploadStream(filename, { metadata: { kind, contentType } });
  try {
    await pipeline(Readable.fromWeb(req.body as unknown as NodeWebReadableStream), upload);
  } catch (err) {
    await bucket.delete(upload.id).catch(() => {});
    return Response.json({ error: `Upload failed: ${(err as Error).message}` }, { status: 500 });
  }
  return Response.json({ _id: String(upload.id), filename, kind, contentType });
}
