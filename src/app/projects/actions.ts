"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { failure } from "@/lib/result";
import * as authService from "@/features/auth/auth.service";
import * as projectsService from "@/features/projects/projects.service";
import {
  projectIdSchema,
  reorderProjectIdsSchema,
  saveProjectSchema,
} from "@/features/projects/projects.schema";
import type {
  DeleteProjectResult,
  SaveProjectResult,
} from "@/features/projects/projects.types";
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

export async function saveProjectAction(
  value: unknown,
): Promise<SaveProjectResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = saveProjectSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await projectsService.saveProject(
    currentUser.data.user.id,
    parsed.data,
  );
  if (result.ok) {
    revalidatePath("/dashboard/projects");
  }
  return result;
}

export async function deleteProjectAction(
  value: unknown,
): Promise<DeleteProjectResult> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = z.object({ id: projectIdSchema }).safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await projectsService.deleteProject(
    currentUser.data.user.id,
    parsed.data.id,
  );
  if (result.ok) {
    revalidatePath("/dashboard/projects");
  }
  return result;
}

export async function reorderProjectsAction(
  value: unknown,
): Promise<ActionResult<void>> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = z
    .object({ projectIds: reorderProjectIdsSchema })
    .safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const result = await projectsService.reorderProjects(
    currentUser.data.user.id,
    parsed.data.projectIds,
  );
  if (result.ok) {
    revalidatePath("/dashboard/projects");
  }
  return result;
}
