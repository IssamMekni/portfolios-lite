"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import * as projectImagesService from "../project-images.service";
import {
  projectInputSchema,
  type Project,
  type ProjectInput,
} from "../projects.schema";
import type { SaveProjectResult } from "../projects.types";

type ProjectFormProps = {
  autoSave?: boolean;
  initialProject: Project | null;
  userId: string;
  saveAction: (value: unknown) => Promise<SaveProjectResult>;
  onCancel: () => void;
  onSaved: (project: Project, imageCleanupWarning: boolean) => void;
};

function firstFieldErrors(
  errors: Record<string, string[] | undefined>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(errors).flatMap(([field, messages]) =>
      messages?.[0] ? [[field, messages[0]]] : [],
    ),
  );
}

function initialValues(project: Project | null): ProjectInput {
  return {
    title: project?.title ?? "",
    description: project?.description ?? "",
    liveUrl: project?.liveUrl ?? "",
    repoUrl: project?.repoUrl ?? "",
    imagePath: project?.imagePath ?? null,
    tags: project?.tags ?? [],
  };
}

function formSignature(
  values: ProjectInput,
  tagsText: string,
  selectedFile: File | null,
) {
  return JSON.stringify([
    values,
    tagsText,
    selectedFile?.name ?? null,
    selectedFile?.size ?? null,
    selectedFile?.lastModified ?? null,
  ]);
}

export function ProjectForm({
  initialProject,
  userId,
  saveAction,
  onCancel,
  onSaved,
  autoSave = false,
}: ProjectFormProps) {
  const [values, setValues] = useState(() => initialValues(initialProject));
  const [tagsText, setTagsText] = useState(
    () => initialProject?.tags.join(", ") ?? "",
  );
  const [imageUrl, setImageUrl] = useState(
    () => initialProject?.imageUrl ?? null,
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, startSaving] = useTransition();
  const [autoSaveStatus, setAutoSaveStatus] = useState<
    "saved" | "dirty" | "saving" | "error"
  >("saved");
  const savedSignatureRef = useRef(
    formSignature(
      initialValues(initialProject),
      initialProject?.tags.join(", ") ?? "",
      null,
    ),
  );
  const failedSignatureRef = useRef<string | null>(null);
  const currentSignature = formSignature(values, tagsText, selectedFile);

  function updateField<Key extends keyof ProjectInput>(
    key: Key,
    value: ProjectInput[Key],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: "" }));
    failedSignatureRef.current = null;
    if (autoSave) {
      setAutoSaveStatus("dirty");
    }
  }

  function handleFileChange(file: File | null) {
    setImageError(null);
    setSelectedFile(null);
    if (!file) {
      return;
    }

    const result = projectImagesService.validateProjectImageFile(file);
    if (!result.ok) {
      setImageError(result.error.message);
      return;
    }

    setSelectedFile(file);
    failedSignatureRef.current = null;
    if (autoSave) {
      setAutoSaveStatus("dirty");
    }
  }

  function saveProject() {
    setFormError(null);
    const signatureAtSubmit = currentSignature;

    const parsed = projectInputSchema.safeParse({
      ...values,
      tags: tagsText
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    });
    if (!parsed.success) {
      setFieldErrors(firstFieldErrors(parsed.error.flatten().fieldErrors));
      if (autoSave) {
        failedSignatureRef.current = signatureAtSubmit;
        setAutoSaveStatus("error");
      }
      return;
    }

    startSaving(async () => {
      if (autoSave) {
        setAutoSaveStatus("saving");
      }
      setIsUploading(Boolean(selectedFile));
      let uploadedPath: string | null = null;

      try {
        let imagePath = parsed.data.imagePath;

        if (selectedFile) {
          const upload = await projectImagesService.uploadProjectImage(
            selectedFile,
            userId,
          );
          if (!upload.ok) {
            setImageError(upload.error.message);
            failedSignatureRef.current = signatureAtSubmit;
            if (autoSave) {
              setAutoSaveStatus("error");
            }
            return;
          }

          imagePath = upload.data.imagePath;
          uploadedPath = imagePath;
        }

        const result = await saveAction({
          ...parsed.data,
          id: initialProject?.id ?? null,
          imagePath,
        });
        if (!result.ok) {
          setFormError(result.error.message);
          setFieldErrors(result.error.fieldErrors ?? {});
          failedSignatureRef.current = signatureAtSubmit;
          if (autoSave) {
            setAutoSaveStatus("error");
          }

          if (uploadedPath) {
            const cleanup =
              await projectImagesService.removeProjectImage(uploadedPath);
            if (!cleanup.ok) {
              setImageError(
                "The uploaded image couldn't be removed. Try saving again or remove it later.",
              );
            }
          }
          return;
        }

        const savedValues = {
          ...parsed.data,
          imagePath: result.data.project.imagePath,
        };
        const savedTagsText = result.data.project.tags.join(", ");
        setValues(savedValues);
        setTagsText(savedTagsText);
        setImageUrl(result.data.project.imageUrl);
        setSelectedFile(null);
        savedSignatureRef.current = formSignature(
          savedValues,
          savedTagsText,
          null,
        );
        failedSignatureRef.current = null;
        if (autoSave) {
          setAutoSaveStatus("saved");
        }
        onSaved(result.data.project, result.data.imageCleanupWarning);
      } catch {
        failedSignatureRef.current = signatureAtSubmit;
        if (autoSave) {
          setAutoSaveStatus("error");
        }
        setFormError("Couldn't save this project. Try again.");
      } finally {
        setIsUploading(false);
      }
    });
  }

  const saveProjectRef = useRef(saveProject);

  const isPending = isSaving || isUploading;
  function flushAutoSave() {
    const hasUnsavedChanges =
      autoSave &&
      initialProject &&
      currentSignature !== savedSignatureRef.current &&
      currentSignature !== failedSignatureRef.current;
    if (hasUnsavedChanges && !isPending) {
      saveProjectRef.current();
    }
    return Boolean(hasUnsavedChanges);
  }

  useEffect(() => {
    saveProjectRef.current = saveProject;
  });

  useEffect(() => {
    if (
      !autoSave ||
      !initialProject ||
      currentSignature === savedSignatureRef.current ||
      currentSignature === failedSignatureRef.current ||
      isPending
    ) {
      return;
    }

    const timeout = setTimeout(() => {
      saveProjectRef.current();
    }, 700);
    return () => clearTimeout(timeout);
  }, [autoSave, currentSignature, initialProject, isPending]);

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onBlur={(event) => {
        if (
          event.relatedTarget instanceof Node &&
          event.currentTarget.contains(event.relatedTarget)
        ) {
          return;
        }
        flushAutoSave();
      }}
      onSubmit={(event) => {
        event.preventDefault();
        saveProject();
      }}
    >
      <fieldset className="contents" disabled={isPending}>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-6">
          <div className="space-y-2">
            <Label htmlFor="project-title">Title</Label>
            <Input
              aria-invalid={Boolean(fieldErrors.title)}
              autoFocus
              id="project-title"
              maxLength={80}
              onChange={(event) =>
                updateField("title", event.currentTarget.value)
              }
              required
              value={values.title}
            />
            {fieldErrors.title ? (
              <p className="text-sm text-danger">{fieldErrors.title}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="project-description">Description</Label>
            <Textarea
              aria-invalid={Boolean(fieldErrors.description)}
              id="project-description"
              maxLength={500}
              onChange={(event) =>
                updateField("description", event.currentTarget.value)
              }
              rows={5}
              value={values.description}
            />
            <p className="text-right text-xs text-ink-subtle">
              {values.description.length}/500
            </p>
            {fieldErrors.description ? (
              <p className="text-sm text-danger">{fieldErrors.description}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="project-live-url">Live URL</Label>
            <Input
              aria-invalid={Boolean(fieldErrors.liveUrl)}
              autoComplete="url"
              id="project-live-url"
              onChange={(event) =>
                updateField("liveUrl", event.currentTarget.value)
              }
              placeholder="https://example.com"
              type="text"
              value={values.liveUrl}
            />
            {fieldErrors.liveUrl ? (
              <p className="text-sm text-danger">{fieldErrors.liveUrl}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="project-repo-url">Repository URL</Label>
            <Input
              aria-invalid={Boolean(fieldErrors.repoUrl)}
              autoComplete="url"
              id="project-repo-url"
              onChange={(event) =>
                updateField("repoUrl", event.currentTarget.value)
              }
              placeholder="https://github.com/you/project"
              type="text"
              value={values.repoUrl}
            />
            {fieldErrors.repoUrl ? (
              <p className="text-sm text-danger">{fieldErrors.repoUrl}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="project-tags">Tags</Label>
            <Input
              aria-invalid={Boolean(fieldErrors.tags)}
              id="project-tags"
              maxLength={179}
              onChange={(event) => {
                setTagsText(event.currentTarget.value);
                setFieldErrors((current) => ({ ...current, tags: "" }));
              }}
              placeholder="Next.js, Accessibility, Open source"
              value={tagsText}
            />
            <p className="text-xs text-ink-subtle">
              Separate up to 6 tags with commas. Each tag can be 24 characters.
            </p>
            {fieldErrors.tags ? (
              <p className="text-sm text-danger">{fieldErrors.tags}</p>
            ) : null}
          </div>

          <div className="space-y-3">
            <Label htmlFor="project-image">Project image</Label>
            {imageUrl ? (
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-line bg-canvas">
                <Image
                  alt=""
                  className="object-cover"
                  fill
                  sizes="(max-width: 640px) 100vw, 480px"
                  src={imageUrl}
                />
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-line bg-canvas p-4 text-sm text-ink-muted">
                No image selected. Templates will show a generated pattern.
              </p>
            )}
            <Input
              accept="image/jpeg,image/png,image/webp"
              aria-invalid={Boolean(imageError)}
              id="project-image"
              onChange={(event) =>
                handleFileChange(event.currentTarget.files?.[0] ?? null)
              }
              type="file"
            />
            <p className="text-xs text-ink-subtle">
              JPEG, PNG, or WebP. Maximum file size: 2 MB.
            </p>
            {selectedFile ? (
              <p className="text-sm text-ink-muted">
                {selectedFile.name} will upload when you save.
              </p>
            ) : null}
            {imageUrl ? (
              <Button
                onClick={() => {
                  setSelectedFile(null);
                  setImageUrl(null);
                  updateField("imagePath", null);
                }}
                type="button"
                variant="outline"
              >
                Remove image
              </Button>
            ) : null}
            {isUploading ? (
              <div className="space-y-2">
                <progress
                  aria-label="Uploading project image"
                  className="h-2 w-full"
                />
                <p className="text-sm text-ink-muted" role="status">
                  Uploading image…
                </p>
              </div>
            ) : null}
            {imageError ? (
              <p className="text-sm text-danger" role="alert">
                {imageError}
              </p>
            ) : null}
          </div>

          {formError ? (
            <p className="text-sm text-danger" role="alert">
              {formError}
            </p>
          ) : null}
        </div>
      </fieldset>

      <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-line bg-surface p-4 sm:flex-row sm:justify-end">
        <Button
          disabled={isPending}
          onClick={() => {
            if (flushAutoSave()) {
              return;
            }
            onCancel();
          }}
          type="button"
          variant="outline"
        >
          Cancel
        </Button>
        {autoSave && initialProject ? (
          <div className="flex items-center gap-3">
            <p
              aria-live="polite"
              className={`text-sm ${
                autoSaveStatus === "error" ? "text-danger" : "text-ink-muted"
              }`}
              role={autoSaveStatus === "error" ? "alert" : "status"}
            >
              {autoSaveStatus === "saving"
                ? "Saving…"
                : autoSaveStatus === "dirty"
                  ? "Unsaved changes"
                  : autoSaveStatus === "error"
                    ? "Couldn’t save"
                    : "All changes saved"}
            </p>
            {autoSaveStatus === "error" ? (
              <Button disabled={isPending} type="submit" variant="outline">
                Retry
              </Button>
            ) : null}
          </div>
        ) : (
          <Button disabled={isPending} type="submit">
            {isUploading
              ? "Uploading…"
              : isSaving
                ? "Saving…"
                : initialProject
                  ? "Save changes"
                  : "Create project"}
          </Button>
        )}
      </div>
    </form>
  );
}
