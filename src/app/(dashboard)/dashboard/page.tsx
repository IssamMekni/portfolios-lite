import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import * as authService from "@/features/auth/auth.service";
import * as draftsService from "@/features/drafts/drafts.service";
import * as publishingService from "@/features/publishing/publishing.service";
import { PublishControls } from "@/features/publishing/components/publish-controls";
import {
  getPublishReadinessAction,
  getPublishingStatusAction,
  publishDraftAction,
  unpublishAction,
} from "@/app/publishing/actions";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app-shell/page-header";

async function DashboardContent() {
  await io();
  const user = await authService.getCurrentUser();
  if (!user.ok) redirect("/login?next=%2Fdashboard");
  const draftsResult = await draftsService.listDrafts(user.data.user.id);
  if (!draftsResult.ok) throw new Error(draftsResult.error.message);
  const drafts = draftsResult.data;
  const statuses = await Promise.all(
    drafts.map((draft) =>
      publishingService.getPublishingStatus(user.data.user.id, draft.id),
    ),
  );
  const liveIndex = statuses.findIndex(
    (result) =>
      result.ok &&
      (result.data.status === "live" ||
        result.data.status === "live-with-changes"),
  );
  const cardIndex = liveIndex >= 0 ? liveIndex : drafts.length ? 0 : -1;
  const cardDraft = cardIndex >= 0 ? drafts[cardIndex] : null;
  const cardStatus =
    cardIndex >= 0 && statuses[cardIndex]?.ok ? statuses[cardIndex].data : null;
  const readiness = cardDraft
    ? await publishingService.getPublishReadiness(
        user.data.user.id,
        cardDraft.id,
      )
    : null;
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {cardDraft && cardStatus && readiness?.ok ? (
        <section
          aria-label="Live portfolio status"
          className="mb-6 rounded-xl border border-line bg-surface p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-ink">
                {cardStatus.status === "live" ||
                cardStatus.status === "live-with-changes"
                  ? "Your live portfolio"
                  : "Publish a portfolio"}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                {cardDraft.name}
                {cardStatus.status === "live-with-changes"
                  ? " · Unpublished changes"
                  : cardStatus.status === "live"
                    ? " · Up to date"
                    : " · Not published yet"}
              </p>
            </div>
            <PublishControls
              draftId={cardDraft.id}
              draftName={cardDraft.name}
              getReadiness={getPublishReadinessAction}
              getStatus={getPublishingStatusAction}
              initialReadiness={readiness.data}
              initialStatus={cardStatus}
              publish={publishDraftAction}
              siteUrl={
                process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
              }
              unpublish={unpublishAction}
            />
          </div>
        </section>
      ) : null}
      <section
        aria-labelledby="first-portfolio-heading"
        className="rounded-xl border border-line bg-surface p-6 sm:p-8"
      >
        <h2
          className="text-xl font-semibold tracking-tight text-ink"
          id="first-portfolio-heading"
        >
          {drafts.length
            ? "Manage your portfolios"
            : "Create your first portfolio"}
        </h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-ink-muted">
          {drafts.length
            ? "Review your portfolio versions and choose which one to publish."
            : "Add your details, choose a template, and publish a link you can share."}
        </p>
        <Link
          className="mt-6 inline-flex min-h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent/90"
          href="/dashboard/portfolios"
        >
          Explore portfolios
        </Link>
      </section>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Overview"
        description="Your portfolio workspace, all in one place."
      />
      <Suspense
        fallback={
          <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
            <section
              aria-label="Loading overview"
              className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-muted"
              role="status"
            >
              Loading your workspace…
            </section>
          </main>
        }
      >
        <DashboardContent />
      </Suspense>
    </>
  );
}
