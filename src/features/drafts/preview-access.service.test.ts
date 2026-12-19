import { beforeEach, describe, expect, it, vi } from "vitest";
import * as previewAccessRepository from "./preview-access.repository";
import * as previewAccessService from "./preview-access.service";

vi.mock("./preview-access.repository", () => ({
  userOwnsDraftPreview: vi.fn(),
}));

describe("draft preview access service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects invalid IDs before querying Supabase", async () => {
    await expect(
      previewAccessService.userOwnsDraftPreview(
        "11111111-1111-4111-8111-111111111111",
        "not-a-uuid",
        "access-token",
      ),
    ).resolves.toBe(false);
    expect(previewAccessRepository.userOwnsDraftPreview).not.toHaveBeenCalled();
  });

  it("queries only after validating a UUID", async () => {
    vi.mocked(previewAccessRepository.userOwnsDraftPreview).mockResolvedValue(
      true,
    );

    await expect(
      previewAccessService.userOwnsDraftPreview(
        "11111111-1111-4111-8111-111111111111",
        "22222222-2222-4222-8222-222222222222",
        "access-token",
      ),
    ).resolves.toBe(true);
    expect(previewAccessRepository.userOwnsDraftPreview).toHaveBeenCalledWith(
      "11111111-1111-4111-8111-111111111111",
      "22222222-2222-4222-8222-222222222222",
      "access-token",
    );
  });
});
