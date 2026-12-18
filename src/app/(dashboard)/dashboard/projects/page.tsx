import { PageHeader } from "@/components/app-shell/page-header";

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="Projects"
        description="Keep the work you want to share in one library."
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <p className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-muted">
          Add projects to build your shared project library.
        </p>
      </main>
    </>
  );
}
