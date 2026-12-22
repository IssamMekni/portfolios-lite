import { describe, expect, it } from "vitest";
import {
  createDraftSchema,
  draftNameSchema,
  saveDraftGeneralSchema,
  saveDraftTemplateSchema,
  templateIdSchema,
} from "./drafts.schema";

describe("draft schemas", () => {
  it("trims valid portfolio names and accepts registered templates", () => {
    expect(
      createDraftSchema.parse({
        name: "  Work portfolio  ",
        templateId: "paper",
      }),
    ).toEqual({ name: "Work portfolio", templateId: "paper" });
    expect(templateIdSchema.safeParse("console").success).toBe(true);
  });

  it("rejects blank, overlong, and unknown template input", () => {
    expect(draftNameSchema.safeParse(" ").success).toBe(false);
    expect(draftNameSchema.safeParse("x".repeat(41)).success).toBe(false);
    expect(
      createDraftSchema.safeParse({
        name: "Portfolio",
        templateId: "unknown",
      }).success,
    ).toBe(false);
  });

  it("requires a draft id, version timestamp, and valid general info to save", () => {
    const valid = saveDraftGeneralSchema.safeParse({
      id: "22222222-2222-4222-8222-222222222222",
      expectedUpdatedAt: "2026-12-18T00:00:00.000Z",
      general: { name: "Ada", headline: "Engineer" },
    });
    expect(valid.success).toBe(true);

    const offsetTimestamp = saveDraftGeneralSchema.safeParse({
      id: "22222222-2222-4222-8222-222222222222",
      expectedUpdatedAt: "2026-12-18T00:00:00.000+00:00",
      general: { name: "Ada", headline: "Engineer" },
    });
    expect(offsetTimestamp.success).toBe(true);

    const staleShape = saveDraftGeneralSchema.safeParse({
      id: "22222222-2222-4222-8222-222222222222",
      expectedUpdatedAt: "not-a-timestamp",
      general: {},
    });
    expect(staleShape.success).toBe(false);
  });

  it("validates the draft template save payload shape", () => {
    expect(
      saveDraftTemplateSchema.safeParse({
        id: "22222222-2222-4222-8222-222222222222",
        expectedUpdatedAt: "2026-12-18T00:00:00.000Z",
        templateId: "console",
        templateOptions: { accent: "sky" },
      }).success,
    ).toBe(true);
    expect(
      saveDraftTemplateSchema.safeParse({
        id: "22222222-2222-4222-8222-222222222222",
        expectedUpdatedAt: "2026-12-18T00:00:00.000Z",
        templateId: "paper",
        templateOptions: { accent: 7 },
      }).success,
    ).toBe(false);
  });
});
