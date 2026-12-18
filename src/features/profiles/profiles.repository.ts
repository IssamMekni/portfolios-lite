import "server-only";

import type { Database } from "@/lib/supabase/database.types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  generalInfoDraftSchema,
  usernameSchema,
  type GeneralInfo,
  type MainProfile,
} from "./profiles.schema";

function mapProfile(row: {
  id: string;
  username: string | null;
  general: Database["public"]["Tables"]["profiles"]["Row"]["general"];
}): MainProfile {
  return {
    id: row.id,
    username: row.username ? usernameSchema.parse(row.username) : null,
    general: generalInfoDraftSchema.parse(row.general),
  };
}

export async function getProfileByUserId(
  userId: string,
): Promise<MainProfile | null> {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, username, general")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapProfile(data) : null;
}

export async function checkUsernameAvailability(username: string) {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase.rpc("is_username_available", {
    candidate: username,
  });

  if (error) {
    throw error;
  }
  if (typeof data !== "boolean") {
    throw new Error("Username availability check returned an invalid response");
  }

  return data;
}

export async function updateProfile(
  userId: string,
  update: { username?: string; general?: GeneralInfo },
) {
  const supabase = await createSupabaseServerClient<Database>();
  const { data, error } = await supabase
    .from("profiles")
    .update(update)
    .eq("id", userId)
    .select("id, username, general")
    .maybeSingle();

  return {
    profile: data ? mapProfile(data) : null,
    error,
  };
}
