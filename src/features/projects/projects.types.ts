import type { ActionResult } from "@/lib/result";
import type { Project } from "./projects.schema";

export type ProjectListResult = ActionResult<Project[]>;

export type SaveProjectResult = ActionResult<{
  project: Project;
  imageCleanupWarning: boolean;
}>;

export type DeleteProjectResult = ActionResult<{
  imageCleanupWarning: boolean;
  portfolioUsageCount: number;
}>;
