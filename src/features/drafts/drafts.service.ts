import { failure, success } from "@/lib/result";
import type { ActionResult } from "@/lib/result";
import * as profilesService from "@/features/profiles/profiles.service";
import * as projectsService from "@/features/projects/projects.service";
import type { Project } from "@/features/projects/projects.schema";
import type { SaveProjectResult } from "@/features/projects/projects.types";
import {
  areTemplateOptionsValid,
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
  DraftProjectListResult,
  DraftResult,
  DraftSaveResult,
  DraftTemplateSaveResult,
} from "./drafts.types";
import type {
  CopyDraftGeneralInput,
  CreateAndAttachDraftProjectInput,
  DraftProjectInput,
  DraftInput,
  ReorderDraftProjectsInput,
  SaveDraftProjectInput,
  SaveDraftTemplateInput,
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

  const [projectLibraryResult, projectIds] = await Promise.all([
    projectsService.listProjects(userId),
    draftsRepository.listDraftProjectIds(draftId),
  ]);
  if (!projectLibraryResult.ok) {
    return projectLibraryResult;
  }

  const projectsById = new Map(
    projectLibraryResult.data.map((project) => [project.id, project]),
  );
  const attachedProjects = projectIds.flatMap((id) => {
    const project = projectsById.get(id);
    return project ? [project] : [];
  });

  return success({
    draft,
    avatarUrl,
    projectLibrary: projectLibraryResult.data,
    attachedProjects,
  });
}

type DraftProjectsState = {
  error: ActionResult<never> | null;
  projectIds: string[];
  projectMap: Map<string, Project>;
};

async function getOwnedDraftProjects(
  userId: string,
  draftId: string,
): Promise<DraftProjectsState> {
  const draft = await draftsRepository.getDraftById(userId, draftId);
  if (!draft) {
    return {
      error: failure("NOT_FOUND", "This portfolio could not be found."),
      projectIds: [],
      projectMap: new Map(),
    };
  }

  const [projectIds, libraryResult] = await Promise.all([
    draftsRepository.listDraftProjectIds(draftId),
    projectsService.listProjects(userId),
  ]);
  if (!libraryResult.ok) {
    return {
      error: libraryResult,
      projectIds: [],
      projectMap: new Map(),
    };
  }

  const projectMap = new Map(
    libraryResult.data.map((project) => [project.id, project]),
  );
  return {
    error: null,
    projectIds,
    projectMap,
  };
}

export async function attachProjectToDraft(
  userId: string,
  input: DraftProjectInput,
): Promise<DraftProjectListResult> {
  const state = await getOwnedDraftProjects(userId, input.draftId);
  if (state.error) {
    return state.error;
  }
  const project = state.projectMap.get(input.projectId);
  if (!project) {
    return failure("NOT_FOUND", "This project could not be found.");
  }
  const alreadyAttached = state.projectIds.includes(input.projectId);
  if (!alreadyAttached) {
    const { error: reorderError } = await draftsRepository.reorderDraftProjects(
      input.draftId,
      state.projectIds,
    );
    if (reorderError) {
      throw reorderError;
    }
    const { error } = await draftsRepository.attachDraftProject(
      input.draftId,
      input.projectId,
      state.projectIds.length,
    );
    if (error) {
      throw error;
    }
  }

  const ids = await draftsRepository.listDraftProjectIds(input.draftId);
  return success(
    ids.flatMap((id) => {
      const attachedProject = state.projectMap.get(id);
      if (!attachedProject) {
        return [];
      }
      return [
        id === input.projectId && !alreadyAttached
          ? { ...attachedProject, usageCount: attachedProject.usageCount + 1 }
          : attachedProject,
      ];
    }),
  );
}

export async function detachProjectFromDraft(
  userId: string,
  input: DraftProjectInput,
): Promise<DraftProjectListResult> {
  const state = await getOwnedDraftProjects(userId, input.draftId);
  if (state.error) {
    return state.error;
  }
  const { error } = await draftsRepository.detachDraftProject(
    input.draftId,
    input.projectId,
  );
  if (error) {
    throw error;
  }

  const ids = await draftsRepository.listDraftProjectIds(input.draftId);
  const { error: reorderError } = await draftsRepository.reorderDraftProjects(
    input.draftId,
    ids,
  );
  if (reorderError) {
    throw reorderError;
  }
  return success(
    ids.flatMap((id) => {
      const project = state.projectMap.get(id);
      return project ? [project] : [];
    }),
  );
}

export async function reorderDraftProjectList(
  userId: string,
  input: ReorderDraftProjectsInput,
): Promise<DraftProjectListResult> {
  const state = await getOwnedDraftProjects(userId, input.draftId);
  if (state.error) {
    return state.error;
  }
  const requested = new Set(input.projectIds);
  if (
    requested.size !== input.projectIds.length ||
    requested.size !== state.projectIds.length ||
    [...requested].some((id) => !state.projectIds.includes(id))
  ) {
    return failure(
      "CONFLICT",
      "The portfolio projects changed. Refresh and try again.",
    );
  }

  const { error } = await draftsRepository.reorderDraftProjects(
    input.draftId,
    input.projectIds,
  );
  if (error) {
    throw error;
  }

  return success(
    input.projectIds.flatMap((id) => {
      const project = state.projectMap.get(id);
      return project ? [project] : [];
    }),
  );
}

export async function createAndAttachProject(
  userId: string,
  input: CreateAndAttachDraftProjectInput,
): Promise<SaveProjectResult> {
  const state = await getOwnedDraftProjects(userId, input.draftId);
  if (state.error) {
    return state.error;
  }
  if (input.project.id !== null) {
    return failure("VALIDATION", "Create a new project to attach it.");
  }

  const result = await projectsService.saveProject(userId, input.project);
  if (!result.ok) {
    return result;
  }

  const { error: reorderError } = await draftsRepository.reorderDraftProjects(
    input.draftId,
    state.projectIds,
  );
  const { error } = reorderError
    ? { error: reorderError }
    : await draftsRepository.attachDraftProject(
        input.draftId,
        result.data.project.id,
        state.projectIds.length,
      );
  if (error) {
    const rollback = await projectsService.deleteProject(
      userId,
      result.data.project.id,
    );
    if (!rollback.ok) {
      throw new AggregateError(
        [error, new Error(rollback.error.message)],
        "Project attachment failed and the new project could not be removed.",
      );
    }
    if (rollback.data.imageCleanupWarning) {
      throw new Error(
        "Project attachment failed; the new project was removed but its image could not be removed.",
        { cause: error },
      );
    }
    throw error;
  }
  return success({
    ...result.data,
    project: {
      ...result.data.project,
      usageCount: result.data.project.usageCount + 1,
    },
  });
}

export async function saveAttachedProject(
  userId: string,
  input: SaveDraftProjectInput,
): Promise<SaveProjectResult> {
  const state = await getOwnedDraftProjects(userId, input.draftId);
  if (state.error) {
    return state.error;
  }
  if (!state.projectIds.includes(input.project.id)) {
    return failure(
      "NOT_FOUND",
      "This project is not attached to this portfolio.",
    );
  }

  return projectsService.saveProject(userId, input.project);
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

export async function saveDraftTemplate(
  userId: string,
  input: SaveDraftTemplateInput,
): Promise<DraftTemplateSaveResult> {
  const template = getTemplate(input.templateId);
  if (!areTemplateOptionsValid(template, input.templateOptions)) {
    return failure("VALIDATION", "Choose a valid option for this template.");
  }

  const { updatedAt, error } = await draftsRepository.saveDraftTemplate(
    userId,
    input.id,
    input.expectedUpdatedAt,
    template.id,
    input.templateOptions,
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
