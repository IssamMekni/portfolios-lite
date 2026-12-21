import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { AppShell } from "@/components/app-shell/app-shell";
import * as profilesService from "@/features/profiles/profiles.service";

async function ProtectedDashboard({ children }: { children: ReactNode }) {
  await io();
  const result = await profilesService.getCurrentProfile();

  if (!result.ok) {
    if (result.error.code === "UNAUTHENTICATED") {
      redirect("/login?next=%2Fdashboard");
    }
    throw new Error(result.error.message);
  }
  if (!result.data.username) {
    redirect("/onboarding");
  }

  return <AppShell>{children}</AppShell>;
}

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <main
          aria-label="Loading dashboard"
          className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-muted"
          role="status"
        >
          Loading your workspace…
        </main>
      }
    >
      <ProtectedDashboard>{children}</ProtectedDashboard>
    </Suspense>
  );
}
