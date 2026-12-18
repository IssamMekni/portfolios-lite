import type { ActionResult } from "@/lib/result";
import type { Draft } from "./drafts.schema";

export type DraftListResult = ActionResult<Draft[]>;
export type DraftResult = ActionResult<Draft>;
export type DeleteDraftResult = ActionResult<void>;
