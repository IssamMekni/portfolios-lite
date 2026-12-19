import { describe, expect, it } from "vitest";
import { generalInfoDraftSchema } from "@/features/profiles/profiles.schema";
import type { DraftEditorData } from "@/features/drafts/drafts.types";
import type { Project } from "@/features/projects/projects.schema";
import { buildPublishedPayload, getPublishWarnings } from "./snapshot";

const userId = "11111111-1111-4111-8111-111111111111";

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: "44444444-4444-4444-8444-444444444444",
    userId,
    title: "Portfolio project",
    description: "A useful project",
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

function makeEditor(overrides: Partial<DraftEditorData> = {}): DraftEditorData {
  return {
    draft: {
      id: "22222222-2222-4222-8222-222222222222",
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

describe("published portfolio snapshot", () => {
  it("uses the current profile, image URLs, and per-portfolio project order", () => {
    const first = makeProject({
      id: "44444444-4444-4444-8444-444444444444",
      title: "First",
      imageUrl: "https://example.com/first.png",
    });
    const second = makeProject({
      id: "55555555-5555-4555-8555-555555555555",
      title: "Second",
    });

    const result = buildPublishedPayload(
      makeEditor({
        avatarUrl: "https://example.com/avatar.png",
        attachedProjects: [second, first],
      }),
    );

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.data.general.avatarUrl).toBe("https://example.com/avatar.png");
    expect(result.data.projects.map(({ title }) => title)).toEqual([
      "Second",
      "First",
    ]);
    expect(result.data.projects[1]?.imageUrl).toBe("https://example.com/first.png");
    expect(result.data.projects[0]?.liveUrl).toBeNull();
  });

  it("blocks missing required profile fields and non-HTTP links", () => {
    const result = buildPublishedPayload(
      makeEditor({
        draft: {
          ...makeEditor().draft,
          general: {
            ...generalInfoDraftSchema.parse({}),
            links: [{ kind: "website", url: "javascript:alert(1)" }],
          },
        },
      }),
    );

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    expect(result.error.issues.map((issue) => issue.path.join("."))).toEqual(
      expect.arrayContaining(["general.name", "general.headline", "general.links.0.url"]),
    );
  });

  it("reports publish warnings without blocking an otherwise valid snapshot", () => {
    const result = buildPublishedPayload(makeEditor());
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(getPublishWarnings(result.data)).toEqual([
      "Add at least one project to strengthen your portfolio.",
      "Add a contact email or at least one profile link.",
      "Add an about section to help visitors learn about you.",
    ]);
  });
});
