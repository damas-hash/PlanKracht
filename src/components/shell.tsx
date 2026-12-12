import Link from "next/link";
import { logoutAction } from "@/app/login/actions";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <a
        href="#inhoud"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-20 focus:rounded-full focus:bg-paper focus:px-4 focus:py-2"
      >
        Naar inhoud
      </a>
      <header className="sticky top-0 z-10 border-b border-line bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <Link href="/aanvragen" className="font-serif text-2xl tracking-tight">
            PlanKracht
          </Link>
          <nav className="flex items-center gap-2 text-sm">
            <Link href="/aanvragen" className="rounded-full px-3 py-2 text-ink hover:text-accent">
              Aanvragen
            </Link>
            <Link href="/trainers" className="rounded-full px-3 py-2 text-ink hover:text-accent">
              Trainers
            </Link>
            <form action={logoutAction}>
              <button type="submit" className="rounded-full px-3 py-2 text-muted hover:text-ink">
                Uitloggen
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main id="inhoud" className="mx-auto max-w-5xl px-6 py-12">
        {children}
      </main>
    </div>
  );
}
