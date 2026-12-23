"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Kolam } from "@/components/Decor";
import { api } from "@/lib/client";
import { LogIn, TriangleAlert } from "lucide-react";

export default function AdminLogin() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/admin/login", { method: "POST", json: { username, password } });
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next && next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="kolam-dots relative grid min-h-screen flex-1 place-items-center px-4">
      <Kolam className="pointer-events-none absolute h-[38rem] w-[38rem] animate-spin-slow opacity-10" color="#f6b40e" />
      <form onSubmit={submit} className="card relative w-full max-w-sm">
        <h1 className="font-display text-3xl font-bold text-gradient-sun">Organiser login</h1>
        <p className="text-sm text-rice/60">Manage the countdown, quizzes and videos.</p>
        <label className="label mt-5" htmlFor="user">Username</label>
        <input
          id="user"
          className="input"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoFocus
          required
        />
        <label className="label mt-4" htmlFor="pw">Password</label>
        <input
          id="pw"
          type="password"
          className="input"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        {error && <p className="mt-3 flex items-center gap-1.5 text-sm text-kumkum"><TriangleAlert className="size-4" /> {error}</p>}
        <button className="btn-sun mt-5 w-full" disabled={busy}>{busy ? "Checking…" : <><LogIn className="size-4" /> Enter</>}</button>
      </form>
    </main>
  );
}
