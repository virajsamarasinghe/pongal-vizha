import { connection } from "next/server";
import { getSettings } from "@/lib/data";

export async function GET() {
  await connection();
  const settings = await getSettings();
  // serverNow lets clients correct for a skewed local clock.
  return Response.json({ settings, serverNow: Date.now() });
}
