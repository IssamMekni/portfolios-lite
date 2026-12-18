import { describe, expect, it } from "vitest";
import {
  projectInputSchema,
  reorderProjectIdsSchema,
} from "./projects.schema";

describe("project schemas", () => {
  it("normalizes valid fields and applies optional defaults", () => {
    expect(
      projectInputSchema.parse({
        title: "  Project title  ",
        tags: [" TypeScript ", "Design"],
      }),
    ).toEqual({
      title: "Project title",
      description: "",
      liveUrl: "",
      repoUrl: "",
      imagePath: null,
      tags: ["TypeScript", "Design"],
    });
  });

  it.each(["javascript:alert(1)", "data:text/html,hi", "ftp://example.com"])(
    "rejects a non-HTTP project URL: %s",
    (liveUrl) => {
      expect(
        projectInputSchema.safeParse({ title: "Portfolio", liveUrl }).success,
      ).toBe(false);
    },
  );

  it("enforces title, description, tag, and reorder limits", () => {
    expect(
      projectInputSchema.safeParse({
        title: " ",
        description: "x".repeat(501),
        tags: Array.from({ length: 7 }, (_, index) => `tag-${index}`),
      }).success,
    ).toBe(false);
    expect(
      projectInputSchema.safeParse({
        title: "Portfolio",
        tags: ["x".repeat(25)],
      }).success,
    ).toBe(false);
    expect(
      reorderProjectIdsSchema.safeParse(
        Array.from(
          { length: 31 },
          (_, index) =>
            `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
        ),
      ).success,
    ).toBe(false);
  });
});
