import { describe, expect, it } from "vitest";
import type { PublishedPortfolio } from "./publishing.schema";
import {
  getPersonJsonLd,
  getPublicPortfolioMetadata,
  getPublicPortfolioUrl,
  serializePublicJsonLd,
} from "./public-page-metadata";

const portfolio: PublishedPortfolio = {
  userId: "11111111-1111-4111-8111-111111111111",
  username: "ada-lovelace",
  draftId: "22222222-2222-4222-8222-222222222222",
  templateId: "paper",
  contentHash: "a".repeat(64),
  publishedAt: "2026-12-22T00:00:00.000Z",
  payload: {
    general: {
      name: "Ada Lovelace",
      headline: "Engineer",
      about: "A careful builder of useful systems.",
      location: "London",
      contactEmail: "ada@example.com",
      links: [
        { kind: "github", url: "https://github.com/ada", label: "GitHub" },
      ],
      avatarUrl: "https://images.example/ada.png",
      availability: { open: true, text: "Open to work" },
    },
    options: { accent: "vermilion" },
    projects: [],
  },
};

describe("public portfolio metadata", () => {
  it("builds the path-based canonical URL and social metadata values", () => {
    expect(getPublicPortfolioUrl("https://portfolios.example/", "ada-lovelace")).toBe(
      "https://portfolios.example/ada-lovelace",
    );
    expect(getPublicPortfolioMetadata(portfolio, "https://portfolios.example")).toEqual({
      title: "Ada Lovelace — Engineer",
      description: "A careful builder of useful systems.",
      canonicalUrl: "https://portfolios.example/ada-lovelace",
      imageUrl: "https://portfolios.example/ada-lovelace/opengraph-image",
    });
  });

  it("builds a Person JSON-LD record from published fields only", () => {
    expect(getPersonJsonLd(portfolio, "https://portfolios.example")).toMatchObject({
      "@context": "https://schema.org",
      "@type": "Person",
      name: "Ada Lovelace",
      jobTitle: "Engineer",
      url: "https://portfolios.example/ada-lovelace",
      sameAs: ["https://github.com/ada"],
      email: "mailto:ada@example.com",
    });
  });

  it("escapes HTML openers before embedding JSON-LD", () => {
    const unsafe = {
      ...portfolio,
      payload: {
        ...portfolio.payload,
        general: { ...portfolio.payload.general, name: "<script>alert(1)</script>" },
      },
    };

    expect(serializePublicJsonLd(getPersonJsonLd(unsafe, "https://portfolios.example"))).not.toContain(
      "<script>",
    );
  });
});
