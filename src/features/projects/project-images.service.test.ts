import { describe, expect, it, vi } from "vitest";
import * as projectImagesRepository from "./project-images.repository";
import * as projectImagesService from "./project-images.service";

vi.mock("./project-images.repository", () => ({
  getProjectImageUrl: vi.fn(),
  removeProjectImage: vi.fn(),
  uploadProjectImage: vi.fn(),
}));

describe("project image service", () => {
  it("rejects unsupported image types and files larger than 2 MB", async () => {
    const unsupported = new File(["image"], "image.gif", {
      type: "image/gif",
    });
    const tooLarge = new File(
      [new Uint8Array(2 * 1024 * 1024 + 1)],
      "image.png",
      { type: "image/png" },
    );

    expect(
      projectImagesService.validateProjectImageFile(unsupported),
    ).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
    expect(
      projectImagesService.validateProjectImageFile(tooLarge),
    ).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
    expect(
      projectImagesRepository.uploadProjectImage,
    ).not.toHaveBeenCalled();
  });

  it("accepts a JPEG, PNG, or WebP up to the exact 2 MB limit", () => {
    const exactLimit = new File(
      [new Uint8Array(2 * 1024 * 1024)],
      "image.webp",
      { type: "image/webp" },
    );

    expect(
      projectImagesService.validateProjectImageFile(exactLimit),
    ).toEqual({ ok: true, data: undefined });
  });
});
