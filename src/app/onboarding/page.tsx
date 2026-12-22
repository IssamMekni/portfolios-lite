import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import {
  checkUsernameAvailabilityAction,
  completeOnboardingAction,
} from "@/app/profiles/actions";
import { OnboardingWizard } from "@/features/profiles/components/onboarding-wizard";
import * as profilesService from "@/features/profiles/profiles.service";

async function OnboardingContent() {
  await io();
  const result = await profilesService.getCurrentProfile();

  if (!result.ok) {
    if (result.error.code === "UNAUTHENTICATED") {
      redirect("/login?next=%2Fonboarding");
    }
    throw new Error(result.error.message);
  }
  if (result.data.username) {
    redirect("/dashboard");
  }

  return (
    <OnboardingWizard
      checkUsernameAction={checkUsernameAvailabilityAction}
      completeOnboardingAction={completeOnboardingAction}
    />
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
          <div
            aria-label="Loading onboarding"
            className="w-full max-w-[560px] rounded-xl border border-line bg-surface p-8 text-sm text-ink-muted"
            role="status"
          >
            Loading your onboarding…
          </div>
        </main>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
