import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app-shell/page-header";
import {
  createDraftAction,
  deleteDraftAction,
  duplicateDraftAction,
  renameDraftAction,
} from "@/app/portfolios/actions";
import { DraftLibrary } from "@/features/drafts/components/draft-library";
import * as authService from "@/features/auth/auth.service";
import * as draftsService from "@/features/drafts/drafts.service";

async function PortfoliosContent() {
  const currentUser = await authService.getCurrentUser();

  if (!currentUser.ok) {
    if (currentUser.error.code === "UNAUTHENTICATED") {
      redirect("/login?next=%2Fdashboard%2Fportfolios");
    }
    throw new Error(currentUser.error.message);
  }

  const result = await draftsService.listDrafts(currentUser.data.user.id);
  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return (
    <DraftLibrary
      createAction={createDraftAction}
      deleteAction={deleteDraftAction}
      duplicateAction={duplicateDraftAction}
      initialDrafts={result.data}
      renameAction={renameDraftAction}
    />
  );
}

export default function PortfoliosPage() {
  return (
    <>
      <PageHeader
        title="Portfolios"
        description="Create and manage your portfolio versions."
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <section
              aria-label="Loading portfolios"
              className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-muted"
              role="status"
            >
              Loading your portfolios…
            </section>
          }
        >
          <PortfoliosContent />
        </Suspense>
      </main>
    </>
  );
}
