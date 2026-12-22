import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authRepository from "./auth.repository";
import * as authAdminRepository from "./admin.repository";
import * as authService from "./auth.service";
import * as profilesService from "@/features/profiles/profiles.service";
import { generalInfoDraftSchema } from "@/features/profiles/profiles.schema";

vi.mock("./auth.repository", () => ({
  signOut: vi.fn(),
}));

vi.mock("./admin.repository", () => ({
  deleteUserAndStorage: vi.fn(),
}));

vi.mock("@/features/profiles/profiles.service", () => ({
  getProfile: vi.fn(),
}));

describe("auth service account deletion", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(profilesService.getProfile).mockResolvedValue({
      ok: true,
      data: {
        id: "user-a",
        username: "ada-lovelace",
        general: generalInfoDraftSchema.parse({}),
      },
    });
    vi.mocked(authRepository.signOut).mockResolvedValue({ error: null });
  });

  it("requires the current username before deleting account data", async () => {
    const result = await authService.deleteAccount("user-a", "wrong-name");

    expect(result).toMatchObject({ ok: false, error: { code: "VALIDATION" } });
    expect(authAdminRepository.deleteUserAndStorage).not.toHaveBeenCalled();
  });

  it("removes account data and signs out after exact confirmation", async () => {
    vi.mocked(authAdminRepository.deleteUserAndStorage).mockResolvedValue();

    const result = await authService.deleteAccount("user-a", "ada-lovelace");

    expect(result).toEqual({
      ok: true,
      data: { username: "ada-lovelace" },
    });
    expect(authAdminRepository.deleteUserAndStorage).toHaveBeenCalledWith(
      "user-a",
    );
    expect(authRepository.signOut).toHaveBeenCalledOnce();
  });
});
