import { createHash } from "crypto";

/**
 * Minimal server-side Cloudinary helpers (no SDK needed).
 * The browser uploads straight to Cloudinary with a signature made here,
 * so large videos never pass through our server.
 */

export function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret, folder: process.env.CLOUDINARY_FOLDER || "pongal-vizha" };
}

/** Cloudinary signature: sha1 of the params sorted by key, joined as a=b&c=d, followed by the secret. */
export function signParams(params: Record<string, string | number>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== "" && params[k] !== undefined)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + apiSecret).digest("hex");
}

/** Checks the signature Cloudinary returns with an upload, proving the result is genuine. */
export function verifyUploadResponse(publicId: string, version: string | number, signature: string, apiSecret: string) {
  const expected = createHash("sha1").update(`public_id=${publicId}&version=${version}${apiSecret}`).digest("hex");
  return expected === signature;
}

/** Deletes an asset from Cloudinary. Audio and video both live under resource_type "video". */
export async function destroyAsset(publicId: string, resourceType = "video") {
  const cfg = cloudinaryConfig();
  if (!cfg) return;
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { invalidate: "true", public_id: publicId, timestamp };
  const body = new URLSearchParams({
    ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])),
    api_key: cfg.apiKey,
    signature: signParams(params, cfg.apiSecret),
  });
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/${resourceType}/destroy`, {
    method: "POST",
    body,
  });
  if (!res.ok) throw new Error(`Cloudinary delete failed (${res.status})`);
}
