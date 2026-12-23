import { checkCredentials, setAdminCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const { username, password } = (await req.json().catch(() => ({}))) as { username?: string; password?: string };
  if (!username || !password || !checkCredentials(username, password)) {
    return Response.json({ error: "Wrong username or password" }, { status: 401 });
  }
  await setAdminCookie();
  return Response.json({ ok: true });
}
