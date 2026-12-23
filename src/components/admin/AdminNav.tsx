"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarClock, Clapperboard, ExternalLink, ListChecks, LogOut, MonitorPlay, Smartphone, Sparkles } from "lucide-react";

const LINKS = [
  { href: "/admin", label: "Event & countdown", Icon: CalendarClock },
  { href: "/admin/quizzes", label: "Quizzes", Icon: ListChecks },
  { href: "/admin/media", label: "Videos & music", Icon: Clapperboard },
];

export function AdminNav() {
  const path = usePathname();
  const router = useRouter();
  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  };
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-cs-night/80 backdrop-blur">
      <div className="h-1 bg-gradient-to-r from-sugarcane via-turmeric via-50% to-kumkum" />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-5 py-3">
        <span className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-turmeric via-saffron to-kumkum text-cs-deep shadow-lg shadow-saffron/20">
            <Sparkles className="size-5" strokeWidth={2.2} />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-bold">Pongal Vizha</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.25em] text-turmeric-soft">Admin console</span>
          </span>
        </span>
        <nav className="ml-auto flex flex-wrap gap-1 text-sm">
          {LINKS.map((l) => {
            const active = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${active ? "bg-turmeric font-semibold text-cs-deep" : "hover:bg-white/10"}`}
              >
                <l.Icon className="size-4" />
                {l.label}
              </Link>
            );
          })}
          <a href="/admin/screen" target="_blank" className="inline-flex items-center gap-1.5 rounded-full bg-kumkum/80 px-3 py-1.5 font-semibold text-white hover:bg-kumkum"><MonitorPlay className="size-4" /> Projector</a>
          <a href="/" target="_blank" className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 hover:bg-white/10"><Smartphone className="size-4" /> Player page <ExternalLink className="size-3 opacity-60" /></a>
          <button onClick={logout} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-rice/70 hover:bg-white/10"><LogOut className="size-4" /> Log out</button>
        </nav>
      </div>
    </header>
  );
}
