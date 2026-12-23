import { requireAdmin } from "@/lib/auth";
import { getDb, getMediaBucket } from "@/lib/mongodb";
import { toObjectId } from "@/lib/data";
import { destroyAsset } from "@/lib/cloudinary";

export async function DELETE(_req: Request, ctx: RouteContext<"/api/admin/media/[id]">) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const oid = toObjectId((await ctx.params).id);
  if (!oid) return Response.json({ error: "Not found" }, { status: 404 });

  const media = (await getDb()).collection("media");
  const doc = await media.findOne({ _id: oid });
  if (doc) {
    try {
      await destroyAsset(doc.publicId, doc.resourceType);
    } catch (e) {
      return Response.json({ error: (e as Error).message }, { status: 502 });
    }
    await media.deleteOne({ _id: oid });
    return Response.json({ ok: true });
  }

  const bucket = await getMediaBucket();
  await bucket.delete(oid).catch(() => {});
  return Response.json({ ok: true });
}
