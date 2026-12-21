import { failure, success } from "@/lib/result";
import type { ActionResult } from "@/lib/result";
import * as draftsService from "@/features/drafts/drafts.service";
import type { DraftEditorData } from "@/features/drafts/drafts.types";
import { hashPublishedPayload } from "./hash";
import * as publishingRepository from "./publishing.repository";
import {
  getPublishBlockers,
  getPublishWarnings,
  buildPublishedPayload,
} from "./snapshot";
import type {
  PublishReadiness,
  PublishedPortfolio,
  PublishingStatus,
} from "./publishing.schema";
import type { DeleteDraftResult } from "@/features/drafts/drafts.types";
import { syncUsername } from "./username-sync.service";

type PreparedSnapshot = {
  editor: DraftEditorData;
  parsedPayload: ReturnType<typeof buildPublishedPayload>;
};

async function prepareSnapshot(
  userId: string,
  draftId: string,
): Promise<ActionResult<PreparedSnapshot>> {
  const editorResult = await draftsService.getDraftForEditor(userId, draftId);
  if (!editorResult.ok) {
    return editorResult;
  }

  return success({
    editor: editorResult.data,
    parsedPayload: buildPublishedPayload(editorResult.data),
  });
}

function getReadiness(
  prepared: PreparedSnapshot,
  username: string | null,
): PublishReadiness {
  const blockers = getPublishBlockers(prepared.parsedPayload);
  if (!username) {
    blockers.push({
      field: "username",
      message: "Choose a portfolio username before publishing.",
    });
  }

  return {
    canPublish: blockers.length === 0,
    blockers,
    warnings: prepared.parsedPayload.success
      ? getPublishWarnings(prepared.parsedPayload.data)
      : [],
  };
}

export async function getPublishReadiness(
  userId: string,
  draftId: string,
): Promise<ActionResult<PublishReadiness>> {
  const preparedResult = await prepareSnapshot(userId, draftId);
  if (!preparedResult.ok) {
    return preparedResult;
  }

  const username = await publishingRepository.getProfileUsername(userId);
  return success(getReadiness(preparedResult.data, username));
}

export async function publishDraft(
  userId: string,
  draftId: string,
): Promise<ActionResult<PublishedPortfolio>> {
  const preparedResult = await prepareSnapshot(userId, draftId);
  if (!preparedResult.ok) {
    return preparedResult;
  }

  const username = await publishingRepository.getProfileUsername(userId);
  const readiness = getReadiness(preparedResult.data, username);
  if (!readiness.canPublish) {
    return failure(
      "PUBLISH_BLOCKED",
      "Fix the required fields before publishing.",
      Object.fromEntries(
        readiness.blockers.map(({ field, message }) => [field, message]),
      ),
    );
  }

  if (!username || !preparedResult.data.parsedPayload.success) {
    throw new Error("Publish readiness passed without a valid username and payload.");
  }

  const payload = preparedResult.data.parsedPayload.data;
  const publishedAt = new Date().toISOString();
  const publishedPortfolio: PublishedPortfolio = {
    userId,
    username,
    draftId,
    templateId: preparedResult.data.editor.draft.templateId,
    payload,
    contentHash: hashPublishedPayload(payload),
    publishedAt,
  };

  return success(
    await publishingRepository.upsertPublishedPortfolio(publishedPortfolio),
  );
}

export async function unpublish(
  userId: string,
): Promise<ActionResult<{ username: string | null; removed: boolean }>> {
  const { username, error } =
    await publishingRepository.deletePublishedPortfolio(userId);
  if (error) {
    throw error;
  }

  return success({ username, removed: username !== null });
}

export async function deleteDraft(
  userId: string,
  draftId: string,
): Promise<DeleteDraftResult> {
  const editorResult = await draftsService.getDraftForEditor(userId, draftId);
  if (!editorResult.ok) {
    return editorResult;
  }

  const livePortfolio = await publishingRepository.getPublishedPortfolioByUserId(userId);
  if (livePortfolio?.draftId === draftId) {
    const unpublishResult = await unpublish(userId);
    if (!unpublishResult.ok) {
      return unpublishResult;
    }
  }

  return draftsService.deleteDraft(userId, draftId);
}

export async function getPublishingStatus(
  userId: string,
  draftId: string,
): Promise<ActionResult<PublishingStatus>> {
  const [preparedResult, publishedPortfolio] = await Promise.all([
    prepareSnapshot(userId, draftId),
    publishingRepository.getPublishedPortfolioByUserId(userId),
  ]);
  if (!preparedResult.ok) {
    return preparedResult;
  }
  if (!publishedPortfolio) {
    return success({ status: "not-published" });
  }

  if (publishedPortfolio.draftId !== draftId) {
    return success({
      status: "another-live",
      publishedAt: publishedPortfolio.publishedAt,
      liveDraftId: publishedPortfolio.draftId,
      username: publishedPortfolio.username,
    });
  }

  const hasChanges =
    !preparedResult.data.parsedPayload.success ||
    hashPublishedPayload(preparedResult.data.parsedPayload.data) !==
      publishedPortfolio.contentHash;

  return success({
    status: hasChanges ? "live-with-changes" : "live",
    publishedAt: publishedPortfolio.publishedAt,
    username: publishedPortfolio.username,
  });
}

export { syncUsername };
