import { PageHeader } from "@/components/app-shell/page-header";

export default function PortfoliosPage() {
  return (
    <>
      <PageHeader
        title="Portfolios"
        description="Create and manage your portfolio versions."
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <p className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-muted">
          Your portfolios will appear here when you create one.
        </p>
      </main>
    </>
  );
}
