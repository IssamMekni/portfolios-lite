"use server";

import { redirect } from "next/navigation";
import { failure, success } from "@/lib/result";
import * as authService from "@/features/auth/auth.service";
import {
  oauthProviderSchema,
  signInSchema,
  signUpSchema,
} from "@/features/auth/auth.schema";
import type { AuthFormState } from "@/features/auth/auth.types";

function firstFieldErrors(
  errors: Record<string, string[] | undefined>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(errors).flatMap(([field, messages]) =>
      messages?.[0] ? [[field, messages[0]]] : [],
    ),
  );
}

function getSiteUrl() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  if (!siteUrl) {
    throw new Error("Missing NEXT_PUBLIC_SITE_URL");
  }

  return siteUrl;
}

export async function signInAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return failure(
      "VALIDATION",
      "Check the highlighted fields and try again.",
      firstFieldErrors(parsed.error.flatten().fieldErrors),
    );
  }

  const result = await authService.signIn(parsed.data);
  if (!result.ok) {
    return result;
  }

  redirect(authService.sanitizeNextPath(parsed.data.next));
}

export async function signUpAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return failure(
      "VALIDATION",
      "Check the highlighted fields and try again.",
      firstFieldErrors(parsed.error.flatten().fieldErrors),
    );
  }

  const result = await authService.signUp(parsed.data, getSiteUrl());
  if (!result.ok) {
    return result;
  }

  if (result.data.emailConfirmationRequired) {
    return success({ message: "Check your email to confirm your account." });
  }

  redirect(authService.sanitizeNextPath(parsed.data.next));
}

export async function startOAuthAction(
  provider: string,
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsedProvider = oauthProviderSchema.safeParse(provider);

  if (!parsedProvider.success) {
    return failure("VALIDATION", "Choose a supported sign-in provider.");
  }

  const result = await authService.startOAuth(
    parsedProvider.data,
    getSiteUrl(),
    formData.get("next"),
  );
  if (!result.ok) {
    return result;
  }

  redirect(result.data.url);
}

export async function signOutAction() {
  const result = await authService.endSession();

  if (!result.ok) {
    throw new Error(result.error.message);
  }

  redirect("/login");
}
