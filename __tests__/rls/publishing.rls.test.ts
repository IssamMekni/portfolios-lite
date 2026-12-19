import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const requiredEnvironment = {
  SUPABASE_TEST_URL: process.env.SUPABASE_TEST_URL,
  SUPABASE_TEST_PUBLISHABLE_KEY: process.env.SUPABASE_TEST_PUBLISHABLE_KEY,
  SUPABASE_TEST_USER_A_EMAIL: process.env.SUPABASE_TEST_USER_A_EMAIL,
  SUPABASE_TEST_USER_A_PASSWORD: process.env.SUPABASE_TEST_USER_A_PASSWORD,
  SUPABASE_TEST_USER_B_EMAIL: process.env.SUPABASE_TEST_USER_B_EMAIL,
  SUPABASE_TEST_USER_B_PASSWORD: process.env.SUPABASE_TEST_USER_B_PASSWORD,
};

const missingEnvironment = Object.entries(requiredEnvironment)
  .filter(([, value]) => !value)
  .map(([name]) => name);

if (missingEnvironment.length > 0) {
  throw new Error(
    `Missing dedicated Supabase RLS test configuration: ${missingEnvironment.join(", ")}`,
  );
}

const supabaseUrl = requiredEnvironment.SUPABASE_TEST_URL!;
const publishableKey = requiredEnvironment.SUPABASE_TEST_PUBLISHABLE_KEY!;
const userAEmail = requiredEnvironment.SUPABASE_TEST_USER_A_EMAIL!;
const userAPassword = requiredEnvironment.SUPABASE_TEST_USER_A_PASSWORD!;
const userBEmail = requiredEnvironment.SUPABASE_TEST_USER_B_EMAIL!;
const userBPassword = requiredEnvironment.SUPABASE_TEST_USER_B_PASSWORD!;
const authOptions = {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
};

describe("published portfolios row-level security", () => {
  let anonymous: SupabaseClient | undefined;
  let userA: SupabaseClient | undefined;
  let userB: SupabaseClient | undefined;
  let userAId = "";
  let userBId = "";
  let usernameA: string | null = null;
  let usernameB: string | null = null;
  let originalUsernameA: string | null | undefined;
  let originalUsernameB: string | null | undefined;

  beforeAll(async () => {
    anonymous = createClient(supabaseUrl, publishableKey, authOptions);
    userA = createClient(supabaseUrl, publishableKey, authOptions);
    userB = createClient(supabaseUrl, publishableKey, authOptions);

    const [signInA, signInB] = await Promise.all([
      userA.auth.signInWithPassword({
        email: userAEmail,
        password: userAPassword,
      }),
      userB.auth.signInWithPassword({
        email: userBEmail,
        password: userBPassword,
      }),
    ]);

    if (signInA.error) {
      throw signInA.error;
    }
    if (signInB.error) {
      throw signInB.error;
    }

    userAId = signInA.data.user.id;
    userBId = signInB.data.user.id;
    if (userAId === userBId) {
      throw new Error("RLS test users must be different Supabase users");
    }
  }, 30_000);

  afterAll(async () => {
    if (userA && usernameA) {
      const { error } = await userA
        .from("published_portfolios")
        .delete()
        .eq("user_id", userAId)
        .eq("username", usernameA);
      if (error) {
        throw error;
      }
    }
    if (userB && usernameB) {
      const { error } = await userB
        .from("published_portfolios")
        .delete()
        .eq("user_id", userBId)
        .eq("username", usernameB);
      if (error) {
        throw error;
      }
    }
    if (userA && originalUsernameA !== undefined) {
      const { error } = await userA
        .from("profiles")
        .update({ username: originalUsernameA })
        .eq("id", userAId);
      if (error) {
        throw error;
      }
    }
    if (userB && originalUsernameB !== undefined) {
      const { error } = await userB
        .from("profiles")
        .update({ username: originalUsernameB })
        .eq("id", userBId);
      if (error) {
        throw error;
      }
    }

    await Promise.all([
      anonymous?.auth.signOut(),
      userA?.auth.signOut(),
      userB?.auth.signOut(),
    ]);
  });

  it("allows anonymous reads but restricts writes and owner updates", async () => {
    if (!anonymous || !userA || !userB) {
      throw new Error("RLS test clients were not initialized");
    }

    const suffix = crypto.randomUUID().replaceAll("-", "").slice(0, 10);
    const [profileA, profileB, liveA, liveB] = await Promise.all([
      userA.from("profiles").select("username").eq("id", userAId).single(),
      userB.from("profiles").select("username").eq("id", userBId).single(),
      userA
        .from("published_portfolios")
        .select("user_id")
        .eq("user_id", userAId)
        .maybeSingle(),
      userB
        .from("published_portfolios")
        .select("user_id")
        .eq("user_id", userBId)
        .maybeSingle(),
    ]);
    if (profileA.error || !profileA.data) {
      throw profileA.error ?? new Error("User A has no profile row");
    }
    if (profileB.error || !profileB.data) {
      throw profileB.error ?? new Error("User B has no profile row");
    }
    if (liveA.error) {
      throw liveA.error;
    }
    if (liveB.error) {
      throw liveB.error;
    }
    if (liveA.data || liveB.data) {
      throw new Error("RLS test users must not have a live portfolio");
    }

    originalUsernameA = profileA.data.username;
    originalUsernameB = profileB.data.username;
    usernameA = `rlsa-${suffix}`;
    usernameB = `rlsb-${suffix}`;
    const [updateProfileA, updateProfileB] = await Promise.all([
      userA.from("profiles").update({ username: usernameA }).eq("id", userAId),
      userB.from("profiles").update({ username: usernameB }).eq("id", userBId),
    ]);
    if (updateProfileA.error) {
      throw updateProfileA.error;
    }
    if (updateProfileB.error) {
      throw updateProfileB.error;
    }

    const [insertA, insertB] = await Promise.all([
      userA
        .from("published_portfolios")
        .insert({
          user_id: userAId,
          username: usernameA,
          template_id: "paper",
          payload: {},
          content_hash: "a".repeat(64),
        })
        .select("user_id, username")
        .single(),
      userB
        .from("published_portfolios")
        .insert({
          user_id: userBId,
          username: usernameB,
          template_id: "console",
          payload: {},
          content_hash: "b".repeat(64),
        })
        .select("user_id, username")
        .single(),
    ]);

    if (insertA.error || !insertA.data) {
      throw insertA.error ?? new Error("User A publish insert returned no row");
    }
    if (insertB.error || !insertB.data) {
      throw insertB.error ?? new Error("User B publish insert returned no row");
    }

    const [anonymousRead, anonymousWrite, anonymousUpdate, anonymousDelete] =
      await Promise.all([
        anonymous
          .from("published_portfolios")
          .select("username")
          .eq("username", usernameA)
          .single(),
        anonymous
          .from("published_portfolios")
          .insert({
            user_id: userAId,
            username: `rls-anon-${suffix}`,
            template_id: "paper",
            payload: {},
            content_hash: "c".repeat(64),
          }),
        anonymous
          .from("published_portfolios")
          .update({ payload: { changed: true } })
          .eq("username", usernameA)
          .select("username")
          .maybeSingle(),
        anonymous
          .from("published_portfolios")
          .delete()
          .eq("username", usernameA)
          .select("username")
          .maybeSingle(),
      ]);

    expect(anonymousRead.error).toBeNull();
    expect(anonymousRead.data?.username).toBe(usernameA);
    expect(anonymousWrite.error).not.toBeNull();
    expect(anonymousUpdate.error).not.toBeNull();
    expect(anonymousDelete.error).not.toBeNull();

    const foreignUpdate = await userA
      .from("published_portfolios")
      .update({ payload: { changed: true } })
      .eq("user_id", userBId)
      .select("username")
      .maybeSingle();
    expect(foreignUpdate.error).toBeNull();
    expect(foreignUpdate.data).toBeNull();

    const foreignInsert = await userA
      .from("published_portfolios")
      .insert({
        user_id: userBId,
        username: `rls-foreign-${suffix}`,
        template_id: "paper",
        payload: {},
        content_hash: "d".repeat(64),
      })
      .select("username")
      .maybeSingle();
    expect(foreignInsert.error).not.toBeNull();
  }, 30_000);
});
