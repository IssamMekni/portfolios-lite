import { failure, success, type ActionResult } from "@/lib/result";
import * as authService from "@/features/auth/auth.service";
import * as publishingUsernameSync from "@/features/publishing/username-sync.service";
import * as profilesRepository from "./profiles.repository";
import {
  generalInfoDraftSchema,
  onboardingProfileSchema,
  usernameSchema,
  type MainProfile,
} from "./profiles.schema";

function validationFailure(
  fieldErrors: Record<string, string[] | undefined>,
): ActionResult<never> {
  return failure(
    "VALIDATION",
    "Check the highlighted fields and try again.",
    Object.fromEntries(
      Object.entries(fieldErrors).flatMap(([field, messages]) =>
        messages?.[0] ? [[field, messages[0]]] : [],
      ),
    ),
  );
}

export async function getCurrentProfile(): Promise<ActionResult<MainProfile>> {
  const currentUser = await authService.getCurrentUser();
  if (!currentUser.ok) {
    return currentUser;
  }

  return getProfile(currentUser.data.user.id);
}

export async function getProfile(
  userId: string,
): Promise<ActionResult<MainProfile>> {
  const profile = await profilesRepository.getProfileByUserId(userId);

  if (!profile) {
    return failure("NOT_FOUND", "Your profile could not be found.");
  }

  return success(profile);
}

export async function checkUsernameAvailability(value: unknown) {
  const parsed = usernameSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure({ username: parsed.error.issues.map((issue) => issue.message) });
  }

  const available = await profilesRepository.checkUsernameAvailability(
    parsed.data,
  );

  return success({ username: parsed.data, available });
}

export async function changeUsername(userId: string, value: unknown) {
  const parsed = usernameSchema.safeParse(value);
  if (!parsed.success) {
    const message =
      parsed.error.issues[0]?.message ?? "Enter a valid username.";
    return failure("VALIDATION", message, { username: message });
  }

  const currentProfile = await profilesRepository.getProfileByUserId(userId);
  if (!currentProfile) {
    return failure("NOT_FOUND", "Your profile could not be found.");
  }
  if (currentProfile.username === parsed.data) {
    return success({
      profile: currentProfile,
      oldUsername: currentProfile.username,
      previousPublishedUsername: currentProfile.username,
    });
  }

  const available = await profilesRepository.checkUsernameAvailability(
    parsed.data,
  );
  if (!available) {
    return failure("USERNAME_TAKEN", "That username is already taken.", {
      username: "Choose another username.",
    });
  }

  const { profile, error } = await profilesRepository.updateProfile(userId, {
    username: parsed.data,
  });
  if (error?.code === "23505") {
    return failure("USERNAME_TAKEN", "That username is already taken.", {
      username: "Choose another username.",
    });
  }
  if (error) {
    throw error;
  }
  if (!profile) {
    return failure("NOT_FOUND", "Your profile could not be found.");
  }

  const usernameSync = await publishingUsernameSync.syncUsername(
    userId,
    parsed.data,
  );

  return success({
    profile,
    oldUsername: currentProfile.username,
    previousPublishedUsername: usernameSync.oldUsername,
  });
}

export async function completeOnboarding(userId: string, value: unknown) {
  const parsed = onboardingProfileSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const currentProfile = await profilesRepository.getProfileByUserId(userId);
  if (!currentProfile) {
    return failure("NOT_FOUND", "Your profile could not be found.");
  }
  if (currentProfile.username) {
    return failure("CONFLICT", "Your portfolio link has already been set.");
  }

  const { profile, error } = await profilesRepository.updateProfile(userId, {
    username: parsed.data.username,
    general: {
      ...currentProfile.general,
      name: parsed.data.name,
      headline: parsed.data.headline,
    },
  });

  if (error?.code === "23505") {
    return failure("USERNAME_TAKEN", "That username is already taken.", {
      username: "Choose another username.",
    });
  }
  if (error) {
    throw error;
  }
  if (!profile) {
    return failure("NOT_FOUND", "Your profile could not be found.");
  }

  const usernameSync = await publishingUsernameSync.syncUsername(
    userId,
    profile.username ?? parsed.data.username,
  );

  return success({
    profile,
    oldUsername: usernameSync.oldUsername,
  });
}

export async function saveGeneralInfo(userId: string, value: unknown) {
  const parsed = generalInfoDraftSchema.safeParse(value);
  if (!parsed.success) {
    return validationFailure(parsed.error.flatten().fieldErrors);
  }

  const { profile, error } = await profilesRepository.updateProfile(userId, {
    general: parsed.data,
  });

  if (error) {
    throw error;
  }
  if (!profile) {
    return failure("NOT_FOUND", "Your profile could not be found.");
  }

  return success({ profile });
}
