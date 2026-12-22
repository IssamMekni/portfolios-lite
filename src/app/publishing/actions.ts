"use server";

import { revalidatePath, updateTag } from "next/cache";
import * as authService from "@/features/auth/auth.service";
import * as publishingService from "@/features/publishing/publishing.service";
import { publishingDraftIdSchema } from "@/features/publishing/publishing.schema";
import { deleteDraftSchema } from "@/features/drafts/drafts.schema";
import type { DeleteDraftResult } from "@/features/drafts/drafts.types";
import { failure, type ActionResult } from "@/lib/result";
import { publicPortfolioCacheTag } from "@/features/publishing/public-publishing.service";

function validationFailure(): ActionResult<never> {
  return failure("VALIDATION", "Choose a valid portfolio.");
}
export async function getPublishReadinessAction(value: unknown) {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = publishingDraftIdSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure();
  }

  return publishingService.getPublishReadiness(
    currentUser.data.user.id,
    parsed.data.draftId,
  );
}

export async function getPublishingStatusAction(value: unknown) {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) return currentUser;
  const parsed = publishingDraftIdSchema.safeParse(value);
  if (!parsed.success) return validationFailure();
  return publishingService.getPublishingStatus(currentUser.data.user.id, parsed.data.draftId);
}

export async function publishDraftAction(value: unknown) {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = publishingDraftIdSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure();
  }

  const result = await publishingService.publishDraft(
    currentUser.data.user.id,
    parsed.data.draftId,
  );
  if (result.ok) {
    updateTag(publicPortfolioCacheTag(result.data.username));
    revalidatePath(`/${result.data.username}`);
    revalidatePath("/dashboard", "layout");
  }

  return result;
}

export async function unpublishAction() {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const result = await publishingService.unpublish(currentUser.data.user.id);
  if (result.ok) {
    if (result.data.username) {
      updateTag(publicPortfolioCacheTag(result.data.username));
      revalidatePath(`/${result.data.username}`);
    }
    revalidatePath("/dashboard", "layout");
  }

  return result;
}

export async function deleteDraftAndUnpublishAction(
  value: unknown,
): Promise<DeleteDraftResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = deleteDraftSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure();
  }

  const status = await publishingService.getPublishingStatus(
    currentUser.data.user.id,
    parsed.data.id,
  );
  if (!status.ok) {
    return status;
  }

  const result = await publishingService.deleteDraft(
    currentUser.data.user.id,
    parsed.data.id,
  );
  if (result.ok) {
    if (status.data.status === "live") {
      updateTag(publicPortfolioCacheTag(status.data.username));
      revalidatePath(`/${status.data.username}`);
    } else if (status.data.status === "live-with-changes") {
      updateTag(publicPortfolioCacheTag(status.data.username));
      revalidatePath(`/${status.data.username}`);
    }
    revalidatePath("/dashboard", "layout");
  }
  return result;
}
