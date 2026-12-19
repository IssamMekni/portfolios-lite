import { failure, success } from "@/lib/result";
import * as profilesService from "@/features/profiles/profiles.service";
import {
  getDefaultTemplateOptions,
  getTemplate,
} from "@/features/templates/registry";
import * as draftsRepository from "./drafts.repository";
import { MAX_DRAFTS_PER_USER } from "./drafts.constants";
import type {
  DraftCopyResult,
  DeleteDraftResult,
  DraftEditorDataResult,
  DraftListResult,
  DraftResult,
  DraftSaveResult,
} from "./drafts.types";
import type {
  CopyDraftGeneralInput,
  DraftInput,
  SaveDraftGeneralInput,
} from "./drafts.schema";

function isLimitError(error: { code: string; message: string }) {
  return error.code === "23514" && error.message === "Portfolio limit reached";
}

export async function listDrafts(userId: string): Promise<DraftListResult> {
  return success(await draftsRepository.listDrafts(userId));
}

export async function getDraftForEditor(
  userId: string,
  draftId: string,
): Promise<DraftEditorDataResult> {
  const draft = await draftsRepository.getDraftById(userId, draftId);
  if (!draft) {
    return failure("NOT_FOUND", "This portfolio could not be found.");
  }

  const avatarUrl = draft.general.avatarPath
    ? await draftsRepository.getAvatarPublicUrl(draft.general.avatarPath)
    : null;

  return success({ draft, avatarUrl });
}

export async function saveDraftGeneral(
  userId: string,
  input: SaveDraftGeneralInput,
): Promise<DraftSaveResult> {
  const { updatedAt, error } = await draftsRepository.saveDraftGeneral(
    userId,
    input.id,
    input.expectedUpdatedAt,
    input.general,
  );
  if (error) {
    throw error;
  }
  if (updatedAt) {
    return success({ updatedAt });
  }

  const draft = await draftsRepository.getDraftById(userId, input.id);
  if (!draft) {
    return failure("NOT_FOUND", "This portfolio could not be found.");
  }

  return failure(
    "CONFLICT",
    "This portfolio was changed in another tab. Reload to continue.",
  );
}

export async function copyDraftGeneralFromProfile(
  userId: string,
  input: CopyDraftGeneralInput,
): Promise<DraftCopyResult> {
  const profile = await profilesService.getProfile(userId);
  if (!profile.ok) {
    return profile;
  }

  const result = await saveDraftGeneral(userId, {
    ...input,
    general: profile.data.general,
  });
  if (!result.ok) {
    return result;
  }

  return success({
    updatedAt: result.data.updatedAt,
    general: profile.data.general,
  });
}

export async function createDraft(
  userId: string,
  input: DraftInput,
): Promise<DraftResult> {
  const profile = await profilesService.getProfile(userId);
  if (!profile.ok) {
    return profile;
  }

  if ((await draftsRepository.getDraftCount(userId)) >= MAX_DRAFTS_PER_USER) {
    return failure("LIMIT_REACHED", "You can create up to 5 portfolios.");
  }

  const template = getTemplate(input.templateId);
  const { draft, error } = await draftsRepository.createDraft(userId, {
    name: input.name,
    templateId: template.id,
    templateOptions: getDefaultTemplateOptions(template),
    general: profile.data.general,
  });

  if (error && isLimitError(error)) {
    return failure("LIMIT_REACHED", "You can create up to 5 portfolios.");
  }
  if (error) {
    throw error;
  }
  if (!draft) {
    throw new Error("Portfolio creation completed without returning a draft");
  }

  return success(draft);
}

export async function renameDraft(
  userId: string,
  draftId: string,
  name: string,
): Promise<DraftResult> {
  const { draft, error } = await draftsRepository.renameDraft(
    userId,
    draftId,
    name,
  );
  if (error) {
    throw error;
  }
  if (!draft) {
    return failure("NOT_FOUND", "This portfolio could not be found.");
  }

  return success(draft);
}

export async function duplicateDraft(
  userId: string,
  draftId: string,
  name: string,
): Promise<DraftResult> {
  const { draftId: newDraftId, error } = await draftsRepository.duplicateDraft(
    draftId,
    name,
  );
  if (error && isLimitError(error)) {
    return failure("LIMIT_REACHED", "You can create up to 5 portfolios.");
  }
  if (error?.code === "P0002") {
    return failure("NOT_FOUND", "This portfolio could not be found.");
  }
  if (error) {
    throw error;
  }
  if (!newDraftId) {
    throw new Error("Portfolio duplication completed without returning an ID");
  }

  const draft = await draftsRepository.getDraftById(userId, newDraftId);
  if (!draft) {
    throw new Error(
      "Portfolio duplication completed without returning a draft",
    );
  }

  return success(draft);
}

export async function deleteDraft(
  userId: string,
  draftId: string,
): Promise<DeleteDraftResult> {
  const { deleted, error } = await draftsRepository.deleteDraft(
    userId,
    draftId,
  );
  if (error) {
    throw error;
  }
  if (!deleted) {
    return failure("NOT_FOUND", "This portfolio could not be found.");
  }

  return success(undefined);
}
