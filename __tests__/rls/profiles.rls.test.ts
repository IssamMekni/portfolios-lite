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

function requiredValue(name: keyof typeof requiredEnvironment) {
  const value = requiredEnvironment[name];

  if (!value) {
    throw new Error(`Missing dedicated Supabase RLS test configuration: ${name}`);
  }

  return value;
}

const missingEnvironment = Object.entries(requiredEnvironment)
  .filter(([, value]) => !value)
  .map(([name]) => name);

if (missingEnvironment.length > 0) {
  throw new Error(
    `Missing dedicated Supabase RLS test configuration: ${missingEnvironment.join(", ")}`,
  );
}

const supabaseUrl = requiredValue("SUPABASE_TEST_URL");
const publishableKey = requiredValue("SUPABASE_TEST_PUBLISHABLE_KEY");
const userAEmail = requiredValue("SUPABASE_TEST_USER_A_EMAIL");
const userAPassword = requiredValue("SUPABASE_TEST_USER_A_PASSWORD");
const userBEmail = requiredValue("SUPABASE_TEST_USER_B_EMAIL");
const userBPassword = requiredValue("SUPABASE_TEST_USER_B_PASSWORD");

const authOptions = {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
};

describe("profiles row-level security", () => {
  let userA: SupabaseClient | undefined;
  let userB: SupabaseClient | undefined;
  let userAId: string;
  let userBId: string;

  beforeAll(async () => {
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
    await Promise.all([userA?.auth.signOut(), userB?.auth.signOut()]);
  });

  it("allows each user to read and update only their own profile", async () => {
    if (!userA || !userB) {
      throw new Error("RLS test users were not initialized");
    }

    const ownProfile = await userA
      .from("profiles")
      .select("id, general")
      .eq("id", userAId)
      .single();

    if (ownProfile.error || !ownProfile.data) {
      throw ownProfile.error ?? new Error("RLS test user A has no profile row");
    }

    expect(ownProfile.data.id).toBe(userAId);

    const ownUpdate = await userA
      .from("profiles")
      .update({ general: ownProfile.data.general })
      .eq("id", userAId)
      .select("id")
      .single();

    expect(ownUpdate.error).toBeNull();
    expect(ownUpdate.data?.id).toBe(userAId);

    const foreignRead = await userA
      .from("profiles")
      .select("id")
      .eq("id", userBId)
      .maybeSingle();

    expect(foreignRead.error).toBeNull();
    expect(foreignRead.data).toBeNull();

    const foreignUpdate = await userA
      .from("profiles")
      .update({ general: { name: "RLS test must not persist" } })
      .eq("id", userBId)
      .select("id")
      .maybeSingle();

    expect(foreignUpdate.error).toBeNull();
    expect(foreignUpdate.data).toBeNull();

    const userBProfile = await userB
      .from("profiles")
      .select("id")
      .eq("id", userBId)
      .single();

    expect(userBProfile.error).toBeNull();
    expect(userBProfile.data?.id).toBe(userBId);
  }, 30_000);
});
