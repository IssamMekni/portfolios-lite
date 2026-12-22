import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authRepository from "./auth.repository";
import * as authAdminRepository from "./admin.repository";
import * as authService from "./auth.service";
import * as profilesService from "@/features/profiles/profiles.service";
import { generalInfoDraftSchema } from "@/features/profiles/profiles.schema";

vi.mock("./auth.repository", () => ({
  signOut: vi.fn(),
  signUpWithPassword: vi.fn(),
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

describe("auth service sign up", () => {
  it("reports when Supabase returns the obfuscated existing-user response", async () => {
    vi.mocked(authRepository.signUpWithPassword).mockResolvedValue({
      hasSession: false,
      emailAlreadyInUse: true,
      error: null,
    });

    const result = await authService.signUp(
      {
        email: "used@example.com",
        password: "password123",
        next: "/dashboard",
      },
      "https://portfolios.example",
    );

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: "CONFLICT",
        message: "An account with this email already exists. Log in instead.",
        fieldErrors: { email: "This email is already in use." },
      },
    });
  });

  it("keeps the email confirmation message for a new account", async () => {
    vi.mocked(authRepository.signUpWithPassword).mockResolvedValue({
      hasSession: false,
      emailAlreadyInUse: false,
      error: null,
    });

    const result = await authService.signUp(
      { email: "new@example.com", password: "password123", next: "/dashboard" },
      "https://portfolios.example",
    );

    expect(result).toEqual({
      ok: true,
      data: { emailConfirmationRequired: true },
    });
  });
});
