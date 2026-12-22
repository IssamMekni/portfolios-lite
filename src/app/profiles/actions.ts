"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { failure, success } from "@/lib/result";
import * as authService from "@/features/auth/auth.service";
import * as profilesService from "@/features/profiles/profiles.service";
import {
  generalInfoDraftSchema,
  onboardingProfileSchema,
  usernameSchema,
} from "@/features/profiles/profiles.schema";
import type {
  GeneralInfoSaveState,
  OnboardingActionState,
  UsernameAvailabilityState,
} from "@/features/profiles/profiles.types";
import { publicPortfolioCacheTag } from "@/features/publishing/public-publishing.service";

function firstFieldErrors(
  errors: Record<string, string[] | undefined>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(errors).flatMap(([field, messages]) =>
      messages?.[0] ? [[field, messages[0]]] : [],
    ),
  );
}

function generalInfoFieldErrors(
  issues: Array<{ path: PropertyKey[]; message: string }>,
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const path = issue.path[0] === "general" ? issue.path.slice(1) : issue.path;
    const field = String(path[0] ?? "general");
    fieldErrors[field] ??= issue.message;
  }
  return fieldErrors;
}

export async function checkUsernameAvailabilityAction(
  _previousState: UsernameAvailabilityState,
  value: unknown,
): Promise<UsernameAvailabilityState> {
  const parsedRequest = z
    .object({ requestId: z.number().int().nonnegative() })
    .safeParse(value);
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return {
      requestId: parsedRequest.success ? parsedRequest.data.requestId : -1,
      result: currentUser,
    };
  }

  if (!parsedRequest.success) {
    return {
      requestId: -1,
      result: failure("VALIDATION", "Could not check this username."),
    };
  }

  const parsed = z.object({ username: usernameSchema }).safeParse(value);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Enter a valid username.";
    return {
      requestId: parsedRequest.data.requestId,
      result: failure("VALIDATION", message, { username: message }),
    };
  }

  return {
    requestId: parsedRequest.data.requestId,
    result: await profilesService.checkUsernameAvailability(
      parsed.data.username,
    ),
  };
}

export async function changeUsernameAction(value: unknown) {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = z.object({ username: usernameSchema }).safeParse(value);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Enter a valid username.";
    return failure("VALIDATION", message, { username: message });
  }

  const result = await profilesService.changeUsername(
    currentUser.data.user.id,
    parsed.data.username,
  );
  if (!result.ok) {
    return result;
  }

  const usernames = new Set(
    [
      result.data.oldUsername,
      result.data.previousPublishedUsername,
      parsed.data.username,
    ].filter((username): username is string => Boolean(username)),
  );
  for (const username of usernames) {
    updateTag(publicPortfolioCacheTag(username));
    revalidatePath(`/${username}`);
  }
  revalidatePath("/dashboard/settings");
  return result;
}

export async function completeOnboardingAction(
  _previousState: OnboardingActionState,
  formData: FormData,
): Promise<OnboardingActionState> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  const parsed = onboardingProfileSchema.safeParse({
    username: formData.get("username"),
    name: formData.get("name"),
    headline: formData.get("headline"),
  });
  if (!parsed.success) {
    return failure(
      "VALIDATION",
      "Check the highlighted fields and try again.",
      firstFieldErrors(parsed.error.flatten().fieldErrors),
    );
  }

  const result = await profilesService.completeOnboarding(
    currentUser.data.user.id,
    parsed.data,
  );
  if (!result.ok) {
    return result;
  }

  if (result.data.oldUsername) {
    updateTag(publicPortfolioCacheTag(result.data.oldUsername));
    revalidatePath(`/${result.data.oldUsername}`);
  }
  if (result.data.profile.username) {
    updateTag(publicPortfolioCacheTag(result.data.profile.username));
    revalidatePath(`/${result.data.profile.username}`);
  }
  revalidatePath("/onboarding");
  revalidatePath("/dashboard", "layout");
  redirect("/dashboard");
}

export async function saveGeneralInfoAction(
  _previousState: GeneralInfoSaveState,
  value: unknown,
): Promise<GeneralInfoSaveState> {
  const parsedRevision = z
    .object({ revision: z.number().int().nonnegative() })
    .safeParse(value);
  if (!parsedRevision.success) {
    return {
      revision: -1,
      result: failure("VALIDATION", "Could not save this profile change."),
    };
  }
  const revision = parsedRevision.data.revision;

  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return { revision, result: currentUser };
  }

  const parsed = z
    .object({ general: generalInfoDraftSchema })
    .safeParse(value);
  if (!parsed.success) {
    return {
      revision,
      result: failure(
        "VALIDATION",
        "Check the highlighted fields and try again.",
        generalInfoFieldErrors(parsed.error.issues),
      ),
    };
  }

  const result = await profilesService.saveGeneralInfo(
    currentUser.data.user.id,
    parsed.data.general,
  );
  if (!result.ok) {
    return { revision, result };
  }

  revalidatePath("/dashboard/profile");
  return { revision, result: success(undefined) };
}
