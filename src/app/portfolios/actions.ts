"use server";

import { revalidatePath } from "next/cache";
import { failure } from "@/lib/result";
import * as authService from "@/features/auth/auth.service";
import * as draftsService from "@/features/drafts/drafts.service";
import {
  copyDraftGeneralSchema,
  createDraftSchema,
  deleteDraftSchema,
  duplicateDraftSchema,
  renameDraftSchema,
  saveDraftGeneralSchema,
} from "@/features/drafts/drafts.schema";
import type {
  DraftCopyResult,
  DeleteDraftResult,
  DraftSaveResult,
  DraftResult,
} from "@/features/drafts/drafts.types";
import type { ActionResult } from "@/lib/result";

function validationFailure(
  fieldErrors: Record<string, string[] | undefined>,
): ActionResult<never> {
  return failure(
    "VALIDATION",
    "Check the highlighted fields and try again.",
    Object.fromEntries(
      Object.entries(fieldErrors).flatMap(([field, messages]) =>
        messages?.[0] ? [[field, messages[0]]] : [],
      ),
    ),
  );
}

export async function createDraftAction(value: unknown): Promise<DraftResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = createDraftSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await draftsService.createDraft(
    currentUser.data.user.id,
    parsed.data,
  );
  if (result.ok) {
    revalidatePath("/dashboard/portfolios");
  }
  return result;
}

export async function saveDraftGeneralAction(
  value: unknown,
): Promise<DraftSaveResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = saveDraftGeneralSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await draftsService.saveDraftGeneral(
    currentUser.data.user.id,
    parsed.data,
  );
  if (result.ok) {
    revalidatePath(`/dashboard/portfolios/${parsed.data.id}/edit`);
    revalidatePath(`/preview/${parsed.data.id}`);
  }
  return result;
}

export async function copyDraftGeneralAction(
  value: unknown,
): Promise<DraftCopyResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = copyDraftGeneralSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await draftsService.copyDraftGeneralFromProfile(
    currentUser.data.user.id,
    parsed.data,
  );
  if (result.ok) {
    revalidatePath(`/dashboard/portfolios/${parsed.data.id}/edit`);
    revalidatePath(`/preview/${parsed.data.id}`);
  }
  return result;
}

export async function renameDraftAction(value: unknown): Promise<DraftResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = renameDraftSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await draftsService.renameDraft(
    currentUser.data.user.id,
    parsed.data.id,
    parsed.data.name,
  );
  if (result.ok) {
    revalidatePath("/dashboard/portfolios");
  }
  return result;
}

export async function duplicateDraftAction(
  value: unknown,
): Promise<DraftResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = duplicateDraftSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await draftsService.duplicateDraft(
    currentUser.data.user.id,
    parsed.data.id,
    parsed.data.name,
  );
  if (result.ok) {
    revalidatePath("/dashboard/portfolios");
  }
  return result;
}

export async function deleteDraftAction(
  value: unknown,
): Promise<DeleteDraftResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = deleteDraftSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await draftsService.deleteDraft(
    currentUser.data.user.id,
    parsed.data.id,
  );
  if (result.ok) {
    revalidatePath("/dashboard/portfolios");
  }
  return result;
}
