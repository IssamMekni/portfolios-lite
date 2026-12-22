import type { AuthError } from "@supabase/supabase-js";
import { failure, success, type ActionResult } from "@/lib/result";
import * as profilesService from "@/features/profiles/profiles.service";
import * as authAdminRepository from "./admin.repository";
import * as authRepository from "./auth.repository";
import { sanitizeNextPath } from "./auth-redirect";
import type { OAuthProvider, SignInInput, SignUpInput } from "./auth.schema";
import type { AuthUser } from "./auth.types";

function authFailure(error: AuthError): ActionResult<never> {
  switch (error.code) {
    case "invalid_credentials":
    case "email_not_confirmed":
      return failure("VALIDATION", "The email or password is incorrect.");
    case "weak_password":
      return failure("VALIDATION", "Choose a stronger password.");
    case "email_address_invalid":
      return failure("VALIDATION", "Enter a valid email address.");
    case "email_exists":
    case "user_already_exists":
      return failure(
        "CONFLICT",
        "An account with this email already exists. Log in instead.",
        { email: "This email is already in use." },
      );
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return failure(
        "LIMIT_REACHED",
        "Too many attempts. Wait a moment and try again.",
      );
    default:
      throw error;
  }
}

function authCallbackFailure(error: AuthError): ActionResult<never> {
  switch (error.code) {
    case "bad_oauth_callback":
    case "flow_state_expired":
    case "flow_state_not_found":
    case "otp_expired":
    case "bad_code_verifier":
      return failure(
        "VALIDATION",
        "This sign-in link has expired. Start again from the login page.",
      );
    default:
      throw error;
  }
}

function buildCallbackUrl(siteUrl: string, nextPath: unknown) {
  const callbackUrl = new URL("/auth/callback", siteUrl);
  callbackUrl.searchParams.set("next", sanitizeNextPath(nextPath));
  return callbackUrl.toString();
}

export async function signIn(input: SignInInput) {
  const { user, error } = await authRepository.signInWithPassword(
    input.email,
    input.password,
  );

  if (error) {
    return authFailure(error);
  }
  if (!user) {
    throw new Error("Supabase sign-in completed without returning a user");
  }

  return success({ user });
}

export async function getCurrentUser(): Promise<
  ActionResult<{ user: AuthUser }>
> {
  const { user, error } = await authRepository.getCurrentUser();

  if (error) {
    throw error;
  }
  if (!user) {
    return failure("UNAUTHENTICATED", "Please sign in to continue.");
  }

  return success({ user });
}

export async function signUp(input: SignUpInput, siteUrl: string) {
  const { hasSession, emailAlreadyInUse, error } =
    await authRepository.signUpWithPassword(
      input.email,
      input.password,
      buildCallbackUrl(siteUrl, input.next),
    );

  if (error) {
    return authFailure(error);
  }
  if (emailAlreadyInUse) {
    return failure(
      "CONFLICT",
      "An account with this email already exists. Log in instead.",
      { email: "This email is already in use." },
    );
  }

  return success({ emailConfirmationRequired: !hasSession });
}

export async function startOAuth(
  provider: OAuthProvider,
  siteUrl: string,
  nextPath: unknown,
) {
  const { url, error } = await authRepository.startOAuthSignIn(
    provider,
    buildCallbackUrl(siteUrl, nextPath),
  );

  if (error) {
    return authFailure(error);
  }
  if (!url) {
    throw new Error("Supabase did not return an OAuth authorization URL");
  }

  return success({ url });
}

export async function completeOAuth(code: string) {
  const { error } = await authRepository.exchangeAuthCode(code);

  if (error) {
    return authCallbackFailure(error);
  }

  return success(undefined);
}

export async function endSession() {
  const { error } = await authRepository.signOut();

  if (error) {
    return authFailure(error);
  }

  return success(undefined);
}

export async function deleteAccount(userId: string, confirmation: string) {
  const profile = await profilesService.getProfile(userId);
  if (!profile.ok) {
    return profile;
  }

  if (!profile.data.username || confirmation !== profile.data.username) {
    return failure("VALIDATION", "Type your current username to confirm.", {
      confirmation: "Enter your current username exactly as shown.",
    });
  }

  try {
    await authAdminRepository.deleteUserAndStorage(userId);
  } catch {
    return failure("UNKNOWN", "We couldn't delete your account. Try again.");
  }

  await authRepository.signOut();
  return success({ username: profile.data.username });
}

export { sanitizeNextPath };
