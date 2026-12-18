import { PageHeader } from "@/components/app-shell/page-header";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { signOutAction } from "@/app/(auth)/actions";

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage your username and account."
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <section
          aria-labelledby="account-settings-heading"
          className="rounded-xl border border-line bg-surface p-6"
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
      </main>
    </>
  );
}
