import { describe, expect, it } from "vitest";
import { publishedPortfolioRowSchema } from "./publishing.schema";

function makePublishedRow(templateId = "paper") {
  return {
      user_id: "11111111-1111-4111-8111-111111111111",
      username: "ada-lovelace",
      draft_id: "22222222-2222-4222-8222-222222222222",
      template_id: templateId,
      payload: {
        general: {
          name: "Ada Lovelace",
          headline: "Engineer",
          about: "",
          location: "",
          contactEmail: "",
          links: [],
          avatarUrl: null,
          availability: { open: false, text: "" },
        },
        options: {},
        projects: [],
      },
      content_hash: "a".repeat(64),
      published_at: "2026-12-21T15:04:05+00:00",
  };
}

describe("publishedPortfolioRowSchema", () => {
  it("accepts PostgreSQL timestamps with an explicit UTC offset", () => {
    const parsed = publishedPortfolioRowSchema.safeParse(makePublishedRow());

    expect(parsed.success).toBe(true);
  });

  it("keeps unknown template IDs valid so public rendering can use the registry fallback", () => {
    const parsed = publishedPortfolioRowSchema.safeParse(
      makePublishedRow("legacy-template"),
    );

    expect(parsed.success).toBe(true);
  });
});
