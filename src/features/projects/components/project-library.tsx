"use client";

import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  CodeXml,
  GripVertical,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { ActionResult } from "@/lib/result";
import { MAX_PROJECTS_PER_USER } from "../projects.constants";
import type { Project } from "../projects.schema";
import type { DeleteProjectResult, SaveProjectResult } from "../projects.types";
import { ProjectForm } from "./project-form";

type ProjectLibraryProps = {
  initialProjects: Project[];
  userId: string;
  saveAction: (value: unknown) => Promise<SaveProjectResult>;
  deleteAction: (value: unknown) => Promise<DeleteProjectResult>;
  reorderAction: (value: unknown) => Promise<ActionResult<void>>;
};

function reorderProjects(
  projects: Project[],
  sourceId: string,
  targetId: string,
) {
  const sourceIndex = projects.findIndex((project) => project.id === sourceId);
  const targetIndex = projects.findIndex((project) => project.id === targetId);
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) {
    return projects;
  }

  const reordered = [...projects];
  const [movedProject] = reordered.splice(sourceIndex, 1);
  if (!movedProject) {
    return projects;
  }
  reordered.splice(targetIndex, 0, movedProject);

  return reordered.map((project, position) => ({ ...project, position }));
}

export function ProjectLibrary({
  initialProjects,
  userId,
  saveAction,
  deleteAction,
  reorderAction,
}: ProjectLibraryProps) {
  const [projects, setProjects] = useState(initialProjects);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [draggedProjectId, setDraggedProjectId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function openCreateSheet() {
    setSelectedProject(null);
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSheetOpen(true);
  }

  function openEditSheet(project: Project) {
    setSelectedProject(project);
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSheetOpen(true);
  }

  function handleSaved(project: Project, imageCleanupWarning: boolean) {
    setProjects((current) => {
      const exists = current.some((item) => item.id === project.id);
      const next = exists
        ? current.map((item) => (item.id === project.id ? project : item))
        : [...current, project];

      return [...next].sort((a, b) => a.position - b.position);
    });
    setIsSheetOpen(false);
    setSelectedProject(null);
    setStatusMessage(
      imageCleanupWarning
        ? "Project saved, but its previous image could not be removed."
        : "Project saved.",
    );
    setErrorMessage(null);
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return;
    }

    setIsDeleting(true);
    setErrorMessage(null);
    try {
      const result = await deleteAction({ id: deleteTarget.id });
      if (!result.ok) {
        setErrorMessage(result.error.message);
        return;
      }

      setProjects((current) =>
        current.filter((project) => project.id !== deleteTarget.id),
      );
      setDeleteTarget(null);
      setStatusMessage(
        `${
          result.data.portfolioUsageCount > 0
            ? `Project deleted from ${result.data.portfolioUsageCount} ${
                result.data.portfolioUsageCount === 1
                  ? "portfolio"
                  : "portfolios"
              }.`
            : "Project deleted."
        }${
          result.data.imageCleanupWarning
            ? " Its image could not be removed."
            : ""
        }`,
      );
    } finally {
      setIsDeleting(false);
    }
  }

  async function persistOrder(nextProjects: Project[]) {
    if (isReordering) {
      return;
    }

    const previousProjects = projects;
    setProjects(nextProjects);
    setIsReordering(true);
    setErrorMessage(null);

    try {
      const result = await reorderAction({
        projectIds: nextProjects.map((project) => project.id),
      });
      if (!result.ok) {
        setProjects(previousProjects);
        setErrorMessage(result.error.message);
        return;
      }

      setStatusMessage("Project order saved.");
    } finally {
      setIsReordering(false);
    }
  }

  function moveProject(projectId: string, offset: -1 | 1) {
    const index = projects.findIndex((project) => project.id === projectId);
    const target = projects[index + offset];
    if (!target) {
      return;
    }

    void persistOrder(reorderProjects(projects, projectId, target.id));
  }

  function handleDrop(event: React.DragEvent<HTMLLIElement>, targetId: string) {
    event.preventDefault();
    const sourceId =
      event.dataTransfer.getData("text/plain") || draggedProjectId;
    setDraggedProjectId(null);
    if (sourceId) {
      void persistOrder(reorderProjects(projects, sourceId, targetId));
    }
  }

  return (
    <section aria-label="Project library" className="space-y-5">
      {errorMessage ? (
        <p
          className="rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}
      {statusMessage ? (
        <p aria-live="polite" className="text-sm text-ink-muted" role="status">
          {statusMessage}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-ink">
            Your projects
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {projects.length} of {MAX_PROJECTS_PER_USER} projects
          </p>
        </div>
        <Button
          disabled={projects.length >= MAX_PROJECTS_PER_USER}
          onClick={openCreateSheet}
          type="button"
        >
          <Plus aria-hidden="true" />
          Add project
        </Button>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface px-6 py-12 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-accent-soft text-accent">
            <CodeXml aria-hidden="true" className="size-6" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-ink">
            Your project library is empty
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">
            Add a project once and reuse it across your portfolios.
          </p>
          <Button className="mt-5" onClick={openCreateSheet} type="button">
            <Plus aria-hidden="true" />
            Add your first project
          </Button>
        </div>
      ) : (
        <ol
          aria-label="Projects, ordered for your portfolio"
          className="space-y-3"
        >
          {projects.map((project, index) => (
            <li
              className="flex min-w-0 flex-col gap-4 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:p-5"
              draggable={!isReordering}
              key={project.id}
              onDragEnd={() => setDraggedProjectId(null)}
              onDragOver={(event) => event.preventDefault()}
              onDragStart={(event) => {
                setDraggedProjectId(project.id);
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", project.id);
              }}
              onDrop={(event) => handleDrop(event, project.id)}
            >
              <span
                aria-hidden="true"
                className="hidden cursor-grab text-ink-subtle sm:block"
                title="Drag to reorder"
              >
                <GripVertical className="size-5" />
              </span>

              {project.imageUrl ? (
                <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-lg border border-line bg-canvas sm:w-24">
                  <Image
                    alt=""
                    className="object-cover"
                    fill
                    sizes="96px"
                    src={project.imageUrl}
                  />
                </div>
              ) : (
                <span
                  aria-label="No project image"
                  className="grid aspect-[16/10] w-full shrink-0 place-items-center rounded-lg border border-dashed border-line bg-canvas text-ink-subtle sm:w-24"
                  role="img"
                >
                  <ImageIcon aria-hidden="true" className="size-5" />
                </span>
              )}

              <div className="min-w-0 flex-1">
                <h3 className="break-words font-semibold text-ink">
                  {project.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm text-ink-muted">
                  {project.description || "No description"}
                </p>
                <p className="mt-1 text-xs text-ink-subtle">
                  Used in {project.usageCount}{" "}
                  {project.usageCount === 1 ? "portfolio" : "portfolios"}
                </p>
                {project.tags.length > 0 ? (
                  <p className="mt-2 truncate text-xs text-ink-subtle">
                    {project.tags.join(" · ")}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <Button
                  aria-label={`Move ${project.title} up`}
                  disabled={isReordering || index === 0}
                  onClick={() => moveProject(project.id, -1)}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button
                  aria-label={`Move ${project.title} down`}
                  disabled={isReordering || index === projects.length - 1}
                  onClick={() => moveProject(project.id, 1)}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button
                  onClick={() => openEditSheet(project)}
                  type="button"
                  variant="outline"
                >
                  <Pencil aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  onClick={() => setDeleteTarget(project)}
                  type="button"
                  variant="destructive"
                >
                  <Trash2 aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {projects.length >= MAX_PROJECTS_PER_USER ? (
        <p className="text-sm text-warn">
          You’ve reached the 30-project limit. Delete a project to add another.
        </p>
      ) : null}

      <Sheet onOpenChange={setIsSheetOpen} open={isSheetOpen}>
        <SheetContent className="w-full sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>
              {selectedProject ? "Edit project" : "Add a project"}
            </SheetTitle>
            <SheetDescription>
              Project details are shared across your portfolios.
            </SheetDescription>
          </SheetHeader>
          <ProjectForm
            initialProject={selectedProject}
            key={selectedProject?.id ?? "new"}
            onCancel={() => setIsSheetOpen(false)}
            onSaved={handleSaved}
            saveAction={saveAction}
            userId={userId}
          />
        </SheetContent>
      </Sheet>

      <Dialog
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setDeleteTarget(null);
          }
        }}
        open={deleteTarget !== null}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this project?</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? deleteTarget.usageCount > 0
                  ? `Deleting “${deleteTarget.title}” removes it from ${deleteTarget.usageCount} ${deleteTarget.usageCount === 1 ? "portfolio" : "portfolios"} and your library. This can’t be undone.`
                  : `Deleting “${deleteTarget.title}” removes it from your library. It isn’t used in any portfolios. This can’t be undone.`
                : "This project will be removed from your library."}
            </DialogDescription>
          </DialogHeader>
          {errorMessage ? (
            <p className="text-sm text-danger" role="alert">
              {errorMessage}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              disabled={isDeleting}
              onClick={() => setDeleteTarget(null)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              disabled={isDeleting}
              onClick={handleDelete}
              type="button"
              variant="destructive"
            >
              {isDeleting ? "Deleting…" : "Delete project"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
