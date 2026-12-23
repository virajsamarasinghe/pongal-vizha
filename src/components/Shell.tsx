import Link from "next/link";
import { Kolam, Thoranam } from "./Decor";

export function Shell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <main className="kolam-dots relative flex min-h-screen flex-1 flex-col overflow-x-hidden">
      <Thoranam className="h-16 opacity-90" />
      <Kolam className="pointer-events-none fixed -right-24 top-40 h-80 w-80 animate-spin-slow opacity-10" />
      <header className="relative z-30 mx-auto flex w-full max-w-5xl items-center justify-end px-5 pt-16">
        <nav className="flex gap-1 text-sm">
          <Link href="/" className="rounded-full px-3 py-1.5 hover:bg-white/10">Home</Link>
          <Link href="/quiz" className="rounded-full px-3 py-1.5 hover:bg-white/10">Quizzes</Link>
        </nav>
      </header>
      <div className={`relative z-10 mx-auto w-full flex-1 px-5 py-8 ${wide ? "max-w-6xl" : "max-w-3xl"}`}>{children}</div>
      <footer className="relative z-10 py-4 text-center text-xs text-rice/50">Creative Software · Happy Thai Pongal 🌾</footer>
    </main>
  );
}
