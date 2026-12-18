import { describe, expect, it } from "vitest";
import {
  oauthProviderSchema,
  signInSchema,
  signUpSchema,
} from "./auth.schema";

describe("auth schemas", () => {
  it("normalizes email addresses and rejects short signup passwords", () => {
    expect(
      signInSchema.parse({ email: "  User@Example.com ", password: "secret" }),
    ).toMatchObject({ email: "user@example.com", password: "secret" });

    expect(
      signUpSchema.safeParse({
        email: "user@example.com",
        password: "12345",
      }).success,
    ).toBe(false);
  });

  it("accepts only configured OAuth providers", () => {
    expect(oauthProviderSchema.parse("google")).toBe("google");
    expect(oauthProviderSchema.parse("github")).toBe("github");
    expect(oauthProviderSchema.safeParse("facebook").success).toBe(false);
  });
});
