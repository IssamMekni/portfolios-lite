import type { ActionResult } from "@/lib/result";
import type { GeneralInfo } from "@/features/profiles/profiles.schema";
import type { Draft } from "./drafts.schema";

export type DraftListResult = ActionResult<Draft[]>;
export type DraftResult = ActionResult<Draft>;
export type DraftEditorData = {
  draft: Draft;
  avatarUrl: string | null;
};
export type DraftEditorDataResult = ActionResult<DraftEditorData>;
export type DraftSaveResult = ActionResult<{ updatedAt: string }>;
export type DraftCopyResult = ActionResult<{
  updatedAt: string;
  general: GeneralInfo;
}>;
export type DeleteDraftResult = ActionResult<void>;
