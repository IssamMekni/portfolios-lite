import { PageHeader } from "@/components/app-shell/page-header";

export default function ProfilePage() {
  return (
    <>
      <PageHeader
        title="Profile"
        description="Set the starting details for new portfolios."
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <p className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-muted">
          Your main profile will be available here.
        </p>
      </main>
    </>
  );
}
