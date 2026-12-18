import { PageHeader } from "@/components/app-shell/page-header";

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage your username and account."
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <p className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-muted">
          Account settings will be available here.
        </p>
      </main>
    </>
  );
}
