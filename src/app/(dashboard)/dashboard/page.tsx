import Link from "next/link";
import { PageHeader } from "@/components/app-shell/page-header";

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Overview"
        description="Your portfolio workspace, all in one place."
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <section
          aria-labelledby="first-portfolio-heading"
          className="rounded-xl border border-line bg-surface p-6 sm:p-8"
        >
          <h2
            className="text-xl font-semibold tracking-tight text-ink"
            id="first-portfolio-heading"
          >
            Create your first portfolio
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-ink-muted">
            Add your details, choose a template, and publish a link you can
            share.
          </p>
          <Link
            className="mt-6 inline-flex min-h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent/90"
            href="/dashboard/portfolios"
          >
            Explore portfolios
          </Link>
        </section>
      </main>
    </>
  );
}
