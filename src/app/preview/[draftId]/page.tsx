import { Suspense } from "react";
import { io } from "next/cache";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import * as authService from "@/features/auth/auth.service";
import { DraftPreview } from "@/features/drafts/components/draft-preview";
import { draftIdSchema } from "@/features/drafts/drafts.schema";
import * as draftsService from "@/features/drafts/drafts.service";
import { toDraftPreviewData } from "@/features/drafts/preview-message.schema";

export const metadata: Metadata = {
  title: "Portfolio preview",
  robots: { index: false, follow: false },
};

type PreviewPageProps = {
  params: Promise<{ draftId: string }>;
};

async function PreviewContent({ params }: PreviewPageProps) {
  await io();
  const { draftId } = await params;
  const parsedId = draftIdSchema.safeParse(draftId);
  if (!parsedId.success) {
    notFound();
  }

  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    if (currentUser.error.code === "UNAUTHENTICATED") {
      redirect(`/login?next=%2Fpreview%2F${parsedId.data}`);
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

  return (
    <DraftPreview
      data={toDraftPreviewData(
        result.data.draft.general,
        result.data.avatarUrl,
        result.data.attachedProjects,
      )}
      options={result.data.draft.templateOptions}
      templateId={result.data.draft.templateId}
    />
  );
}

export default function PreviewPage(props: PreviewPageProps) {
  return (
    <Suspense
      fallback={
        <main
          aria-label="Loading portfolio preview"
          className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted"
          role="status"
        >
          Loading preview…
        </main>
      }
    >
      <PreviewContent params={props.params} />
    </Suspense>
  );
}
