import { describe, expect, it } from "vitest";
import { publishedPortfolioRowSchema } from "./publishing.schema";

describe("publishedPortfolioRowSchema", () => {
  it("accepts PostgreSQL timestamps with an explicit UTC offset", () => {
    const parsed = publishedPortfolioRowSchema.safeParse({
      user_id: "11111111-1111-4111-8111-111111111111",
      username: "ada-lovelace",
      draft_id: "22222222-2222-4222-8222-222222222222",
      template_id: "paper",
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
    });

    expect(parsed.success).toBe(true);
  });
});
