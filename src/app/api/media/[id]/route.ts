import { connection } from "next/server";
import { Readable } from "stream";
import { getDb, getMediaBucket } from "@/lib/mongodb";
import { toObjectId } from "@/lib/data";

/**
 * Stable media URL used everywhere in the app.
 * Cloudinary uploads redirect to their CDN URL; older MongoDB (GridFS) files
 * are streamed with HTTP Range support so videos can seek.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/media/[id]">) {
  await connection();
  const oid = toObjectId((await ctx.params).id);
  if (!oid) return new Response("Not found", { status: 404 });

  const cloud = await (await getDb()).collection("media").findOne({ _id: oid }, { projection: { url: 1 } });
  if (cloud?.url) {
    return new Response(null, { status: 302, headers: { Location: cloud.url, "Cache-Control": "public, max-age=300" } });
  }

  const bucket = await getMediaBucket();
  const file = (await bucket.find({ _id: oid }).limit(1).toArray())[0];
  if (!file) return new Response("Not found", { status: 404 });

  const size = file.length;
  const type = (file.metadata?.contentType as string) || "application/octet-stream";
  const baseHeaders = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=3600",
  };

  const range = req.headers.get("range");
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range);
    let start = m?.[1] ? Number(m[1]) : 0;
    let end = m?.[2] ? Number(m[2]) : size - 1;
    if (!m?.[1] && m?.[2]) {
      // suffix range: last N bytes
      start = Math.max(0, size - Number(m[2]));
      end = size - 1;
    }
    end = Math.min(end, size - 1);
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    const stream = bucket.openDownloadStream(oid, { start, end: end + 1 });
    return new Response(Readable.toWeb(stream) as ReadableStream, {
      status: 206,
      headers: {
        ...baseHeaders,
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Content-Length": String(end - start + 1),
      },
    });
  }

  const stream = bucket.openDownloadStream(oid);
  return new Response(Readable.toWeb(stream) as ReadableStream, {
    headers: { ...baseHeaders, "Content-Length": String(size) },
  });
}
