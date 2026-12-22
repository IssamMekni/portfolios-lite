import { beforeEach, describe, expect, it, vi } from "vitest";
import * as profilesRepository from "./profiles.repository";
import * as profilesService from "./profiles.service";
import { generalInfoDraftSchema } from "./profiles.schema";
import * as publishingUsernameSync from "@/features/publishing/username-sync.service";

vi.mock("./profiles.repository", () => ({
  checkUsernameAvailability: vi.fn(),
  getProfileByUserId: vi.fn(),
  updateProfile: vi.fn(),
}));

vi.mock("@/features/auth/auth.service", () => ({
  getCurrentUser: vi.fn(),
}));

vi.mock("@/features/publishing/username-sync.service", () => ({
  syncUsername: vi.fn(),
}));

describe("profiles service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(publishingUsernameSync.syncUsername).mockResolvedValue({
      oldUsername: null,
    });
  });

  it.each(["ab", "api"])(
    "rejects invalid or reserved usernames before checking availability: %s",
    async (username) => {
      const result = await profilesService.checkUsernameAvailability(username);

      expect(result.ok).toBe(false);
      expect(
        profilesRepository.checkUsernameAvailability,
      ).not.toHaveBeenCalled();
    },
  );

  it("normalizes usernames before checking availability", async () => {
    vi.mocked(profilesRepository.checkUsernameAvailability).mockResolvedValue(
      true,
    );

    const result =
      await profilesService.checkUsernameAvailability(" My-Portfolio ");

    expect(result).toEqual({
      ok: true,
      data: { username: "my-portfolio", available: true },
    });
    expect(profilesRepository.checkUsernameAvailability).toHaveBeenCalledWith(
      "my-portfolio",
    );
  });

  it("reports a username that is already claimed", async () => {
    vi.mocked(profilesRepository.checkUsernameAvailability).mockResolvedValue(
      false,
    );

    const result =
      await profilesService.checkUsernameAvailability("taken-name");

    expect(result).toEqual({
      ok: true,
      data: { username: "taken-name", available: false },
    });
  });

  it("does not allow onboarding to replace an already claimed username", async () => {
    vi.mocked(profilesRepository.getProfileByUserId).mockResolvedValue({
      id: "user-a",
      username: "existing-name",
      general: generalInfoDraftSchema.parse({}),
    });

    const result = await profilesService.completeOnboarding("user-a", {
      username: "new-name",
      name: "Ada",
      headline: "Developer",
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    });
    expect(profilesRepository.updateProfile).not.toHaveBeenCalled();
  });

  it("maps a concurrent unique-constraint failure to USERNAME_TAKEN", async () => {
    vi.mocked(profilesRepository.getProfileByUserId).mockResolvedValue({
      id: "user-a",
      username: null,
      general: generalInfoDraftSchema.parse({}),
    });
    vi.mocked(profilesRepository.updateProfile).mockResolvedValue({
      profile: null,
      error: {
        code: "23505",
        details: "duplicate key",
        hint: "",
        message: "duplicate key value violates unique constraint",
        name: "PostgrestError",
        toJSON: () => ({
          code: "23505",
          details: "duplicate key",
          hint: "",
          message: "duplicate key value violates unique constraint",
          name: "PostgrestError",
        }),
      },
    });

    const result = await profilesService.completeOnboarding("user-a", {
      username: "my-portfolio",
      name: "Ada",
      headline: "Developer",
    });

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "USERNAME_TAKEN",
        fieldErrors: { username: expect.any(String) },
      },
    });
    expect(profilesRepository.updateProfile).toHaveBeenCalledWith(
      "user-a",
      expect.objectContaining({ username: "my-portfolio" }),
    );
  });

  it("synchronizes the published URL after onboarding claims a username", async () => {
    vi.mocked(profilesRepository.getProfileByUserId).mockResolvedValue({
      id: "user-a",
      username: null,
      general: generalInfoDraftSchema.parse({}),
    });
    vi.mocked(profilesRepository.updateProfile).mockResolvedValue({
      profile: {
        id: "user-a",
        username: "my-portfolio",
        general: generalInfoDraftSchema.parse({
          name: "Ada",
          headline: "Developer",
        }),
      },
      error: null,
    });
    vi.mocked(publishingUsernameSync.syncUsername).mockResolvedValue({
      oldUsername: null,
    });

    const result = await profilesService.completeOnboarding("user-a", {
      username: "my-portfolio",
      name: "Ada",
      headline: "Developer",
    });

    expect(result).toMatchObject({
      ok: true,
      data: { oldUsername: null, profile: { username: "my-portfolio" } },
    });
    expect(publishingUsernameSync.syncUsername).toHaveBeenCalledWith(
      "user-a",
      "my-portfolio",
    );
  });

  it("changes the username and synchronizes the published URL", async () => {
    vi.mocked(profilesRepository.getProfileByUserId).mockResolvedValue({
      id: "user-a",
      username: "old-name",
      general: generalInfoDraftSchema.parse({}),
    });
    vi.mocked(profilesRepository.checkUsernameAvailability).mockResolvedValue(
      true,
    );
    vi.mocked(profilesRepository.updateProfile).mockResolvedValue({
      profile: {
        id: "user-a",
        username: "new-name",
        general: generalInfoDraftSchema.parse({}),
      },
      error: null,
    });
    vi.mocked(publishingUsernameSync.syncUsername).mockResolvedValue({
      oldUsername: "old-name",
    });

    const result = await profilesService.changeUsername("user-a", "new-name");

    expect(result).toMatchObject({
      ok: true,
      data: {
        oldUsername: "old-name",
        previousPublishedUsername: "old-name",
        profile: { username: "new-name" },
      },
    });
    expect(publishingUsernameSync.syncUsername).toHaveBeenCalledWith(
      "user-a",
      "new-name",
    );
  });

  it("does not change a username that is already taken", async () => {
    vi.mocked(profilesRepository.getProfileByUserId).mockResolvedValue({
      id: "user-a",
      username: "old-name",
      general: generalInfoDraftSchema.parse({}),
    });
    vi.mocked(profilesRepository.checkUsernameAvailability).mockResolvedValue(
      false,
    );

    const result = await profilesService.changeUsername("user-a", "taken-name");

    expect(result).toMatchObject({
      ok: false,
      error: { code: "USERNAME_TAKEN" },
    });
    expect(profilesRepository.updateProfile).not.toHaveBeenCalled();
    expect(publishingUsernameSync.syncUsername).not.toHaveBeenCalled();
  });
});
