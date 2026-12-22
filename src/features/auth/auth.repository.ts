import "server-only";

import type { Provider, User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthUser } from "./auth.types";

function toAuthUser(user: User): AuthUser {
  return { id: user.id, email: user.email ?? null };
}

export async function signInWithPassword(email: string, password: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  return {
    user: data.user ? toAuthUser(data.user) : null,
    error,
  };
}

export async function getCurrentUser() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error?.name === "AuthSessionMissingError") {
    return { user: null, error: null };
  }

  return {
    user: data.user ? toAuthUser(data.user) : null,
    error,
  };
}

export async function signUpWithPassword(
  email: string,
  password: string,
  emailRedirectTo: string,
) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo },
  });

  return {
    hasSession: data.session !== null,
    emailAlreadyInUse: Boolean(data.user && data.user.identities?.length === 0),
    error,
  };
}

export async function startOAuthSignIn(provider: Provider, redirectTo: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo },
  });

  return { url: data.url, error };
}

export async function exchangeAuthCode(code: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return { error };
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  return { error };
}
