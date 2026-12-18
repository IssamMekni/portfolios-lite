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

describe("projects row-level security", () => {
  let userA: SupabaseClient | undefined;
  let userB: SupabaseClient | undefined;
  let userAId = "";
  let userBId = "";
  let projectAId: string | null = null;
  let projectBId: string | null = null;
  let foreignProjectId: string | null = null;
  let imageAPath: string | null = null;
  let imageBPath: string | null = null;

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
    if (userA && projectAId) {
      const { error } = await userA
        .from("projects")
        .delete()
        .eq("id", projectAId)
        .eq("user_id", userAId);
      if (error) {
        throw error;
      }
    }
    if (userB && projectBId) {
      const { error } = await userB
        .from("projects")
        .delete()
        .eq("id", projectBId)
        .eq("user_id", userBId);
      if (error) {
        throw error;
      }
    }
    if (userB && foreignProjectId) {
      const { error } = await userB
        .from("projects")
        .delete()
        .eq("id", foreignProjectId)
        .eq("user_id", userBId);
      if (error) {
        throw error;
      }
    }
    if (userA && imageAPath) {
      const { error } = await userA.storage
        .from("project-images")
        .remove([imageAPath]);
      if (error) {
        throw error;
      }
    }
    if (userB && imageBPath) {
      const { error } = await userB.storage
        .from("project-images")
        .remove([imageBPath]);
      if (error) {
        throw error;
      }
    }

    await Promise.all([userA?.auth.signOut(), userB?.auth.signOut()]);
  });

  it("isolates project reads and writes by owner", async () => {
    if (!userA || !userB) {
      throw new Error("RLS test users were not initialized");
    }

    const suffix = crypto.randomUUID();
    const [insertA, insertB] = await Promise.all([
      userA
        .from("projects")
        .insert({ user_id: userAId, title: `RLS project A ${suffix}` })
        .select("id, title")
        .single(),
      userB
        .from("projects")
        .insert({ user_id: userBId, title: `RLS project B ${suffix}` })
        .select("id, title")
        .single(),
    ]);

    if (insertA.error || !insertA.data) {
      throw insertA.error ?? new Error("User A project insert returned no row");
    }
    if (insertB.error || !insertB.data) {
      throw insertB.error ?? new Error("User B project insert returned no row");
    }
    projectAId = insertA.data.id;
    projectBId = insertB.data.id;

    const ownRead = await userA
      .from("projects")
      .select("id")
      .eq("id", projectAId)
      .single();
    expect(ownRead.error).toBeNull();
    expect(ownRead.data?.id).toBe(projectAId);

    const foreignRead = await userA
      .from("projects")
      .select("id")
      .eq("id", projectBId)
      .maybeSingle();
    expect(foreignRead.error).toBeNull();
    expect(foreignRead.data).toBeNull();

    const foreignUpdate = await userA
      .from("projects")
      .update({ title: "RLS foreign update must not persist" })
      .eq("id", projectBId)
      .select("id")
      .maybeSingle();
    expect(foreignUpdate.error).toBeNull();
    expect(foreignUpdate.data).toBeNull();

    const foreignDelete = await userA
      .from("projects")
      .delete()
      .eq("id", projectBId)
      .select("id")
      .maybeSingle();
    expect(foreignDelete.error).toBeNull();
    expect(foreignDelete.data).toBeNull();

    const foreignInsert = await userA
      .from("projects")
      .insert({ user_id: userBId, title: `RLS foreign insert ${suffix}` })
      .select("id")
      .maybeSingle();
    expect(foreignInsert.error).not.toBeNull();
    foreignProjectId = foreignInsert.data?.id ?? null;

    const ownUpdate = await userA
      .from("projects")
      .update({ description: "Owner update" })
      .eq("id", projectAId)
      .select("id, description")
      .single();
    expect(ownUpdate.error).toBeNull();
    expect(ownUpdate.data?.description).toBe("Owner update");

    const stillOwned = await userB
      .from("projects")
      .select("id")
      .eq("id", projectBId)
      .single();
    expect(stillOwned.error).toBeNull();
    expect(stillOwned.data?.id).toBe(projectBId);
  }, 30_000);

  it("restricts image uploads and deletion to the user's folder", async () => {
    if (!userA || !userB) {
      throw new Error("RLS test users were not initialized");
    }

    const image = new Blob([new Uint8Array([1, 2, 3])], {
      type: "image/png",
    });
    imageAPath = `${userAId}/${crypto.randomUUID()}.png`;
    imageBPath = `${userBId}/${crypto.randomUUID()}.png`;

    const [uploadA, uploadB] = await Promise.all([
      userA.storage.from("project-images").upload(imageAPath, image),
      userB.storage.from("project-images").upload(imageBPath, image),
    ]);
    if (uploadA.error) {
      throw uploadA.error;
    }
    if (uploadB.error) {
      throw uploadB.error;
    }

    const crossFolderUpload = await userA.storage
      .from("project-images")
      .upload(imageBPath, image, { upsert: true });
    expect(crossFolderUpload.error).not.toBeNull();

    const crossFolderDelete = await userA.storage
      .from("project-images")
      .remove([imageBPath]);
    expect(crossFolderDelete.error).toBeNull();
    expect(crossFolderDelete.data).toHaveLength(0);

    const ownerDelete = await userA.storage
      .from("project-images")
      .remove([imageAPath]);
    expect(ownerDelete.error).toBeNull();
    expect(ownerDelete.data).toHaveLength(1);
    imageAPath = null;
  }, 30_000);
});
