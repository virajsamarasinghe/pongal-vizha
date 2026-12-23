import { requireAdmin } from "@/lib/auth";
import { cloudinaryConfig, signParams } from "@/lib/cloudinary";

/**
 * Step 1 of an upload: tells the browser where to send the file.
 * With Cloudinary configured it returns signed upload parameters;
 * otherwise the browser falls back to uploading into MongoDB (GridFS).
 */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const { kind } = (await req.json().catch(() => ({}))) as { kind?: string };
  const cfg = cloudinaryConfig();
  if (!cfg) return Response.json({ mode: "gridfs" });

  const folder = `${cfg.folder}/${kind === "music" ? "music" : "videos"}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder, timestamp };
  return Response.json({
    mode: "cloudinary",
    cloudName: cfg.cloudName,
    apiKey: cfg.apiKey,
    // Audio is uploaded as resource_type "video" in Cloudinary.
    resourceType: "video",
    params,
    signature: signParams(params, cfg.apiSecret),
  });
}
