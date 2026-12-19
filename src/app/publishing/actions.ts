"use server";

import { revalidatePath } from "next/cache";
import * as authService from "@/features/auth/auth.service";
import * as publishingService from "@/features/publishing/publishing.service";
import { publishingDraftIdSchema } from "@/features/publishing/publishing.schema";
import { failure, type ActionResult } from "@/lib/result";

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
      revalidatePath(`/${result.data.username}`);
    }
    revalidatePath("/dashboard", "layout");
  }

  return result;
}

export async function getPublishingStatusAction(value: unknown) {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = publishingDraftIdSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure();
  }

  return publishingService.getPublishingStatus(
    currentUser.data.user.id,
    parsed.data.draftId,
  );
}
