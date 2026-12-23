import Link from "next/link";
import { Kolam, Thoranam } from "./Decor";

/**
 * Page frame for the phone screens. Sizes follow the screen (width and height), so it fits a
 * 320 px phone, a large phone and landscape alike. `compact` trims the chrome for the play screen.
 */
export function Shell({ children, wide = false, compact = false }: { children: React.ReactNode; wide?: boolean; compact?: boolean }) {
  return (
    <main className="kolam-dots relative flex min-h-dvh flex-1 flex-col overflow-x-clip pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      <Thoranam className={compact ? "h-[clamp(34px,min(9vw,7dvh),56px)] opacity-90" : "h-[clamp(44px,min(14vw,9dvh),72px)] opacity-90"} />
      <Kolam className="pointer-events-none fixed -right-24 top-40 h-80 w-80 animate-spin-slow opacity-10" />
      <header
        className={`relative z-30 mx-auto flex w-full max-w-5xl items-center justify-end px-4 sm:px-5 ${
          compact ? "pt-[clamp(30px,min(8vw,6dvh),50px)]" : "pt-[clamp(40px,min(13vw,8.5dvh),66px)]"
        }`}
      >
        <nav className="flex gap-1 text-sm">
          <Link href="/" className="rounded-full px-3 py-2 hover:bg-white/10">Home</Link>
          <Link href="/quiz" className="rounded-full px-3 py-2 hover:bg-white/10">Quizzes</Link>
        </nav>
      </header>
      <div
        className={`relative z-10 mx-auto w-full flex-1 px-4 sm:px-5 ${compact ? "py-3" : "py-[clamp(1rem,3dvh,2rem)]"} ${
          wide ? "max-w-6xl" : "max-w-3xl"
        }`}
      >
        {children}
      </div>
      {!compact && (
        <footer className="relative z-10 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-rice/50">
          Creative Software · Happy Thai Pongal 🌾
        </footer>
      )}
    </main>
  );
}
