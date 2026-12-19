import { failure, success } from "@/lib/result";
import * as projectsRepository from "./projects.repository";
import { MAX_PROJECTS_PER_USER } from "./projects.constants";
import type { Project, ProjectInput } from "./projects.schema";
import type {
  DeleteProjectResult,
  ProjectListResult,
  SaveProjectResult,
} from "./projects.types";

const projectImageNamePattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

function isOwnedProjectImage(userId: string, imagePath: string | null) {
  if (!imagePath) {
    return true;
  }

  const [ownerId, filename, ...extraSegments] = imagePath.split("/");

  return (
    ownerId === userId &&
    filename !== undefined &&
    projectImageNamePattern.test(filename) &&
    extraSegments.length === 0
  );
}

function isProjectLimitError(error: { code: string; message: string }) {
  return error.code === "23514" && error.message === "Project limit reached";
}

async function removeOldImage(
  userId: string,
  oldPath: string | null,
  newPath: string | null,
) {
  if (!oldPath || oldPath === newPath) {
    return false;
  }
  if (!isOwnedProjectImage(userId, oldPath)) {
    return true;
  }

  const { error } = await projectsRepository.removeProjectImage(oldPath);
  return Boolean(error);
}

export async function listProjects(userId: string): Promise<ProjectListResult> {
  return success(await projectsRepository.listProjects(userId));
}

export async function saveProject(
  userId: string,
  input: ProjectInput & { id: string | null },
): Promise<SaveProjectResult> {
  if (!isOwnedProjectImage(userId, input.imagePath)) {
    return failure(
      "VALIDATION",
      "Choose a project image from your own library.",
      { imagePath: "Choose an image from your own library." },
    );
  }

  if (!input.id) {
    if (
      (await projectsRepository.getProjectCount(userId)) >=
      MAX_PROJECTS_PER_USER
    ) {
      return failure("LIMIT_REACHED", "You can add up to 30 projects.");
    }

    const { project, error } = await projectsRepository.createProject(
      userId,
      input,
    );
    if (error && isProjectLimitError(error)) {
      return failure("LIMIT_REACHED", "You can add up to 30 projects.");
    }
    if (error) {
      throw error;
    }
    if (!project) {
      throw new Error("Project creation completed without returning a project");
    }

    return success({ project, imageCleanupWarning: false });
  }

  const existingProject = await projectsRepository.getProjectById(
    userId,
    input.id,
  );
  if (!existingProject) {
    return failure("NOT_FOUND", "This project could not be found.");
  }

  const { project, error } = await projectsRepository.updateProject(
    userId,
    input.id,
    input,
  );
  if (error) {
    throw error;
  }
  if (!project) {
    return failure("NOT_FOUND", "This project could not be found.");
  }
  project.usageCount = await projectsRepository.getProjectUsageCount(input.id);

  const imageCleanupWarning = await removeOldImage(
    userId,
    existingProject.imagePath,
    project.imagePath,
  );

  return success({ project, imageCleanupWarning });
}

export async function deleteProject(
  userId: string,
  projectId: string,
): Promise<DeleteProjectResult> {
  const project = await projectsRepository.getProjectById(userId, projectId);
  if (!project) {
    return failure("NOT_FOUND", "This project could not be found.");
  }

  const portfolioUsageCount =
    await projectsRepository.getProjectUsageCount(projectId);
  const { deleted, error } = await projectsRepository.deleteProject(
    userId,
    projectId,
  );
  if (error) {
    throw error;
  }
  if (!deleted) {
    return failure("NOT_FOUND", "This project could not be found.");
  }

  return success({
    imageCleanupWarning: await removeOldImage(userId, project.imagePath, null),
    portfolioUsageCount,
  });
}

export async function reorderProjects(userId: string, projectIds: string[]) {
  const projects = await projectsRepository.listProjects(userId);
  const currentIds = new Set(projects.map((project) => project.id));
  const requestedIds = new Set(projectIds);

  if (
    requestedIds.size !== projectIds.length ||
    requestedIds.size !== currentIds.size ||
    [...requestedIds].some((id) => !currentIds.has(id))
  ) {
    return failure(
      "VALIDATION",
      "The project list changed. Refresh the page and try again.",
    );
  }

  const { error } = await projectsRepository.reorderProjects(projectIds);
  if (error?.code === "22023") {
    return failure(
      "CONFLICT",
      "The project list changed. Refresh the page and try again.",
    );
  }
  if (error) {
    throw error;
  }

  return success(undefined);
}

export type { Project };
