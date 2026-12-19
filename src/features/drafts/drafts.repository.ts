import "server-only";

import type { PostgrestError } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { generalInfoDraftSchema } from "@/features/profiles/profiles.schema";
import { templateIdSchema, type Draft, type TemplateId } from "./drafts.schema";
import { z } from "zod";

type DraftRow = Database["public"]["Tables"]["drafts"]["Row"];

const templateOptionsSchema = z.record(z.string(), z.string());

function mapDraft(row: DraftRow): Draft {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    templateId: templateIdSchema.parse(row.template_id),
    templateOptions: templateOptionsSchema.parse(row.template_options),
    general: generalInfoDraftSchema.parse(row.general),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

type DraftFields = {
  name: string;
  templateId: TemplateId;
  templateOptions: Record<string, string>;
  general: Draft["general"];
};

function draftFields(input: DraftFields) {
  return {
    name: input.name,
    template_id: input.templateId,
    template_options: input.templateOptions,
    general: input.general,
  };
}

export async function listDrafts(userId: string): Promise<Draft[]> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("drafts")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id");

  if (error) {
    throw error;
  }

  return data.map(mapDraft);
}

export async function getDraftCount(userId: string): Promise<number> {
  const supabase = await createSupabaseServerClient<Database>();
  const { count, error } = await supabase
    .from("drafts")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (error) {
    throw error;
  }
  if (count === null) {
    throw new Error("Supabase did not return the portfolio count");
  }

  return count;
}

export async function getDraftById(
  userId: string,
  draftId: string,
): Promise<Draft | null> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("drafts")
    .select("*")
    .eq("user_id", userId)
    .eq("id", draftId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapDraft(data) : null;
}

export async function getAvatarPublicUrl(path: string): Promise<string> {
  const supabase = await createSupabaseServerClient<Database>();
  return supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
}

export async function createDraft(
  userId: string,
  input: DraftFields,
): Promise<{ draft: Draft | null; error: PostgrestError | null }> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("drafts")
    .insert({
      ...draftFields(input),
      user_id: userId,
    })
    .select("*")
    .maybeSingle();

  return {
    draft: data ? mapDraft(data) : null,
    error,
  };
}

export async function saveDraftGeneral(
  userId: string,
  draftId: string,
  expectedUpdatedAt: string,
  general: Draft["general"],
): Promise<{ updatedAt: string | null; error: PostgrestError | null }> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("drafts")
    .update({ general })
    .eq("user_id", userId)
    .eq("id", draftId)
    .eq("updated_at", expectedUpdatedAt)
    .select("updated_at")
    .maybeSingle();

  return {
    updatedAt: data?.updated_at ?? null,
    error,
  };
}

export async function renameDraft(
  userId: string,
  draftId: string,
  name: string,
): Promise<{ draft: Draft | null; error: PostgrestError | null }> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("drafts")
    .update({ name })
    .eq("user_id", userId)
    .eq("id", draftId)
    .select("*")
    .maybeSingle();

  return {
    draft: data ? mapDraft(data) : null,
    error,
  };
}

export async function duplicateDraft(
  draftId: string,
  name: string,
): Promise<{ draftId: string | null; error: PostgrestError | null }> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase.rpc("duplicate_draft", {
    p_new_name: name,
    p_source_draft_id: draftId,
  });

  return { draftId: data, error };
}

export async function deleteDraft(
  userId: string,
  draftId: string,
): Promise<{ deleted: boolean; error: PostgrestError | null }> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("drafts")
    .delete()
    .eq("user_id", userId)
    .eq("id", draftId)
    .select("id")
    .maybeSingle();

  return { deleted: data !== null, error };
}
