import { describe, expect, it } from "vitest";
import { validateAvatarFile } from "./avatars.service";

describe("avatar validation", () => {
  it("accepts supported image types within the storage limit", () => {
    expect(
      validateAvatarFile(new File(["image"], "avatar.webp", { type: "image/webp" }))
        .ok,
    ).toBe(true);
  });

  it("rejects unsupported, empty, and oversized files", () => {
    expect(
      validateAvatarFile(new File(["image"], "avatar.gif", { type: "image/gif" }))
        .ok,
    ).toBe(false);
    expect(
      validateAvatarFile(new File([], "empty.png", { type: "image/png" })).ok,
    ).toBe(false);
    expect(
      validateAvatarFile(
        new File([new Uint8Array(2 * 1024 * 1024 + 1)], "large.png", {
          type: "image/png",
        }),
      ).ok,
    ).toBe(false);
  });
});
