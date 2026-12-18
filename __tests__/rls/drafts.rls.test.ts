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
    throw new Error(
      `Missing dedicated Supabase RLS test configuration: ${name}`,
    );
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

describe("drafts row-level security", () => {
  let userA: SupabaseClient | undefined;
  let userB: SupabaseClient | undefined;
  let userAId = "";
  let userBId = "";
  let projectAId: string | null = null;
  let projectBId: string | null = null;
  let draftAId: string | null = null;
  let draftBId: string | null = null;
  let duplicateDraftId: string | null = null;
  let foreignDraftId: string | null = null;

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
    if (userA && draftAId) {
      const { error } = await userA
        .from("drafts")
        .delete()
        .eq("id", draftAId)
        .eq("user_id", userAId);
      if (error) {
        throw error;
      }
    }
    if (userA && duplicateDraftId) {
      const { error } = await userA
        .from("drafts")
        .delete()
        .eq("id", duplicateDraftId)
        .eq("user_id", userAId);
      if (error) {
        throw error;
      }
    }
    if (userB && draftBId) {
      const { error } = await userB
        .from("drafts")
        .delete()
        .eq("id", draftBId)
        .eq("user_id", userBId);
      if (error) {
        throw error;
      }
    }
    if (userB && foreignDraftId) {
      const { error } = await userB
        .from("drafts")
        .delete()
        .eq("id", foreignDraftId)
        .eq("user_id", userBId);
      if (error) {
        throw error;
      }
    }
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

    await Promise.all([userA?.auth.signOut(), userB?.auth.signOut()]);
  });

  it("isolates drafts and only allows references to owned projects", async () => {
    if (!userA || !userB) {
      throw new Error("RLS test users were not initialized");
    }

    const suffix = crypto.randomUUID();
    const [projectA, projectB] = await Promise.all([
      userA
        .from("projects")
        .insert({ user_id: userAId, title: `Draft RLS project A ${suffix}` })
        .select("id")
        .single(),
      userB
        .from("projects")
        .insert({ user_id: userBId, title: `Draft RLS project B ${suffix}` })
        .select("id")
        .single(),
    ]);
    if (projectA.error || !projectA.data) {
      throw (
        projectA.error ?? new Error("User A project insert returned no row")
      );
    }
    if (projectB.error || !projectB.data) {
      throw (
        projectB.error ?? new Error("User B project insert returned no row")
      );
    }
    projectAId = projectA.data.id;
    projectBId = projectB.data.id;

    const [draftA, draftB] = await Promise.all([
      userA
        .from("drafts")
        .insert({
          user_id: userAId,
          name: `Draft A ${suffix}`,
          template_id: "paper",
          general: { name: "Ada", headline: "Engineer" },
        })
        .select("id, name, template_id, general")
        .single(),
      userB
        .from("drafts")
        .insert({
          user_id: userBId,
          name: `Draft B ${suffix}`,
          template_id: "console",
        })
        .select("id")
        .single(),
    ]);
    if (draftA.error || !draftA.data) {
      throw draftA.error ?? new Error("User A draft insert returned no row");
    }
    if (draftB.error || !draftB.data) {
      throw draftB.error ?? new Error("User B draft insert returned no row");
    }
    draftAId = draftA.data.id;
    draftBId = draftB.data.id;

    const foreignRead = await userA
      .from("drafts")
      .select("id")
      .eq("id", draftBId)
      .maybeSingle();
    expect(foreignRead.error).toBeNull();
    expect(foreignRead.data).toBeNull();

    const foreignUpdate = await userA
      .from("drafts")
      .update({ name: "Foreign update must not persist" })
      .eq("id", draftBId)
      .select("id")
      .maybeSingle();
    expect(foreignUpdate.error).toBeNull();
    expect(foreignUpdate.data).toBeNull();

    const foreignDelete = await userA
      .from("drafts")
      .delete()
      .eq("id", draftBId)
      .select("id")
      .maybeSingle();
    expect(foreignDelete.error).toBeNull();
    expect(foreignDelete.data).toBeNull();

    foreignDraftId = crypto.randomUUID();
    const foreignDraftInsert = await userA
      .from("drafts")
      .insert({
        id: foreignDraftId,
        user_id: userBId,
        name: `Foreign draft ${suffix}`,
        template_id: "paper",
      })
      .select("id")
      .maybeSingle();
    expect(foreignDraftInsert.error).not.toBeNull();

    const foreignDraftReference = await userA
      .from("draft_projects")
      .insert({ draft_id: draftBId, project_id: projectAId })
      .select("draft_id")
      .maybeSingle();
    expect(foreignDraftReference.error).not.toBeNull();

    const foreignProjectReference = await userA
      .from("draft_projects")
      .insert({ draft_id: draftAId, project_id: projectBId })
      .select("project_id")
      .maybeSingle();
    expect(foreignProjectReference.error).not.toBeNull();

    const ownReference = await userA
      .from("draft_projects")
      .insert({
        draft_id: draftAId,
        project_id: projectAId,
        position: 0,
      })
      .select("draft_id, project_id")
      .single();
    expect(ownReference.error).toBeNull();
    expect(ownReference.data?.project_id).toBe(projectAId);

    const duplicate = await userA.rpc("duplicate_draft", {
      p_new_name: `Duplicate ${suffix}`,
      p_source_draft_id: draftAId,
    });
    if (duplicate.error || !duplicate.data) {
      throw duplicate.error ?? new Error("Draft duplicate returned no ID");
    }
    duplicateDraftId = duplicate.data;

    const [duplicateRow, duplicateReference] = await Promise.all([
      userA
        .from("drafts")
        .select("template_id, general")
        .eq("id", duplicateDraftId)
        .single(),
      userA
        .from("draft_projects")
        .select("project_id, position")
        .eq("draft_id", duplicateDraftId)
        .single(),
    ]);
    expect(duplicateRow.error).toBeNull();
    expect(duplicateRow.data?.template_id).toBe(draftA.data.template_id);
    expect(duplicateRow.data?.general).toEqual(draftA.data.general);
    expect(duplicateReference.error).toBeNull();
    expect(duplicateReference.data?.project_id).toBe(projectAId);

    const stillOwned = await userB
      .from("drafts")
      .select("id")
      .eq("id", draftBId)
      .single();
    expect(stillOwned.error).toBeNull();
    expect(stillOwned.data?.id).toBe(draftBId);
  }, 30_000);
});
