import { requireAdmin } from "@/lib/auth";
import { cloudinaryConfig, verifyUploadResponse } from "@/lib/cloudinary";
import { getDb } from "@/lib/mongodb";

type Body = {
  kind?: string;
  filename?: string;
  contentType?: string;
  result?: {
    public_id: string;
    version: number;
    signature: string;
    secure_url: string;
    resource_type: string;
    bytes: number;
    duration?: number;
    format?: string;
  };
};

/** Step 2 of a Cloudinary upload: verify Cloudinary's response and save it in MongoDB. */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const cfg = cloudinaryConfig();
  if (!cfg) return Response.json({ error: "Cloudinary is not configured" }, { status: 400 });

  const body = (await req.json().catch(() => ({}))) as Body;
  const r = body.result;
  if (!r?.public_id || !r.secure_url || !r.signature) {
    return Response.json({ error: "Missing upload result" }, { status: 400 });
  }
  if (!verifyUploadResponse(r.public_id, r.version, r.signature, cfg.apiSecret)) {
    return Response.json({ error: "Upload signature did not verify" }, { status: 400 });
  }
  if (!r.secure_url.startsWith(`https://res.cloudinary.com/${cfg.cloudName}/`)) {
    return Response.json({ error: "Unexpected media URL" }, { status: 400 });
  }

  const kind = body.kind === "music" ? "music" : "video";
  const doc = {
    source: "cloudinary" as const,
    kind,
    filename: String(body.filename || r.public_id).slice(0, 200),
    contentType: String(body.contentType || (kind === "music" ? "audio/mpeg" : "video/mp4")),
    url: r.secure_url,
    publicId: r.public_id,
    resourceType: r.resource_type || "video",
    length: Number(r.bytes) || 0,
    duration: r.duration ?? null,
    format: r.format ?? null,
    uploadDate: new Date(),
  };
  const res = await (await getDb()).collection("media").insertOne(doc);
  return Response.json({ _id: String(res.insertedId), filename: doc.filename, url: doc.url });
}
