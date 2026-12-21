import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import * as authService from "@/features/auth/auth.service";
import { DraftEditor } from "@/features/drafts/components/draft-editor";
import { draftIdSchema } from "@/features/drafts/drafts.schema";
import * as draftsService from "@/features/drafts/drafts.service";
import {
  attachProjectToDraftAction,
  copyDraftGeneralAction,
  createAndAttachDraftProjectAction,
  detachProjectFromDraftAction,
  reorderDraftProjectsAction,
  renameDraftAction,
  saveAttachedDraftProjectAction,
  saveDraftGeneralAction,
  saveDraftTemplateAction,
} from "@/app/portfolios/actions";
import {
  getPublishReadinessAction,
  getPublishingStatusAction,
  publishDraftAction,
  unpublishAction,
} from "@/app/publishing/actions";
import * as publishingService from "@/features/publishing/publishing.service";

export const metadata: Metadata = {
  title: "Edit portfolio",
  robots: { index: false, follow: false },
};

type EditorPageProps = {
  params: Promise<{ draftId: string }>;
};

async function EditorContent({ params }: EditorPageProps) {
  await io();
  const { draftId } = await params;
  const parsedId = draftIdSchema.safeParse(draftId);
  if (!parsedId.success) {
    notFound();
  }

  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    if (currentUser.error.code === "UNAUTHENTICATED") {
      redirect(
        `/login?next=%2Fdashboard%2Fportfolios%2F${parsedId.data}%2Fedit`,
      );
    }
    throw new Error(currentUser.error.message);
  }

  const result = await draftsService.getDraftForEditor(
    currentUser.data.user.id,
    parsedId.data,
  );
  if (!result.ok) {
    if (result.error.code === "NOT_FOUND") {
      notFound();
    }
    throw new Error(result.error.message);
  }

  const [readinessResult, statusResult] = await Promise.all([
    publishingService.getPublishReadiness(currentUser.data.user.id, parsedId.data),
    publishingService.getPublishingStatus(currentUser.data.user.id, parsedId.data),
  ]);
  if (!readinessResult.ok || !statusResult.ok) {
    throw new Error("Could not load publishing status.");
  }

  return (
    <DraftEditor
      attachProjectAction={attachProjectToDraftAction}
      avatarUrl={result.data.avatarUrl}
      copyAction={copyDraftGeneralAction}
      createProjectAction={createAndAttachDraftProjectAction}
      detachProjectAction={detachProjectFromDraftAction}
      draft={result.data.draft}
      attachedProjects={result.data.attachedProjects}
      projectLibrary={result.data.projectLibrary}
      reorderProjectsAction={reorderDraftProjectsAction}
      renameAction={renameDraftAction}
      saveProjectAction={saveAttachedDraftProjectAction}
      saveTemplateAction={saveDraftTemplateAction}
      saveAction={saveDraftGeneralAction}
      publishReadiness={readinessResult.data}
      publishingStatus={statusResult.data}
      getPublishReadinessAction={getPublishReadinessAction}
      getPublishingStatusAction={getPublishingStatusAction}
      publishDraftAction={publishDraftAction}
      unpublishAction={unpublishAction}
      siteUrl={process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}
    />
  );
}

export default function EditorPage(props: EditorPageProps) {
  return (
    <Suspense
      fallback={
        <main
          aria-label="Loading portfolio editor"
          className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center bg-surface text-sm text-ink-muted"
          role="status"
        >
          Loading editor…
        </main>
      }
    >
      <EditorContent params={props.params} />
    </Suspense>
  );
}
