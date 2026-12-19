import { describe, expect, it } from "vitest";
import {
  parseDraftPreviewUpdate,
  toDraftPreviewData,
} from "./preview-message.schema";
import { generalInfoDraftSchema } from "@/features/profiles/profiles.schema";

describe("draft preview messages", () => {
  it("accepts a complete update and rejects unknown message shapes", () => {
    const parsed = parseDraftPreviewUpdate({
      type: "draft-preview-update",
      data: {
        general: { name: "Ada", headline: "Engineer" },
        projects: [],
      },
      templateId: "paper",
      options: { accent: "vermilion" },
    });
    expect(parsed.success).toBe(true);
    expect(
      parseDraftPreviewUpdate({
        type: "draft-preview-update",
        data: { general: { name: 7 }, projects: [] },
        templateId: "paper",
        options: {},
      }).success,
    ).toBe(false);
    expect(
      parseDraftPreviewUpdate({
        type: "draft-preview-update",
        data: {
          general: { name: "Ada", headline: "Engineer" },
          projects: [],
        },
        templateId: "unknown",
        options: {},
      }).success,
    ).toBe(false);
  });

  it("maps stored general info to template data without exposing storage paths", () => {
    const data = toDraftPreviewData(
      generalInfoDraftSchema.parse({
        name: "Ada",
        avatarPath: "user-id/avatar.webp",
      }),
      "https://example.supabase.co/avatar.webp",
    );

    expect(data.general).toMatchObject({
      name: "Ada",
      avatarUrl: "https://example.supabase.co/avatar.webp",
    });
    expect(data.general).not.toHaveProperty("avatarPath");
    expect(data.projects).toEqual([]);
  });
});
