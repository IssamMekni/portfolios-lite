import "server-only";

import type { PostgrestError } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  publishedPortfolioRowSchema,
  type PublishedPortfolio,
} from "./publishing.schema";

function mapPublishedPortfolio(row: unknown): PublishedPortfolio {
  const parsed = publishedPortfolioRowSchema.parse(row);

  return {
    userId: parsed.user_id,
    username: parsed.username,
    draftId: parsed.draft_id,
    templateId: parsed.template_id,
    payload: parsed.payload,
    contentHash: parsed.content_hash,
    publishedAt: parsed.published_at,
  };
}

export async function getProfileUsername(
  userId: string,
): Promise<string | null> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data?.username ?? null;
}

export async function getPublishedPortfolioByUserId(
  userId: string,
): Promise<PublishedPortfolio | null> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("published_portfolios")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapPublishedPortfolio(data) : null;
}

export async function getPublishedPortfolioByUsername(
  username: string,
): Promise<PublishedPortfolio | null> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("published_portfolios")
    .select("*")
    .eq("username", username)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapPublishedPortfolio(data) : null;
}

export async function upsertPublishedPortfolio(
  input: PublishedPortfolio,
): Promise<PublishedPortfolio> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("published_portfolios")
    .upsert(
      {
        user_id: input.userId,
        username: input.username,
        draft_id: input.draftId,
        template_id: input.templateId,
        payload: input.payload,
        content_hash: input.contentHash,
        published_at: input.publishedAt,
      },
      { onConflict: "user_id" },
    )
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapPublishedPortfolio(data);
}

export async function deletePublishedPortfolio(
  userId: string,
): Promise<{ username: string | null; error: PostgrestError | null }> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("published_portfolios")
    .delete()
    .eq("user_id", userId)
    .select("username")
    .maybeSingle();

  return { username: data?.username ?? null, error };
}

export async function syncPublishedUsername(
  userId: string,
  username: string,
): Promise<{ oldUsername: string | null; error: PostgrestError | null }> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data: current, error: readError } = await supabase
    .from("published_portfolios")
    .select("username")
    .eq("user_id", userId)
    .maybeSingle();

  if (readError) {
    return { oldUsername: null, error: readError };
  }
  if (!current) {
    return { oldUsername: null, error: null };
  }

  const { error } = await supabase
    .from("published_portfolios")
    .update({ username })
    .eq("user_id", userId);

  return { oldUsername: current.username, error };
}
