import { describe, expect, it } from "vitest";
import {
  generalInfoDraftSchema,
  onboardingProfileSchema,
  usernameSchema,
} from "./profiles.schema";

describe("usernameSchema", () => {
  it("normalizes usernames and enforces the documented format", () => {
    expect(usernameSchema.parse("  Issam-Dev  ")).toBe("issam-dev");
    expect(usernameSchema.safeParse("ab").success).toBe(false);
    expect(usernameSchema.safeParse("-invalid").success).toBe(false);
  });

  it("rejects reserved names case-insensitively", () => {
    expect(usernameSchema.safeParse("API").success).toBe(false);
    expect(usernameSchema.safeParse("dashboard").success).toBe(false);
  });

  it("accepts usernames up to 100 characters and rejects longer values", () => {
    const username = `a${"b".repeat(98)}c`;

    expect(username).toHaveLength(100);
    expect(usernameSchema.safeParse(username).success).toBe(true);
    expect(usernameSchema.safeParse(`${username}d`).success).toBe(false);
  });
});

describe("profile schemas", () => {
  it("allows incomplete draft fields but rejects unsafe link protocols", () => {
    expect(generalInfoDraftSchema.parse({}).name).toBe("");
    expect(
      generalInfoDraftSchema.safeParse({
        links: [{ kind: "website", url: "javascript:alert(1)" }],
      }).success,
    ).toBe(false);
  });

  it("requires a name and headline before onboarding can complete", () => {
    expect(
      onboardingProfileSchema.safeParse({
        username: "valid-name",
        name: "",
        headline: "",
      }).success,
    ).toBe(false);
  });
});
