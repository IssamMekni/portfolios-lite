import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app-shell/page-header";
import { saveGeneralInfoAction } from "@/app/profiles/actions";
import { ProfileEditor } from "@/features/profiles/components/profile-editor";
import * as profilesService from "@/features/profiles/profiles.service";

async function ProfileContent() {
  await io();
  const result = await profilesService.getCurrentProfile();

  if (!result.ok) {
    if (result.error.code === "UNAUTHENTICATED") {
      redirect("/login?next=%2Fdashboard%2Fprofile");
    }
    throw new Error(result.error.message);
  }

  return (
    <ProfileEditor
      initialGeneral={result.data.general}
      saveAction={saveGeneralInfoAction}
    />
  );
}

export default function ProfilePage() {
  return (
    <>
      <PageHeader
        title="Profile"
        description="Set the starting details for new portfolios."
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <section
              aria-label="Loading profile"
              className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-muted"
              role="status"
            >
              Loading your profile…
            </section>
          }
        >
          <ProfileContent />
        </Suspense>
      </main>
    </>
  );
}
