import "server-only";

import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PROJECT_IMAGE_BUCKET } from "./projects.constants";
import type { ProjectInput, Project } from "./projects.schema";

type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];

function mapProject(
  row: ProjectRow,
  supabase: SupabaseClient<Database>,
  usageCount = 0,
): Project {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    liveUrl: row.live_url ?? "",
    repoUrl: row.repo_url ?? "",
    imagePath: row.image_path,
    imageUrl: row.image_path
      ? supabase.storage.from(PROJECT_IMAGE_BUCKET).getPublicUrl(row.image_path)
          .data.publicUrl
      : null,
    usageCount,
    tags: row.tags,
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function projectFields(input: ProjectInput) {
  return {
    title: input.title,
    description: input.description,
    live_url: input.liveUrl || null,
    repo_url: input.repoUrl || null,
    image_path: input.imagePath,
    tags: input.tags,
  };
}

export async function listProjects(userId: string): Promise<Project[]> {
  const supabase = await createSupabaseServerClient<Database>();
  const [projectsResult, referencesResult] = await Promise.all([
    supabase
      .from("projects")
      .select("*")
      .eq("user_id", userId)
      .order("position")
      .order("created_at")
      .order("id"),
    supabase.from("draft_projects").select("project_id"),
  ]);

  if (projectsResult.error) {
    throw projectsResult.error;
  }
  if (referencesResult.error) {
    throw referencesResult.error;
  }

  const usageCounts = new Map<string, number>();
  for (const reference of referencesResult.data) {
    usageCounts.set(
      reference.project_id,
      (usageCounts.get(reference.project_id) ?? 0) + 1,
    );
  }

  return projectsResult.data.map((row) =>
    mapProject(row, supabase, usageCounts.get(row.id) ?? 0),
  );
}

export async function getProjectUsageCount(projectId: string): Promise<number> {
  const supabase = await createSupabaseServerClient<Database>();
  const { count, error } = await supabase
    .from("draft_projects")
    .select("project_id", { count: "exact", head: true })
    .eq("project_id", projectId);

  if (error) {
    throw error;
  }
  if (count === null) {
    throw new Error("Supabase did not return the portfolio usage count");
  }

  return count;
}

export async function getProjectCount(userId: string): Promise<number> {
  const supabase = await createSupabaseServerClient<Database>();
  const { count, error } = await supabase
    .from("projects")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (error) {
    throw error;
  }
  if (count === null) {
    throw new Error("Supabase did not return the project count");
  }

  return count;
}

export async function getProjectById(
  userId: string,
  projectId: string,
): Promise<Project | null> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .eq("id", projectId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapProject(data, supabase) : null;
}

export async function createProject(
  userId: string,
  input: ProjectInput,
): Promise<{ project: Project | null; error: PostgrestError | null }> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data: lastProject, error: positionError } = await supabase
    .from("projects")
    .select("position")
    .eq("user_id", userId)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (positionError) {
    throw positionError;
  }

  const { data, error } = await supabase
    .from("projects")
    .insert({
      ...projectFields(input),
      user_id: userId,
      position: (lastProject?.position ?? -1) + 1,
    })
    .select("*")
    .maybeSingle();

  return {
    project: data ? mapProject(data, supabase) : null,
    error,
  };
}

export async function updateProject(
  userId: string,
  projectId: string,
  input: ProjectInput,
): Promise<{ project: Project | null; error: PostgrestError | null }> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("projects")
    .update(projectFields(input))
    .eq("user_id", userId)
    .eq("id", projectId)
    .select("*")
    .maybeSingle();

  return {
    project: data ? mapProject(data, supabase) : null,
    error,
  };
}

export async function deleteProject(
  userId: string,
  projectId: string,
): Promise<{ deleted: boolean; error: PostgrestError | null }> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("projects")
    .delete()
    .eq("user_id", userId)
    .eq("id", projectId)
    .select("id")
    .maybeSingle();

  return { deleted: data !== null, error };
}

export async function reorderProjects(
  projectIds: string[],
): Promise<{ error: PostgrestError | null }> {
  const supabase = await createSupabaseServerClient<Database>();
  const { error } = await supabase.rpc("reorder_projects", {
    project_ids: projectIds,
  });

  return { error };
}

export async function removeProjectImage(
  path: string,
): Promise<{ error: Error | null }> {
  const supabase = await createSupabaseServerClient<Database>();
  const { error } = await supabase.storage
    .from(PROJECT_IMAGE_BUCKET)
    .remove([path]);

  return { error };
}
