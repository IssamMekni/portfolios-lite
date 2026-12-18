import { describe, expect, it } from "vitest";
import {
  createDraftSchema,
  draftNameSchema,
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
});
