import { describe, expect, it } from "vitest";
import { hashPublishedPayload } from "./hash";
import type { PublishedPayload } from "./publishing.schema";

const payload: PublishedPayload = {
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
  options: { accent: "terracotta", layout: "editorial" },
  projects: [],
};

describe("published payload hash", () => {
  it("is stable when object keys are ordered differently", () => {
    const reordered = {
      projects: [],
      options: { layout: "editorial", accent: "terracotta" },
      general: {
        availability: { text: "", open: false },
        avatarUrl: null,
        links: [],
        contactEmail: "",
        location: "",
        about: "",
        headline: "Engineer",
        name: "Ada Lovelace",
      },
    } satisfies PublishedPayload;

    expect(hashPublishedPayload(reordered)).toBe(hashPublishedPayload(payload));
  });

  it("changes when any published content changes", () => {
    expect(
      hashPublishedPayload({
        ...payload,
        general: { ...payload.general, headline: "Mathematician" },
      }),
    ).not.toBe(hashPublishedPayload(payload));
  });
});
