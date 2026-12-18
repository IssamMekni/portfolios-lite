import { describe, expect, it } from "vitest";
import { sanitizeNextPath } from "./auth-redirect";

describe("sanitizeNextPath", () => {
  it("preserves same-site paths, queries, and fragments", () => {
    expect(sanitizeNextPath("/dashboard/settings?tab=account#security")).toBe(
      "/dashboard/settings?tab=account#security",
    );
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "dashboard",
    null,
  ])("falls back for unsafe redirect %s", (value) => {
    expect(sanitizeNextPath(value)).toBe("/dashboard");
  });
});
