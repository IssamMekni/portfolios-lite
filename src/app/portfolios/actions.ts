"use server";

import { revalidatePath } from "next/cache";
import { failure } from "@/lib/result";
import * as authService from "@/features/auth/auth.service";
import * as draftsService from "@/features/drafts/drafts.service";
import {
  copyDraftGeneralSchema,
  createAndAttachDraftProjectSchema,
  createDraftSchema,
  deleteDraftSchema,
  draftProjectSchema,
  duplicateDraftSchema,
  reorderDraftProjectsSchema,
  renameDraftSchema,
  saveDraftProjectSchema,
  saveDraftGeneralSchema,
  saveDraftTemplateSchema,
} from "@/features/drafts/drafts.schema";
import type {
  DraftCopyResult,
  DeleteDraftResult,
  DraftProjectListResult,
  DraftSaveResult,
  DraftResult,
  DraftTemplateSaveResult,
} from "@/features/drafts/drafts.types";
import type { SaveProjectResult } from "@/features/projects/projects.types";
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

function nestedValidationFailure(
  issues: Array<{ path: PropertyKey[]; message: string }>,
  parentKey: string,
): ActionResult<never> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const path = issue.path[0] === parentKey ? issue.path.slice(1) : issue.path;
    const field = String(path[0] ?? "general");
    fieldErrors[field] ??= issue.message;
  }
  return failure(
    "VALIDATION",
    "Check the highlighted fields and try again.",
    fieldErrors,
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
    return nestedValidationFailure(parsed.error.issues, "general");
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

export async function saveDraftTemplateAction(
  value: unknown,
): Promise<DraftTemplateSaveResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = saveDraftTemplateSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await draftsService.saveDraftTemplate(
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

export async function attachProjectToDraftAction(
  value: unknown,
): Promise<DraftProjectListResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = draftProjectSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await draftsService.attachProjectToDraft(
    currentUser.data.user.id,
    parsed.data,
  );
  if (result.ok) {
    revalidatePath(`/dashboard/portfolios/${parsed.data.draftId}/edit`);
    revalidatePath(`/preview/${parsed.data.draftId}`);
    revalidatePath("/dashboard/projects");
  }
  return result;
}

export async function detachProjectFromDraftAction(
  value: unknown,
): Promise<DraftProjectListResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = draftProjectSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await draftsService.detachProjectFromDraft(
    currentUser.data.user.id,
    parsed.data,
  );
  if (result.ok) {
    revalidatePath(`/dashboard/portfolios/${parsed.data.draftId}/edit`);
    revalidatePath(`/preview/${parsed.data.draftId}`);
    revalidatePath("/dashboard/projects");
  }
  return result;
}

export async function reorderDraftProjectsAction(
  value: unknown,
): Promise<DraftProjectListResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = reorderDraftProjectsSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await draftsService.reorderDraftProjectList(
    currentUser.data.user.id,
    parsed.data,
  );
  if (result.ok) {
    revalidatePath(`/dashboard/portfolios/${parsed.data.draftId}/edit`);
    revalidatePath(`/preview/${parsed.data.draftId}`);
  }
  return result;
}

export async function createAndAttachDraftProjectAction(
  value: unknown,
): Promise<SaveProjectResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = createAndAttachDraftProjectSchema.safeParse(value);
  if (!parsed.success) {
    return nestedValidationFailure(parsed.error.issues, "project");
  }

  const result = await draftsService.createAndAttachProject(
    currentUser.data.user.id,
    parsed.data,
  );
  if (result.ok) {
    revalidatePath("/dashboard/projects");
    revalidatePath(`/dashboard/portfolios/${parsed.data.draftId}/edit`);
    revalidatePath(`/preview/${parsed.data.draftId}`);
  }
  return result;
}

export async function saveAttachedDraftProjectAction(
  value: unknown,
): Promise<SaveProjectResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = saveDraftProjectSchema.safeParse(value);
  if (!parsed.success) {
    return nestedValidationFailure(parsed.error.issues, "project");
  }

  const result = await draftsService.saveAttachedProject(
    currentUser.data.user.id,
    parsed.data,
  );
  if (result.ok) {
    revalidatePath("/dashboard/projects");
    revalidatePath(`/dashboard/portfolios/${parsed.data.draftId}/edit`);
    revalidatePath(`/preview/${parsed.data.draftId}`);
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
