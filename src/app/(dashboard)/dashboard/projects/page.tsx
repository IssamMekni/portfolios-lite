import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/app-shell/page-header";
import {
  deleteProjectAction,
  reorderProjectsAction,
  saveProjectAction,
} from "@/app/projects/actions";
import { ProjectLibrary } from "@/features/projects/components/project-library";
import * as authService from "@/features/auth/auth.service";
import * as projectsService from "@/features/projects/projects.service";

async function ProjectsContent() {
  await io();
  const currentUser = await authService.getCurrentUser();

  if (!currentUser.ok) {
    if (currentUser.error.code === "UNAUTHENTICATED") {
      redirect("/login?next=%2Fdashboard%2Fprojects");
    }
    throw new Error(currentUser.error.message);
  }

  const result = await projectsService.listProjects(
    currentUser.data.user.id,
  );
  if (!result.ok) {
    throw new Error(result.error.message);
  }

  return (
    <ProjectLibrary
      deleteAction={deleteProjectAction}
      initialProjects={result.data}
      reorderAction={reorderProjectsAction}
      saveAction={saveProjectAction}
      userId={currentUser.data.user.id}
    />
  );
}

export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        title="Projects"
        description="Keep the work you want to share in one library."
      />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <section
              aria-label="Loading projects"
              className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-muted"
              role="status"
            >
              Loading your projects…
            </section>
          }
        >
          <ProjectsContent />
        </Suspense>
      </main>
    </>
  );
}
