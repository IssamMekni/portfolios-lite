import { beforeEach, describe, expect, it, vi } from "vitest";
import { failure, success } from "@/lib/result";
import * as profilesService from "@/features/profiles/profiles.service";
import { generalInfoDraftSchema } from "@/features/profiles/profiles.schema";
import * as projectsService from "@/features/projects/projects.service";
import type { Project } from "@/features/projects/projects.schema";
import * as templateRegistry from "@/features/templates/registry";
import * as draftsRepository from "./drafts.repository";
import * as draftsService from "./drafts.service";
import {
  createDraftSchema,
  createAndAttachDraftProjectSchema,
  saveDraftGeneralSchema,
  type Draft,
} from "./drafts.schema";

vi.mock("./drafts.repository", () => ({
  createDraft: vi.fn(),
  deleteDraft: vi.fn(),
  duplicateDraft: vi.fn(),
  getAvatarPublicUrl: vi.fn(),
  getDraftById: vi.fn(),
  getDraftCount: vi.fn(),
  listDraftProjectIds: vi.fn(),
  attachDraftProject: vi.fn(),
  detachDraftProject: vi.fn(),
  reorderDraftProjects: vi.fn(),
  listDrafts: vi.fn(),
  renameDraft: vi.fn(),
  saveDraftGeneral: vi.fn(),
  saveDraftTemplate: vi.fn(),
}));

vi.mock("@/features/profiles/profiles.service", () => ({
  getProfile: vi.fn(),
}));

vi.mock("@/features/projects/projects.service", () => ({
  deleteProject: vi.fn(),
  listProjects: vi.fn(),
  saveProject: vi.fn(),
}));

vi.mock("@/features/templates/registry", () => ({
  areTemplateOptionsValid: vi.fn(() => true),
  getDefaultTemplateOptions: vi.fn(() => ({ accent: "terracotta" })),
  getTemplate: vi.fn((id: "paper" | "console") => ({ id })),
}));

const userId = "11111111-1111-4111-8111-111111111111";

function makeDraft(overrides: Partial<Draft> = {}): Draft {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    userId,
    name: "Work portfolio",
    templateId: "paper",
    templateOptions: { accent: "terracotta" },
    general: generalInfoDraftSchema.parse({}),
    createdAt: "2026-12-18T00:00:00.000Z",
    updatedAt: "2026-12-18T00:00:00.000Z",
    ...overrides,
  };
}

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: "44444444-4444-4444-8444-444444444444",
    userId,
    title: "Portfolio project",
    description: "",
    liveUrl: "",
    repoUrl: "",
    imagePath: null,
    imageUrl: null,
    usageCount: 0,
    tags: [],
    position: 0,
    createdAt: "2026-12-18T00:00:00.000Z",
    updatedAt: "2026-12-18T00:00:00.000Z",
    ...overrides,
  };
}

describe("drafts service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(templateRegistry.areTemplateOptionsValid).mockReturnValue(true);
  });

  it("loads an owned draft and its avatar URL for editing", async () => {
    const draft = makeDraft({
      general: generalInfoDraftSchema.parse({
        avatarPath: `${userId}/avatar.png`,
      }),
    });
    vi.mocked(draftsRepository.getDraftById).mockResolvedValue(draft);
    vi.mocked(draftsRepository.getAvatarPublicUrl).mockResolvedValue(
      "https://example.supabase.co/storage/v1/object/public/avatars/avatar.png",
    );
    vi.mocked(draftsRepository.listDraftProjectIds).mockResolvedValue([]);
    vi.mocked(projectsService.listProjects).mockResolvedValue(success([]));

    const result = await draftsService.getDraftForEditor(userId, draft.id);

    expect(result).toEqual({
      ok: true,
      data: {
        draft,
        avatarUrl:
          "https://example.supabase.co/storage/v1/object/public/avatars/avatar.png",
        projectLibrary: [],
        attachedProjects: [],
      },
    });
    expect(draftsRepository.getDraftById).toHaveBeenCalledWith(
      userId,
      draft.id,
    );
    expect(draftsRepository.getAvatarPublicUrl).toHaveBeenCalledWith(
      `${userId}/avatar.png`,
    );
  });

  it("reports missing drafts and does not resolve an avatar URL", async () => {
    vi.mocked(draftsRepository.getDraftById).mockResolvedValue(null);

    const result = await draftsService.getDraftForEditor(userId, "missing");

    expect(result).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(draftsRepository.getAvatarPublicUrl).not.toHaveBeenCalled();
  });

  it("attaches only a project from the user's library at the end of the list", async () => {
    const draft = makeDraft();
    const project = makeProject();
    vi.mocked(draftsRepository.getDraftById).mockResolvedValue(draft);
    vi.mocked(draftsRepository.listDraftProjectIds)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([project.id]);
    vi.mocked(projectsService.listProjects).mockResolvedValue(
      success([project]),
    );
    vi.mocked(draftsRepository.reorderDraftProjects).mockResolvedValue({
      error: null,
    });
    vi.mocked(draftsRepository.attachDraftProject).mockResolvedValue({
      error: null,
    });

    const result = await draftsService.attachProjectToDraft(userId, {
      draftId: draft.id,
      projectId: project.id,
    });

    expect(result).toEqual({
      ok: true,
      data: [{ ...project, usageCount: 1 }],
    });
    expect(draftsRepository.attachDraftProject).toHaveBeenCalledWith(
      draft.id,
      project.id,
      0,
    );
  });

  it("rejects attaching a project outside the user's library", async () => {
    const draft = makeDraft();
    vi.mocked(draftsRepository.getDraftById).mockResolvedValue(draft);
    vi.mocked(draftsRepository.listDraftProjectIds).mockResolvedValue([]);
    vi.mocked(projectsService.listProjects).mockResolvedValue(success([]));

    const result = await draftsService.attachProjectToDraft(userId, {
      draftId: draft.id,
      projectId: makeProject().id,
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(draftsRepository.attachDraftProject).not.toHaveBeenCalled();
  });

  it("rejects reordering when the attached project set has changed", async () => {
    const draft = makeDraft();
    const project = makeProject();
    vi.mocked(draftsRepository.getDraftById).mockResolvedValue(draft);
    vi.mocked(draftsRepository.listDraftProjectIds).mockResolvedValue([
      project.id,
    ]);
    vi.mocked(projectsService.listProjects).mockResolvedValue(
      success([project]),
    );

    const result = await draftsService.reorderDraftProjectList(userId, {
      draftId: draft.id,
      projectIds: [],
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });
    expect(draftsRepository.reorderDraftProjects).not.toHaveBeenCalled();
  });

  it("removes a newly created project if attaching it to a draft fails", async () => {
    const draft = makeDraft();
    const project = makeProject();
    const databaseError = {
      code: "XX000",
      details: "",
      hint: "",
      message: "reference insert failed",
      name: "PostgrestError",
      toJSON: () => ({
        code: "XX000",
        details: "",
        hint: "",
        message: "reference insert failed",
        name: "PostgrestError",
      }),
    };
    vi.mocked(draftsRepository.getDraftById).mockResolvedValue(draft);
    vi.mocked(draftsRepository.listDraftProjectIds).mockResolvedValue([]);
    vi.mocked(projectsService.listProjects).mockResolvedValue(success([]));
    vi.mocked(projectsService.saveProject).mockResolvedValue(
      success({ project, imageCleanupWarning: false }),
    );
    vi.mocked(draftsRepository.reorderDraftProjects).mockResolvedValue({
      error: null,
    });
    vi.mocked(draftsRepository.attachDraftProject).mockResolvedValue({
      error: databaseError,
    });
    vi.mocked(projectsService.deleteProject).mockResolvedValue(
      success({ imageCleanupWarning: false, portfolioUsageCount: 0 }),
    );

    await expect(
      draftsService.createAndAttachProject(
        userId,
        createAndAttachDraftProjectSchema.parse({
          draftId: draft.id,
          project: { title: project.title },
        }),
      ),
    ).rejects.toBe(databaseError);
    expect(projectsService.deleteProject).toHaveBeenCalledWith(
      userId,
      project.id,
    );
  });

  it("saves only when the expected version matches", async () => {
    const input = saveDraftGeneralSchema.parse({
      id: makeDraft().id,
      expectedUpdatedAt: "2026-12-18T00:00:00.000Z",
      general: { name: "Ada" },
    });
    vi.mocked(draftsRepository.saveDraftGeneral).mockResolvedValue({
      updatedAt: "2026-12-18T00:00:01.000Z",
      error: null,
    });

    const result = await draftsService.saveDraftGeneral(userId, input);

    expect(result).toEqual({
      ok: true,
      data: { updatedAt: "2026-12-18T00:00:01.000Z" },
    });
    expect(draftsRepository.saveDraftGeneral).toHaveBeenCalledWith(
      userId,
      input.id,
      input.expectedUpdatedAt,
      input.general,
    );
  });

  it("saves a registered template and its options with optimistic concurrency", async () => {
    const input = {
      id: makeDraft().id,
      expectedUpdatedAt: "2026-12-18T00:00:00.000Z",
      templateId: "console" as const,
      templateOptions: { accent: "sky" },
    };
    vi.mocked(draftsRepository.saveDraftTemplate).mockResolvedValue({
      updatedAt: "2026-12-18T00:00:01.000Z",
      error: null,
    });

    const result = await draftsService.saveDraftTemplate(userId, input);

    expect(result).toEqual({
      ok: true,
      data: { updatedAt: "2026-12-18T00:00:01.000Z" },
    });
    expect(draftsRepository.saveDraftTemplate).toHaveBeenCalledWith(
      userId,
      input.id,
      input.expectedUpdatedAt,
      input.templateId,
      input.templateOptions,
    );
    expect(templateRegistry.areTemplateOptionsValid).toHaveBeenCalledOnce();
  });

  it("rejects template options not registered for the selected template", async () => {
    vi.mocked(templateRegistry.areTemplateOptionsValid).mockReturnValue(false);

    const result = await draftsService.saveDraftTemplate(userId, {
      id: makeDraft().id,
      expectedUpdatedAt: "2026-12-18T00:00:00.000Z",
      templateId: "paper",
      templateOptions: { accent: "sky" },
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
    expect(draftsRepository.saveDraftTemplate).not.toHaveBeenCalled();
  });

  it("reports a conflict when the draft changed before a template save", async () => {
    const draft = makeDraft();
    vi.mocked(draftsRepository.saveDraftTemplate).mockResolvedValue({
      updatedAt: null,
      error: null,
    });
    vi.mocked(draftsRepository.getDraftById).mockResolvedValue(draft);

    const result = await draftsService.saveDraftTemplate(userId, {
      id: draft.id,
      expectedUpdatedAt: "2026-12-18T00:00:00.000Z",
      templateId: "paper",
      templateOptions: { accent: "vermilion" },
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });
  });

  it("distinguishes a stale draft from a draft the user does not own", async () => {
    const input = saveDraftGeneralSchema.parse({
      id: makeDraft().id,
      expectedUpdatedAt: "2026-12-18T00:00:00.000Z",
      general: {},
    });
    vi.mocked(draftsRepository.saveDraftGeneral).mockResolvedValue({
      updatedAt: null,
      error: null,
    });
    vi.mocked(draftsRepository.getDraftById).mockResolvedValue(makeDraft());

    const conflict = await draftsService.saveDraftGeneral(userId, input);
    expect(conflict).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });

    vi.mocked(draftsRepository.getDraftById).mockResolvedValue(null);
    const missing = await draftsService.saveDraftGeneral(userId, input);
    expect(missing).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  it("copies the latest main profile into an owned draft", async () => {
    const general = generalInfoDraftSchema.parse({
      name: "Ada Lovelace",
      headline: "Engineer",
    });
    vi.mocked(profilesService.getProfile).mockResolvedValue(
      success({ id: userId, username: null, general }),
    );
    vi.mocked(draftsRepository.saveDraftGeneral).mockResolvedValue({
      updatedAt: "2026-12-18T00:00:01.000Z",
      error: null,
    });

    const result = await draftsService.copyDraftGeneralFromProfile(userId, {
      id: makeDraft().id,
      expectedUpdatedAt: "2026-12-18T00:00:00.000Z",
    });

    expect(result).toEqual({
      ok: true,
      data: {
        updatedAt: "2026-12-18T00:00:01.000Z",
        general,
      },
    });
    expect(draftsRepository.saveDraftGeneral).toHaveBeenCalledWith(
      userId,
      makeDraft().id,
      "2026-12-18T00:00:00.000Z",
      general,
    );
  });

  it("copies the current main-profile general information on creation", async () => {
    const general = generalInfoDraftSchema.parse({
      name: "Ada Lovelace",
      headline: "Engineer",
      links: [{ kind: "github", url: "https://github.com/ada" }],
    });
    vi.mocked(profilesService.getProfile).mockResolvedValue(
      success({ id: userId, username: null, general }),
    );
    vi.mocked(draftsRepository.getDraftCount).mockResolvedValue(0);
    const draft = makeDraft({ general });
    vi.mocked(draftsRepository.createDraft).mockResolvedValue({
      draft,
      error: null,
    });

    const result = await draftsService.createDraft(
      userId,
      createDraftSchema.parse({ name: "Work portfolio", templateId: "paper" }),
    );

    expect(result).toEqual({ ok: true, data: draft });
    expect(draftsRepository.createDraft).toHaveBeenCalledWith(
      userId,
      expect.objectContaining({
        name: "Work portfolio",
        templateId: "paper",
        templateOptions: expect.any(Object),
        general,
      }),
    );
  });

  it("stops creation at the five-portfolio limit", async () => {
    vi.mocked(profilesService.getProfile).mockResolvedValue(
      success({
        id: userId,
        username: null,
        general: generalInfoDraftSchema.parse({}),
      }),
    );
    vi.mocked(draftsRepository.getDraftCount).mockResolvedValue(5);

    const result = await draftsService.createDraft(
      userId,
      createDraftSchema.parse({ name: "Sixth portfolio", templateId: "paper" }),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "LIMIT_REACHED" },
    });
    expect(draftsRepository.createDraft).not.toHaveBeenCalled();
  });

  it("does not create a draft when the main profile is missing", async () => {
    vi.mocked(profilesService.getProfile).mockResolvedValue(
      failure("NOT_FOUND", "Your profile could not be found."),
    );

    const result = await draftsService.createDraft(
      userId,
      createDraftSchema.parse({ name: "Work portfolio", templateId: "paper" }),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
    expect(draftsRepository.getDraftCount).not.toHaveBeenCalled();
  });

  it("maps a concurrent database limit failure to a friendly result", async () => {
    vi.mocked(profilesService.getProfile).mockResolvedValue(
      success({
        id: userId,
        username: null,
        general: generalInfoDraftSchema.parse({}),
      }),
    );
    vi.mocked(draftsRepository.getDraftCount).mockResolvedValue(4);
    vi.mocked(draftsRepository.createDraft).mockResolvedValue({
      draft: null,
      error: {
        code: "23514",
        details: "",
        hint: "",
        message: "Portfolio limit reached",
        name: "PostgrestError",
        toJSON: () => ({
          code: "23514",
          details: "",
          hint: "",
          message: "Portfolio limit reached",
          name: "PostgrestError",
        }),
      },
    });

    const result = await draftsService.createDraft(
      userId,
      createDraftSchema.parse({ name: "Fifth portfolio", templateId: "paper" }),
    );

    expect(result).toMatchObject({
      ok: false,
      error: { code: "LIMIT_REACHED" },
    });
  });

  it("returns an owned duplicate created with the transactional RPC", async () => {
    const draft = makeDraft({
      id: "33333333-3333-4333-8333-333333333333",
      name: "Copy",
    });
    vi.mocked(draftsRepository.duplicateDraft).mockResolvedValue({
      draftId: draft.id,
      error: null,
    });
    vi.mocked(draftsRepository.getDraftById).mockResolvedValue(draft);

    const result = await draftsService.duplicateDraft(
      userId,
      "source-id",
      "Copy",
    );

    expect(result).toEqual({ ok: true, data: draft });
    expect(draftsRepository.duplicateDraft).toHaveBeenCalledWith(
      "source-id",
      "Copy",
    );
    expect(draftsRepository.getDraftById).toHaveBeenCalledWith(
      userId,
      draft.id,
    );
  });

  it("maps duplicate RPC limit and missing-source errors", async () => {
    vi.mocked(draftsRepository.duplicateDraft).mockResolvedValue({
      draftId: null,
      error: {
        code: "23514",
        details: "",
        hint: "",
        message: "Portfolio limit reached",
        name: "PostgrestError",
        toJSON: () => ({
          code: "23514",
          details: "",
          hint: "",
          message: "Portfolio limit reached",
          name: "PostgrestError",
        }),
      },
    });

    const limit = await draftsService.duplicateDraft(
      userId,
      "source-id",
      "Copy",
    );
    expect(limit).toMatchObject({
      ok: false,
      error: { code: "LIMIT_REACHED" },
    });

    vi.mocked(draftsRepository.duplicateDraft).mockResolvedValue({
      draftId: null,
      error: {
        code: "P0002",
        details: "",
        hint: "",
        message: "Portfolio not found",
        name: "PostgrestError",
        toJSON: () => ({
          code: "P0002",
          details: "",
          hint: "",
          message: "Portfolio not found",
          name: "PostgrestError",
        }),
      },
    });

    const missing = await draftsService.duplicateDraft(
      userId,
      "source-id",
      "Copy",
    );
    expect(missing).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  it("returns not-found when renaming a portfolio the user does not own", async () => {
    vi.mocked(draftsRepository.renameDraft).mockResolvedValue({
      draft: null,
      error: null,
    });

    const result = await draftsService.renameDraft(userId, "missing-id", "New");

    expect(result).toMatchObject({
      ok: false,
      error: { code: "NOT_FOUND" },
    });
  });

  it("renames a draft owned by the user", async () => {
    const renamed = makeDraft({ name: "Updated" });
    vi.mocked(draftsRepository.renameDraft).mockResolvedValue({
      draft: renamed,
      error: null,
    });

    const result = await draftsService.renameDraft(
      userId,
      renamed.id,
      renamed.name,
    );

    expect(result).toEqual({ ok: true, data: renamed });
    expect(draftsRepository.renameDraft).toHaveBeenCalledWith(
      userId,
      renamed.id,
      renamed.name,
    );
  });

  it("deletes a draft and reports a missing draft", async () => {
    vi.mocked(draftsRepository.deleteDraft).mockResolvedValue({
      deleted: true,
      error: null,
    });
    expect(await draftsService.deleteDraft(userId, "draft-id")).toEqual({
      ok: true,
      data: undefined,
    });

    vi.mocked(draftsRepository.deleteDraft).mockResolvedValue({
      deleted: false,
      error: null,
    });
    expect(await draftsService.deleteDraft(userId, "missing-id")).toMatchObject(
      {
        ok: false,
        error: { code: "NOT_FOUND" },
      },
    );
  });
});
