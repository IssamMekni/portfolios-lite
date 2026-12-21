import { beforeEach, describe, expect, it, vi } from "vitest";
import { success } from "@/lib/result";
import * as draftsService from "@/features/drafts/drafts.service";
import { generalInfoDraftSchema } from "@/features/profiles/profiles.schema";
import type { DraftEditorData } from "@/features/drafts/drafts.types";
import * as publishingRepository from "./publishing.repository";
import * as publishingService from "./publishing.service";
import { hashPublishedPayload } from "./hash";
import { buildPublishedPayload } from "./snapshot";

vi.mock("@/features/drafts/drafts.service", () => ({
  deleteDraft: vi.fn(),
  getDraftForEditor: vi.fn(),
}));

vi.mock("./publishing.repository", () => ({
  deletePublishedPortfolio: vi.fn(),
  getProfileUsername: vi.fn(),
  getPublishedPortfolioByUserId: vi.fn(),
  syncPublishedUsername: vi.fn(),
  upsertPublishedPortfolio: vi.fn(),
}));

vi.mock("./username-sync.service", () => ({
  syncUsername: vi.fn(),
}));

const userId = "11111111-1111-4111-8111-111111111111";
const draftId = "22222222-2222-4222-8222-222222222222";

function makeEditor(overrides: Partial<DraftEditorData> = {}): DraftEditorData {
  return {
    draft: {
      id: draftId,
      userId,
      name: "Work portfolio",
      templateId: "paper",
      templateOptions: { accent: "terracotta" },
      general: generalInfoDraftSchema.parse({
        name: "Ada Lovelace",
        headline: "Engineer",
      }),
      createdAt: "2026-12-18T00:00:00.000Z",
      updatedAt: "2026-12-18T00:00:00.000Z",
    },
    avatarUrl: null,
    projectLibrary: [],
    attachedProjects: [],
    ...overrides,
  };
}

describe("publishing service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(publishingRepository.getProfileUsername).mockResolvedValue(
      "ada-lovelace",
    );
    vi.mocked(publishingRepository.upsertPublishedPortfolio).mockImplementation(
      async (portfolio) => portfolio,
    );
  });

  it("replaces the live snapshot when another draft is published", async () => {
    const editorA = makeEditor();
    const editorB = makeEditor({
      draft: { ...makeEditor().draft, id: "33333333-3333-4333-8333-333333333333" },
    });
    vi.mocked(draftsService.getDraftForEditor)
      .mockResolvedValueOnce(success(editorA))
      .mockResolvedValueOnce(success(editorB));

    const first = await publishingService.publishDraft(userId, draftId);
    const second = await publishingService.publishDraft(userId, editorB.draft.id);

    expect(first.ok).toBe(true);
    expect(second).toMatchObject({
      ok: true,
      data: { userId, draftId: editorB.draft.id },
    });
    expect(publishingRepository.upsertPublishedPortfolio).toHaveBeenLastCalledWith(
      expect.objectContaining({ userId, draftId: editorB.draft.id }),
    );
  });

  it("blocks publishing without a username or required profile fields", async () => {
    vi.mocked(publishingRepository.getProfileUsername).mockResolvedValue(null);
    vi.mocked(draftsService.getDraftForEditor).mockResolvedValue(
      success(
        makeEditor({
          draft: {
            ...makeEditor().draft,
            general: generalInfoDraftSchema.parse({}),
          },
        }),
      ),
    );

    const readiness = await publishingService.getPublishReadiness(userId, draftId);
    const published = await publishingService.publishDraft(userId, draftId);

    expect(readiness).toMatchObject({
      ok: true,
      data: {
        canPublish: false,
        blockers: expect.arrayContaining([
          expect.objectContaining({ field: "username" }),
          expect.objectContaining({ field: "general.name" }),
          expect.objectContaining({ field: "general.headline" }),
        ]),
      },
    });
    expect(published).toMatchObject({
      ok: false,
      error: { code: "PUBLISH_BLOCKED" },
    });
    expect(publishingRepository.upsertPublishedPortfolio).not.toHaveBeenCalled();
  });

  it("detects edits by comparing the live content hash with a fresh snapshot", async () => {
    const currentEditor = makeEditor({
      draft: {
        ...makeEditor().draft,
        general: generalInfoDraftSchema.parse({
          name: "Ada Lovelace",
          headline: "Engineer",
          about: "Updated biography",
        }),
      },
    });
    const oldPayload = buildPublishedPayload(makeEditor());
    if (!oldPayload.success) {
      throw new Error("Test fixture is not publishable");
    }
    vi.mocked(draftsService.getDraftForEditor).mockResolvedValue(
      success(currentEditor),
    );
    vi.mocked(publishingRepository.getPublishedPortfolioByUserId).mockResolvedValue({
      userId,
      username: "ada-lovelace",
      draftId,
      templateId: "paper",
      payload: oldPayload.data,
      contentHash: hashPublishedPayload(oldPayload.data),
      publishedAt: "2026-12-18T00:00:00.000Z",
    });

    const status = await publishingService.getPublishingStatus(userId, draftId);

    expect(status).toMatchObject({
      ok: true,
      data: { status: "live-with-changes" },
    });
  });

  it("unpublishes a live draft before deleting it", async () => {
    const publishable = buildPublishedPayload(makeEditor());
    if (!publishable.success) throw new Error("Test fixture is not publishable");
    vi.mocked(draftsService.getDraftForEditor).mockResolvedValue(success(makeEditor()));
    vi.mocked(publishingRepository.getPublishedPortfolioByUserId).mockResolvedValue({
      userId,
      username: "ada-lovelace",
      draftId,
      templateId: "paper",
      payload: publishable.data,
      contentHash: "a".repeat(64),
      publishedAt: "2026-12-18T00:00:00.000Z",
    });
    vi.mocked(publishingRepository.deletePublishedPortfolio).mockResolvedValue({
      username: "ada-lovelace",
      error: null,
    });
    vi.mocked(draftsService.deleteDraft).mockResolvedValue(success(undefined));

    const result = await publishingService.deleteDraft(userId, draftId);

    expect(result).toEqual(success(undefined));
    expect(publishingRepository.deletePublishedPortfolio).toHaveBeenCalledWith(userId);
    expect(draftsService.deleteDraft).toHaveBeenCalledWith(userId, draftId);
  });
});
