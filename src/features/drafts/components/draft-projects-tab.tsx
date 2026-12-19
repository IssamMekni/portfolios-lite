"use client";

import Image from "next/image";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Project } from "@/features/projects/projects.schema";
import type { SaveProjectResult } from "@/features/projects/projects.types";
import type { DraftProjectListResult } from "../drafts.types";
import { ProjectForm } from "@/features/projects/components/project-form";

type DraftProjectsTabProps = {
  attachedProjects: Project[];
  createAction: (value: unknown) => Promise<SaveProjectResult>;
  detachAction: (value: unknown) => Promise<DraftProjectListResult>;
  draftId: string;
  onAttachedProjectsChange: (projects: Project[]) => void;
  projectLibrary: Project[];
  reorderAction: (value: unknown) => Promise<DraftProjectListResult>;
  saveAction: (value: unknown) => Promise<SaveProjectResult>;
  attachAction: (value: unknown) => Promise<DraftProjectListResult>;
  userId: string;
};

function isNewProject(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    value.id === null
  );
}

export function DraftProjectsTab({
  attachedProjects: initialAttachedProjects,
  createAction,
  detachAction,
  draftId,
  onAttachedProjectsChange,
  projectLibrary: initialProjectLibrary,
  reorderAction,
  saveAction,
  attachAction,
  userId,
}: DraftProjectsTabProps) {
  const [attachedProjects, setAttachedProjects] = useState(
    initialAttachedProjects,
  );
  const [projectLibrary, setProjectLibrary] = useState(initialProjectLibrary);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [selectedLibraryId, setSelectedLibraryId] = useState("");
  const [isMutating, setIsMutating] = useState(false);
  const [draggedProjectId, setDraggedProjectId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const unattachedProjects = projectLibrary.filter(
    (project) => !attachedProjects.some((item) => item.id === project.id),
  );

  function updateAttachedProjects(projects: Project[]) {
    setAttachedProjects(projects);
    onAttachedProjectsChange(projects);
  }

  async function handleAttach() {
    if (!selectedLibraryId) {
      return;
    }

    setIsMutating(true);
    setErrorMessage(null);
    try {
      const result = await attachAction({
        draftId,
        projectId: selectedLibraryId,
      });
      if (!result.ok) {
        setErrorMessage(result.error.message);
        return;
      }

      updateAttachedProjects(result.data);
      setProjectLibrary((current) =>
        current.map((project) =>
          project.id === selectedLibraryId
            ? { ...project, usageCount: project.usageCount + 1 }
            : project,
        ),
      );
      setSelectedLibraryId("");
      setStatusMessage("Project added to this portfolio.");
    } catch {
      setErrorMessage("Couldn't add this project. Try again.");
    } finally {
      setIsMutating(false);
    }
  }

  async function handleDetach(project: Project) {
    setIsMutating(true);
    setErrorMessage(null);
    try {
      const result = await detachAction({
        draftId,
        projectId: project.id,
      });
      if (!result.ok) {
        setErrorMessage(result.error.message);
        return;
      }

      updateAttachedProjects(result.data);
      setProjectLibrary((current) =>
        current.map((item) =>
          item.id === project.id
            ? { ...item, usageCount: Math.max(0, item.usageCount - 1) }
            : item,
        ),
      );
      setStatusMessage(`${project.title} removed from this portfolio.`);
    } catch {
      setErrorMessage("Couldn't remove this project. Try again.");
    } finally {
      setIsMutating(false);
    }
  }

  async function persistOrder(nextProjects: Project[]) {
    const previousProjects = attachedProjects;
    if (isMutating) {
      return;
    }

    setIsMutating(true);
    setErrorMessage(null);
    updateAttachedProjects(nextProjects);
    try {
      const result = await reorderAction({
        draftId,
        projectIds: nextProjects.map((item) => item.id),
      });
      if (!result.ok) {
        updateAttachedProjects(previousProjects);
        setErrorMessage(result.error.message);
        return;
      }
      updateAttachedProjects(result.data);
      setStatusMessage("Portfolio project order saved.");
    } catch {
      updateAttachedProjects(previousProjects);
      setErrorMessage("Couldn't save the project order. Try again.");
    } finally {
      setIsMutating(false);
    }
  }

  function reorderProjects(sourceId: string, targetId: string) {
    const sourceIndex = attachedProjects.findIndex(
      (item) => item.id === sourceId,
    );
    const targetIndex = attachedProjects.findIndex(
      (item) => item.id === targetId,
    );
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) {
      return;
    }

    const nextProjects = [...attachedProjects];
    const [moved] = nextProjects.splice(sourceIndex, 1);
    if (!moved) {
      return;
    }
    nextProjects.splice(targetIndex, 0, moved);
    void persistOrder(nextProjects);
  }

  function moveProject(project: Project, offset: -1 | 1) {
    const index = attachedProjects.findIndex((item) => item.id === project.id);
    const target = attachedProjects[index + offset];
    if (target) {
      reorderProjects(project.id, target.id);
    }
  }

  function handleSaved(project: Project) {
    setProjectLibrary((current) => {
      const exists = current.some((item) => item.id === project.id);
      return exists
        ? current.map((item) => (item.id === project.id ? project : item))
        : [...current, project];
    });
    const exists = attachedProjects.some((item) => item.id === project.id);
    const next = exists
      ? attachedProjects.map((item) =>
          item.id === project.id ? project : item,
        )
      : [...attachedProjects, project];
    updateAttachedProjects(next);
    setStatusMessage(
      "Shared project saved. Changes appear in every portfolio using it.",
    );
    setErrorMessage(null);
    if (!selectedProject) {
      setIsSheetOpen(false);
    }
  }

  const formSaveAction = (value: unknown) =>
    isNewProject(value)
      ? createAction({ draftId, project: value })
      : saveAction({ draftId, project: value });

  return (
    <section aria-label="Portfolio projects" className="space-y-5 p-4">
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

      <div>
        <h2 className="text-base font-semibold text-ink">
          Projects in this portfolio
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Projects are shared across your portfolios. Editing one updates every
          portfolio that uses it.
        </p>
      </div>

      {attachedProjects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line p-6 text-center">
          <h3 className="font-medium text-ink">No projects added yet</h3>
          <p className="mt-1 text-sm text-ink-muted">
            Choose a saved project or create one for your library.
          </p>
        </div>
      ) : (
        <ol aria-label="Projects in this portfolio" className="space-y-3">
          {attachedProjects.map((project, index) => (
            <li
              className="flex items-center gap-3 rounded-lg border border-line p-3"
              draggable={!isMutating}
              key={project.id}
              onDragEnd={() => setDraggedProjectId(null)}
              onDragOver={(event) => event.preventDefault()}
              onDragStart={(event) => {
                setDraggedProjectId(project.id);
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", project.id);
              }}
              onDrop={(event) => {
                event.preventDefault();
                const sourceId =
                  event.dataTransfer.getData("text/plain") || draggedProjectId;
                setDraggedProjectId(null);
                if (sourceId) {
                  reorderProjects(sourceId, project.id);
                }
              }}
            >
              {project.imageUrl ? (
                <div className="relative size-14 shrink-0 overflow-hidden rounded-md bg-canvas">
                  <Image
                    alt=""
                    className="object-cover"
                    fill
                    sizes="56px"
                    src={project.imageUrl}
                  />
                </div>
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">
                  {project.title}
                </p>
                <p className="text-xs text-ink-muted">
                  Used in {project.usageCount}{" "}
                  {project.usageCount === 1 ? "portfolio" : "portfolios"}
                </p>
              </div>
              <Button
                aria-label={`Move ${project.title} up`}
                disabled={isMutating || index === 0}
                onClick={() => void moveProject(project, -1)}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <ArrowUp aria-hidden="true" />
              </Button>
              <Button
                aria-label={`Move ${project.title} down`}
                disabled={isMutating || index === attachedProjects.length - 1}
                onClick={() => void moveProject(project, 1)}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <ArrowDown aria-hidden="true" />
              </Button>
              <Button
                onClick={() => {
                  setSelectedProject(project);
                  setIsSheetOpen(true);
                }}
                size="icon-sm"
                type="button"
                variant="outline"
              >
                <Pencil aria-hidden="true" />
                <span className="sr-only">Edit {project.title}</span>
              </Button>
              <Button
                disabled={isMutating}
                onClick={() => void handleDetach(project)}
                size="icon-sm"
                type="button"
                variant="ghost"
              >
                <Trash2 aria-hidden="true" />
                <span className="sr-only">Remove {project.title}</span>
              </Button>
            </li>
          ))}
        </ol>
      )}

      {unattachedProjects.length > 0 ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="draft-project-picker">
            Choose a project from your library
          </label>
          <select
            className="min-h-10 flex-1 rounded-lg border border-line bg-surface px-3 text-sm text-ink"
            disabled={isMutating}
            id="draft-project-picker"
            onChange={(event) =>
              setSelectedLibraryId(event.currentTarget.value)
            }
            value={selectedLibraryId}
          >
            <option value="">Choose from your project library</option>
            {unattachedProjects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.title}
              </option>
            ))}
          </select>
          <Button
            disabled={isMutating || !selectedLibraryId}
            onClick={() => void handleAttach()}
            type="button"
            variant="outline"
          >
            Add selected project
          </Button>
        </div>
      ) : null}

      <Button
        onClick={() => {
          setSelectedProject(null);
          setIsSheetOpen(true);
        }}
        type="button"
      >
        <Plus aria-hidden="true" />
        Create and add project
      </Button>
      <p className="text-xs text-ink-subtle">
        {projectLibrary.length} projects in your shared library.
      </p>

      <Sheet
        onOpenChange={(open) => {
          setIsSheetOpen(open);
          if (!open) {
            setSelectedProject(null);
          }
        }}
        open={isSheetOpen}
      >
        <SheetContent className="w-full sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>
              {selectedProject ? "Edit shared project" : "Create a project"}
            </SheetTitle>
            <SheetDescription>
              {selectedProject
                ? `Changes save automatically and update every portfolio using this project. Used in ${selectedProject.usageCount} ${selectedProject.usageCount === 1 ? "portfolio" : "portfolios"}.`
                : "This project will be added to your library and this portfolio."}
            </SheetDescription>
          </SheetHeader>
          <ProjectForm
            autoSave={Boolean(selectedProject)}
            initialProject={selectedProject}
            key={selectedProject?.id ?? "new"}
            onCancel={() => setIsSheetOpen(false)}
            onSaved={(project) => handleSaved(project)}
            saveAction={formSaveAction}
            userId={userId}
          />
        </SheetContent>
      </Sheet>
    </section>
  );
}
