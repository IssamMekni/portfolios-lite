import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { deleteAccountAction, signOutAction } from "@/app/(auth)/actions";
import {
  changeUsernameAction,
  checkUsernameAvailabilityAction,
} from "@/app/profiles/actions";
import { PageHeader } from "@/components/app-shell/page-header";
import { DeleteAccountDialog } from "@/features/auth/components/delete-account-dialog";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { UsernameSettingsForm } from "@/features/profiles/components/username-settings-form";
import * as profilesService from "@/features/profiles/profiles.service";

async function SettingsContent() {
  await io();
  const result = await profilesService.getCurrentProfile();

  if (!result.ok) {
    if (result.error.code === "UNAUTHENTICATED") {
      redirect("/login?next=%2Fdashboard%2Fsettings");
    }
    throw new Error(result.error.message);
  }
  if (!result.data.username) {
    redirect("/onboarding");
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <UsernameSettingsForm
        changeUsernameAction={changeUsernameAction}
        checkUsernameAction={checkUsernameAvailabilityAction}
        initialUsername={result.data.username}
      />
      <section
        aria-labelledby="account-settings-heading"
        className="rounded-xl border border-line bg-surface p-5 sm:p-8"
      >
        <h2
          className="text-base font-semibold text-ink"
          id="account-settings-heading"
        >
          Account
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Sign out of your account on this device.
        </p>
        <div className="mt-5">
          <SignOutButton action={signOutAction} />
        </div>
      </section>
      <DeleteAccountDialog
        action={deleteAccountAction}
        username={result.data.username}
      />
    </main>
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage your public link and account."
      />
      <Suspense
        fallback={
          <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
            <section
              aria-label="Loading settings"
              className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-muted"
              role="status"
            >
              Loading account settings…
            </section>
          </main>
        }
      >
        <SettingsContent />
      </Suspense>
    </>
  );
}
