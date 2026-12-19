import type { ActionResult } from "@/lib/result";
import type { GeneralInfo } from "@/features/profiles/profiles.schema";
import type { Project } from "@/features/projects/projects.schema";
import type { Draft } from "./drafts.schema";

export type DraftListResult = ActionResult<Draft[]>;
export type DraftResult = ActionResult<Draft>;
export type DraftEditorData = {
  draft: Draft;
  avatarUrl: string | null;
  projectLibrary: Project[];
  attachedProjects: Project[];
};
export type DraftEditorDataResult = ActionResult<DraftEditorData>;
export type DraftProjectListResult = ActionResult<Project[]>;
export type DraftSaveResult = ActionResult<{ updatedAt: string }>;
export type DraftTemplateSaveResult = ActionResult<{ updatedAt: string }>;
export type DraftCopyResult = ActionResult<{
  updatedAt: string;
  general: GeneralInfo;
}>;
export type DeleteDraftResult = ActionResult<void>;
