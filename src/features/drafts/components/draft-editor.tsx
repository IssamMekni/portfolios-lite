"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { GeneralInfo } from "@/features/profiles/profiles.schema";
import type { Project } from "@/features/projects/projects.schema";
import type { SaveProjectResult } from "@/features/projects/projects.types";
import type {
  DraftCopyResult,
  DraftProjectListResult,
  DraftResult,
  DraftSaveResult,
  DraftTemplateSaveResult,
} from "../drafts.types";
import type { Draft, TemplateId } from "../drafts.schema";
import { toDraftPreviewData } from "../preview-message.schema";
import { DraftContentForm } from "./draft-content-form";
import { DraftPreviewFrame } from "./draft-preview-frame";
import * as avatarsService from "../avatars.service";
import { DraftProjectsTab } from "./draft-projects-tab";
import { DraftTemplateTab } from "./draft-template-tab";
import { PublishControls } from "@/features/publishing/components/publish-controls";
import type { PublishReadiness, PublishedPortfolio, PublishingStatus } from "@/features/publishing/publishing.schema";
import type { ActionResult } from "@/lib/result";

type SaveAction = (value: unknown) => Promise<DraftSaveResult>;
type CopyAction = (value: unknown) => Promise<DraftCopyResult>;
type RenameAction = (value: unknown) => Promise<DraftResult>;
type SaveTemplateAction = (value: unknown) => Promise<DraftTemplateSaveResult>;

type DraftEditorProps = {
  avatarUrl: string | null;
  attachProjectAction: (value: unknown) => Promise<DraftProjectListResult>;
  copyAction: CopyAction;
  createProjectAction: (value: unknown) => Promise<SaveProjectResult>;
  detachProjectAction: (value: unknown) => Promise<DraftProjectListResult>;
  draft: Draft;
  attachedProjects: Project[];
  projectLibrary: Project[];
  reorderProjectsAction: (value: unknown) => Promise<DraftProjectListResult>;
  renameAction: RenameAction;
  saveProjectAction: (value: unknown) => Promise<SaveProjectResult>;
  saveTemplateAction: SaveTemplateAction;
  saveAction: SaveAction;
  publishReadiness: PublishReadiness;
  publishingStatus: PublishingStatus;
  getPublishReadinessAction: (value: unknown) => Promise<ActionResult<PublishReadiness>>;
  getPublishingStatusAction: (value: unknown) => Promise<ActionResult<PublishingStatus>>;
  publishDraftAction: (value: unknown) => Promise<ActionResult<PublishedPortfolio>>;
  unpublishAction: () => Promise<ActionResult<{ username: string | null; removed: boolean }>>;
  siteUrl: string;
};

type SaveStatus = "idle" | "dirty" | "saving" | "saved" | "error" | "conflict";
type MobileView = "edit" | "preview";

function isConflict(result: DraftSaveResult | DraftCopyResult) {
  return !result.ok && result.error.code === "CONFLICT";
}

export function DraftEditor({
  avatarUrl: initialAvatarUrl,
  attachProjectAction,
  copyAction,
  createProjectAction,
  detachProjectAction,
  draft,
  attachedProjects,
  projectLibrary,
  reorderProjectsAction,
  renameAction,
  saveProjectAction,
  saveTemplateAction,
  saveAction,
  publishReadiness,
  publishingStatus,
  getPublishReadinessAction,
  getPublishingStatusAction,
  publishDraftAction,
  unpublishAction,
  siteUrl,
}: DraftEditorProps) {
  const [general, setGeneral] = useState(draft.general);
  const [draftProjects, setDraftProjects] = useState(attachedProjects);
  const [templateId, setTemplateId] = useState(draft.templateId);
  const [templateOptions, setTemplateOptions] = useState(draft.templateOptions);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [savedRevision, setSavedRevision] = useState(0);
  const [revision, setRevision] = useState(0);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [mobileView, setMobileView] = useState<MobileView>("edit");
  const [editorTab, setEditorTab] = useState<
    "content" | "projects" | "template"
  >("content");
  const [copyDialogOpen, setCopyDialogOpen] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [portfolioName, setPortfolioName] = useState(draft.name);
  const [nameInput, setNameInput] = useState(draft.name);
  const [isEditingName, setIsEditingName] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const generalRef = useRef(general);
  const updatedAtRef = useRef(draft.updatedAt);
  const revisionRef = useRef(0);
  const savedRevisionRef = useRef(0);
  const statusRef = useRef<SaveStatus>("idle");
  const savingRef = useRef(false);
  const savePromiseRef = useRef<Promise<void> | null>(null);
  const nameDirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setStatus = useCallback((status: SaveStatus) => {
    statusRef.current = status;
    setSaveStatus(status);
  }, []);

  const saveNow = useCallback(async () => {
    if (
      savingRef.current ||
      statusRef.current === "conflict" ||
      revisionRef.current <= savedRevisionRef.current
    ) {
      return;
    }

    const savingRevision = revisionRef.current;
    savingRef.current = true;
    setStatus("saving");
    setSaveError(null);
    try {
      const result = await saveAction({
        id: draft.id,
        expectedUpdatedAt: updatedAtRef.current,
        general: generalRef.current,
      });

      if (!result.ok) {
        setFieldErrors(result.error.fieldErrors ?? {});
        setSaveError(result.error.message);
        setStatus(isConflict(result) ? "conflict" : "error");
        return;
      }

      updatedAtRef.current = result.data.updatedAt;
      savedRevisionRef.current = savingRevision;
      setSavedRevision(savingRevision);
      setFieldErrors({});
      setStatus(revisionRef.current > savingRevision ? "dirty" : "saved");
    } catch {
      setSaveError("Couldn't save. Try again.");
      setStatus("error");
    } finally {
      savingRef.current = false;
    }
  }, [draft.id, saveAction, setStatus]);

  const runSave = useCallback(async () => {
    if (savePromiseRef.current) {
      await savePromiseRef.current;
      return;
    }

    const operation = saveNow();
    savePromiseRef.current = operation;
    try {
      await operation;
    } finally {
      if (savePromiseRef.current === operation) {
        savePromiseRef.current = null;
      }
    }
  }, [saveNow]);

  const flushSave = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    void runSave();
  }, [runSave]);

  const flushSaveAndWait = useCallback(async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    while (
      revisionRef.current > savedRevisionRef.current &&
      statusRef.current !== "error" &&
      statusRef.current !== "conflict"
    ) {
      await runSave();
    }

    return statusRef.current !== "error" && statusRef.current !== "conflict";
  }, [runSave]);

  const persistTemplateSelection = useCallback(
    async (nextTemplateId: TemplateId, nextOptions: Record<string, string>) => {
      const result = await saveTemplateAction({
        id: draft.id,
        expectedUpdatedAt: updatedAtRef.current,
        templateId: nextTemplateId,
        templateOptions: nextOptions,
      });
      if (result.ok) {
        updatedAtRef.current = result.data.updatedAt;
      } else if (result.error.code === "CONFLICT") {
        setSaveError(result.error.message);
        setStatus("conflict");
      }
      return result;
    },
    [draft.id, saveTemplateAction, setStatus],
  );

  useEffect(() => {
    if (
      revision <= savedRevision ||
      saveStatus === "error" ||
      saveStatus === "conflict"
    ) {
      return;
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void runSave();
    }, 800);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [revision, runSave, saveStatus, savedRevision]);

  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    function hasUnsavedChanges() {
      return (
        revisionRef.current > savedRevisionRef.current ||
        savingRef.current ||
        statusRef.current === "error" ||
        statusRef.current === "conflict" ||
        nameDirtyRef.current
      );
    }

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (!hasUnsavedChanges()) {
        return;
      }
      event.preventDefault();
      event.returnValue = "";
    }

    function handleInternalNavigation(event: MouseEvent) {
      if (!hasUnsavedChanges() || !(event.target instanceof Element)) {
        return;
      }
      const anchor = event.target.closest("a");
      if (
        !anchor ||
        anchor.target === "_blank" ||
        anchor.origin !== window.location.origin ||
        anchor.href === window.location.href
      ) {
        return;
      }
      if (!window.confirm("You have unsaved changes. Leave this page?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleInternalNavigation, true);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleInternalNavigation, true);
    };
  }, []);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        flushSave();
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [flushSave]);

  function updateGeneral(next: GeneralInfo) {
    generalRef.current = next;
    revisionRef.current += 1;
    setGeneral(next);
    setRevision(revisionRef.current);
    setStatus("dirty");
    setSaveError(null);
    setFieldErrors({});
  }

  function updateAvatar(path: string | null, url: string | null) {
    setAvatarUrl(url);
    updateGeneral({ ...generalRef.current, avatarPath: path });
  }

  function updateTemplatePreview(selection: {
    templateId: TemplateId;
    options: Record<string, string>;
  }) {
    setTemplateId(selection.templateId);
    setTemplateOptions(selection.options);
  }

  async function openTemplateTab() {
    if (await flushSaveAndWait()) {
      setEditorTab("template");
    }
  }

  function applySavedGeneral(next: GeneralInfo, nextUpdatedAt: string) {
    const nextRevision = revisionRef.current + 1;
    generalRef.current = next;
    updatedAtRef.current = nextUpdatedAt;
    revisionRef.current = nextRevision;
    savedRevisionRef.current = nextRevision;
    setGeneral(next);
    setRevision(nextRevision);
    setSavedRevision(nextRevision);
    setAvatarUrl(
      next.avatarPath
        ? avatarsService.getAvatarPublicUrl(next.avatarPath)
        : null,
    );
    setFieldErrors({});
    setSaveError(null);
    setStatus("saved");
  }

  async function handleCopyFromProfile() {
    setIsCopying(true);
    setCopyError(null);
    setStatus("saving");
    try {
      const result = await copyAction({
        id: draft.id,
        expectedUpdatedAt: updatedAtRef.current,
      });
      if (!result.ok) {
        setCopyError(result.error.message);
        setSaveError(result.error.message);
        setStatus(isConflict(result) ? "conflict" : "error");
        return;
      }

      applySavedGeneral(result.data.general, result.data.updatedAt);
      setCopyDialogOpen(false);
    } catch {
      setCopyError("Couldn't copy your main profile. Try again.");
      setSaveError("Couldn't copy your main profile. Try again.");
      setStatus("error");
    } finally {
      setIsCopying(false);
    }
  }

  async function handleRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsRenaming(true);
    setNameError(null);
    try {
      const result = await renameAction({ id: draft.id, name: nameInput });
      if (!result.ok) {
        setNameError(result.error.message);
        return;
      }

      setPortfolioName(result.data.name);
      setNameInput(result.data.name);
      updatedAtRef.current = result.data.updatedAt;
      nameDirtyRef.current = false;
      setIsEditingName(false);
    } catch {
      setNameError("Couldn't rename this portfolio. Try again.");
    } finally {
      setIsRenaming(false);
    }
  }

  function handleNameChange(value: string) {
    setNameInput(value);
    nameDirtyRef.current = value.trim() !== portfolioName;
    setNameError(null);
  }

  const previewData = toDraftPreviewData(general, avatarUrl, draftProjects);
  const hasConflictingChanges = saveStatus === "conflict";
  const canEditPortfolioName =
    (saveStatus === "idle" || saveStatus === "saved") &&
    revision <= savedRevision;
  const saveStatusText = {
    idle: "Saved",
    dirty: "Unsaved changes",
    saving: "Saving…",
    saved: "Saved",
    error: "Couldn’t save. Retry.",
    conflict: "Changed in another tab",
  }[saveStatus];

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-surface">
      <header className="flex min-h-14 flex-wrap items-center gap-3 border-b border-line px-3 py-2 sm:px-5">
        <Link
          className="text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          href="/dashboard/portfolios"
        >
          Back to portfolios
        </Link>
        <span aria-hidden="true" className="text-ink-subtle">
          /
        </span>
        {isEditingName ? (
          <form className="flex items-center gap-2" onSubmit={handleRename}>
            <Label className="sr-only" htmlFor="draft-portfolio-name">
              Portfolio name
            </Label>
            <Input
              autoFocus
              disabled={isRenaming || !canEditPortfolioName}
              id="draft-portfolio-name"
              maxLength={40}
              onChange={(event) => handleNameChange(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setNameInput(portfolioName);
                  nameDirtyRef.current = false;
                  setIsEditingName(false);
                }
              }}
              value={nameInput}
            />
            <Button
              disabled={isRenaming || !canEditPortfolioName}
              size="sm"
              type="submit"
            >
              {isRenaming ? "Saving…" : "Save name"}
            </Button>
          </form>
        ) : (
          <button
            aria-label="Edit portfolio name"
            className="max-w-56 truncate text-left text-sm font-semibold text-ink underline-offset-4 hover:underline"
            disabled={!canEditPortfolioName}
            onClick={() => setIsEditingName(true)}
            type="button"
          >
            {portfolioName}
          </button>
        )}
        {nameError ? (
          <span className="text-sm text-danger" role="alert">
            {nameError}
          </span>
        ) : null}
        <p
          aria-live="polite"
          className={`ml-auto text-sm ${
            saveStatus === "error" || hasConflictingChanges
              ? "text-danger"
              : "text-ink-muted"
          }`}
          role={
            saveStatus === "error" || hasConflictingChanges ? "alert" : "status"
          }
        >
          {saveStatusText}
        </p>
        {saveStatus === "error" ? (
          <Button onClick={flushSave} size="sm" type="button" variant="outline">
            Retry
          </Button>
        ) : null}
        {hasConflictingChanges ? (
          <Button
            onClick={() => {
              if (timerRef.current) {
                clearTimeout(timerRef.current);
                timerRef.current = null;
              }
              revisionRef.current = savedRevisionRef.current;
              nameDirtyRef.current = false;
              statusRef.current = "saved";
              window.location.reload();
            }}
            size="sm"
            type="button"
            variant="outline"
          >
            Reload
          </Button>
        ) : null}
        <a
          className="rounded-lg border border-line px-3 py-2 text-sm text-ink hover:bg-canvas"
          href={`/preview/${draft.id}`}
          rel="noopener noreferrer"
          target="_blank"
        >
          Open ↗
        </a>
        <PublishControls
          draftId={draft.id}
          draftName={portfolioName}
          getReadiness={getPublishReadinessAction}
          getStatus={getPublishingStatusAction}
          initialReadiness={publishReadiness}
          initialStatus={publishingStatus}
          publish={publishDraftAction}
          siteUrl={siteUrl}
          unpublish={unpublishAction}
        />
        <div className="flex w-full gap-1 border-t border-line pt-2 lg:hidden">
          <Button
            aria-pressed={mobileView === "edit"}
            className="flex-1"
            onClick={() => setMobileView("edit")}
            size="sm"
            type="button"
            variant={mobileView === "edit" ? "secondary" : "ghost"}
          >
            Edit
          </Button>
          <Button
            aria-pressed={mobileView === "preview"}
            className="flex-1"
            onClick={() => {
              flushSave();
              setMobileView("preview");
            }}
            size="sm"
            type="button"
            variant={mobileView === "preview" ? "secondary" : "ghost"}
          >
            Preview
          </Button>
        </div>
      </header>

      <main className="grid min-h-0 flex-1 lg:grid-cols-[440px_minmax(0,1fr)]">
        <section
          aria-label="Content editor"
          className={`min-h-[65vh] border-r border-line ${
            mobileView === "edit" ? "block" : "hidden"
          } lg:block`}
          onBlur={(event) => {
            if (
              event.relatedTarget instanceof Node &&
              event.currentTarget.contains(event.relatedTarget)
            ) {
              return;
            }
            flushSave();
          }}
        >
          <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-line px-4">
            <h1 className="text-sm font-semibold text-ink">Edit portfolio</h1>
            <div aria-label="Portfolio editor sections" className="flex gap-1">
              <Button
                aria-pressed={editorTab === "content"}
                onClick={() => setEditorTab("content")}
                size="sm"
                type="button"
                variant={editorTab === "content" ? "secondary" : "ghost"}
              >
                Content
              </Button>
              <Button
                aria-pressed={editorTab === "projects"}
                onClick={() => {
                  flushSave();
                  setEditorTab("projects");
                }}
                size="sm"
                type="button"
                variant={editorTab === "projects" ? "secondary" : "ghost"}
              >
                Projects ({draftProjects.length})
              </Button>
              <Button
                aria-pressed={editorTab === "template"}
                onClick={() => void openTemplateTab()}
                size="sm"
                type="button"
                variant={editorTab === "template" ? "secondary" : "ghost"}
              >
                Template
              </Button>
            </div>
          </div>
          {editorTab === "content" ? (
            <>
              <div className="flex justify-end px-4 pt-3">
                <Button
                  disabled={
                    saveStatus === "saving" ||
                    hasConflictingChanges ||
                    revision > savedRevision
                  }
                  onClick={() => {
                    setCopyError(null);
                    setCopyDialogOpen(true);
                  }}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  Copy from main profile…
                </Button>
              </div>
              {saveError ? (
                <p className="mx-4 mt-4 rounded-lg bg-danger/10 p-3 text-sm text-danger">
                  {saveError}
                </p>
              ) : null}
              <DraftContentForm
                avatarUrl={avatarUrl}
                disabled={hasConflictingChanges}
                fieldErrors={fieldErrors}
                general={general}
                onAvatarChange={updateAvatar}
                onChange={updateGeneral}
                onFlush={flushSave}
                userId={draft.userId}
              />
            </>
          ) : editorTab === "projects" ? (
            <DraftProjectsTab
              attachAction={attachProjectAction}
              attachedProjects={draftProjects}
              createAction={createProjectAction}
              detachAction={detachProjectAction}
              draftId={draft.id}
              onAttachedProjectsChange={setDraftProjects}
              projectLibrary={projectLibrary}
              reorderAction={reorderProjectsAction}
              saveAction={saveProjectAction}
              userId={draft.userId}
            />
          ) : (
            <DraftTemplateTab
              data={previewData}
              onPreviewChange={updateTemplatePreview}
              onSaved={(updatedAt) => {
                updatedAtRef.current = updatedAt;
              }}
              options={templateOptions}
              saveAction={persistTemplateSelection}
              templateId={templateId}
            />
          )}
        </section>

        <div
          className={`min-h-[65vh] ${
            mobileView === "preview" ? "flex" : "hidden"
          } lg:flex`}
        >
          <DraftPreviewFrame
            data={previewData}
            draftId={draft.id}
            options={templateOptions}
            templateId={templateId}
          />
        </div>
      </main>

      <Dialog
        onOpenChange={(open) => {
          if (!open && !isCopying) {
            setCopyDialogOpen(false);
          }
        }}
        open={copyDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy from main profile?</DialogTitle>
            <DialogDescription>
              This replaces the content below with your current main profile
              information. It won’t change your other portfolios.
            </DialogDescription>
          </DialogHeader>
          {copyError ? (
            <p className="text-sm text-danger" role="alert">
              {copyError}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              disabled={isCopying}
              onClick={() => setCopyDialogOpen(false)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              disabled={isCopying || hasConflictingChanges}
              onClick={() => void handleCopyFromProfile()}
              type="button"
            >
              {isCopying ? "Copying…" : "Replace content"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
