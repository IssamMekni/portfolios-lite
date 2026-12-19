import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PostgrestError } from "@supabase/supabase-js";
import * as publishingRepository from "./publishing.repository";
import * as usernameSyncService from "./username-sync.service";

vi.mock("./publishing.repository", () => ({
  syncPublishedUsername: vi.fn(),
}));

describe("published username synchronization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the old published username after synchronization", async () => {
    vi.mocked(publishingRepository.syncPublishedUsername).mockResolvedValue({
      oldUsername: "old-name",
      error: null,
    });

    const result = await usernameSyncService.syncUsername(
      "11111111-1111-4111-8111-111111111111",
      "new-name",
    );

    expect(result).toEqual({ oldUsername: "old-name" });
    expect(publishingRepository.syncPublishedUsername).toHaveBeenCalledWith(
      "11111111-1111-4111-8111-111111111111",
      "new-name",
    );
  });

  it("surfaces storage errors instead of reporting a successful sync", async () => {
    const error = {
      code: "PGRST000",
      details: "",
      hint: "",
      message: "database unavailable",
      name: "PostgrestError",
      toJSON: () => ({
        code: "PGRST000",
        details: "",
        hint: "",
        message: "database unavailable",
        name: "PostgrestError",
      }),
    } satisfies PostgrestError;
    vi.mocked(publishingRepository.syncPublishedUsername).mockResolvedValue({
      oldUsername: null,
      error,
    });

    await expect(
      usernameSyncService.syncUsername(
        "11111111-1111-4111-8111-111111111111",
        "new-name",
      ),
    ).rejects.toBe(error);
  });
});
