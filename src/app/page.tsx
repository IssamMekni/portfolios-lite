import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-4xl font-semibold tracking-tight text-ink">Portfolios</h1>
        <p className="mt-3 text-base text-ink-muted">Your portfolio, live in five minutes.</p>
        <nav aria-label="Account" className="mt-8 flex justify-center gap-3">
          <Link
            className="inline-flex min-h-11 items-center rounded-lg border border-line px-4 text-sm font-medium text-ink hover:bg-surface"
            href="/login"
          >
            Log in
          </Link>
          <Link
            className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent/90"
            href="/signup"
          >
            Create account
          </Link>
        </nav>
      </div>
    </main>
  );
}
