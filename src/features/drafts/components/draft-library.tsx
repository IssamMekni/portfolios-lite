"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Copy, FilePlus2, Pencil, Trash2 } from "lucide-react";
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
import { MAX_DRAFTS_PER_USER } from "../drafts.constants";
import {
  createDraftSchema,
  duplicateDraftSchema,
  renameDraftSchema,
  type Draft,
  type TemplateId,
} from "../drafts.schema";
import type { DeleteDraftResult, DraftResult } from "../drafts.types";
import { templates } from "@/features/templates/registry";

type DraftLibraryProps = {
  initialDrafts: Draft[];
  createAction: (value: unknown) => Promise<DraftResult>;
  renameAction: (value: unknown) => Promise<DraftResult>;
  duplicateAction: (value: unknown) => Promise<DraftResult>;
  deleteAction: (value: unknown) => Promise<DeleteDraftResult>;
  liveDraftId?: string | null;
};

function firstIssue(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? "Check your entry and try again.";
}

function sortDrafts(drafts: Draft[]) {
  return [...drafts].sort(
    (a, b) =>
      b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id),
  );
}

export function DraftLibrary({
  initialDrafts,
  createAction,
  renameAction,
  duplicateAction,
  deleteAction,
  liveDraftId = null,
}: DraftLibraryProps) {
  const router = useRouter();
  const [drafts, setDrafts] = useState(() => sortDrafts(initialDrafts));
  const [isPending, startTransition] = useTransition();
  const [createOpen, setCreateOpen] = useState(false);
  const [createStep, setCreateStep] = useState<"template" | "name">("template");
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId | null>(
    null,
  );
  const [newName, setNewName] = useState("");
  const [renameTarget, setRenameTarget] = useState<Draft | null>(null);
  const [renameName, setRenameName] = useState("");
  const [duplicateTarget, setDuplicateTarget] = useState<Draft | null>(null);
  const [duplicateName, setDuplicateName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Draft | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  function closeCreate() {
    setCreateOpen(false);
    setCreateStep("template");
    setSelectedTemplate(null);
    setNewName("");
    setActionError(null);
  }

  function updateDraft(updated: Draft) {
    setDrafts((current) =>
      sortDrafts(
        current.some((draft) => draft.id === updated.id)
          ? current.map((draft) => (draft.id === updated.id ? updated : draft))
          : [...current, updated],
      ),
    );
  }

  function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = createDraftSchema.safeParse({
      name: newName,
      templateId: selectedTemplate,
    });
    if (!parsed.success) {
      setActionError(firstIssue(parsed.error));
      return;
    }

    setActionError(null);
    startTransition(async () => {
      const result = await createAction(parsed.data);
      if (!result.ok) {
        setActionError(result.error.message);
        return;
      }

      closeCreate();
      router.push(`/dashboard/portfolios/${result.data.id}/edit`);
    });
  }

  function openRename(draft: Draft) {
    setActionError(null);
    setRenameTarget(draft);
    setRenameName(draft.name);
  }

  function handleRename(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!renameTarget) {
      return;
    }

    const parsed = renameDraftSchema.safeParse({
      id: renameTarget.id,
      name: renameName,
    });
    if (!parsed.success) {
      setActionError(firstIssue(parsed.error));
      return;
    }

    setActionError(null);
    startTransition(async () => {
      const result = await renameAction(parsed.data);
      if (!result.ok) {
        setActionError(result.error.message);
        return;
      }

      updateDraft(result.data);
      setRenameTarget(null);
      setStatusMessage("Portfolio renamed.");
    });
  }

  function openDuplicate(draft: Draft) {
    setActionError(null);
    setDuplicateTarget(draft);
    setDuplicateName(`Copy of ${draft.name}`.slice(0, 40));
  }

  function handleDuplicate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!duplicateTarget) {
      return;
    }

    const parsed = duplicateDraftSchema.safeParse({
      id: duplicateTarget.id,
      name: duplicateName,
    });
    if (!parsed.success) {
      setActionError(firstIssue(parsed.error));
      return;
    }

    setActionError(null);
    startTransition(async () => {
      const result = await duplicateAction(parsed.data);
      if (!result.ok) {
        setActionError(result.error.message);
        return;
      }

      updateDraft(result.data);
      setDuplicateTarget(null);
      setStatusMessage("Portfolio duplicated.");
    });
  }

  function handleDelete() {
    if (!deleteTarget) {
      return;
    }

    setActionError(null);
    startTransition(async () => {
      const result = await deleteAction({ id: deleteTarget.id });
      if (!result.ok) {
        setActionError(result.error.message);
        return;
      }

      setDrafts((current) =>
        current.filter((draft) => draft.id !== deleteTarget.id),
      );
      setDeleteTarget(null);
      setStatusMessage("Portfolio deleted.");
    });
  }

  const atLimit = drafts.length >= MAX_DRAFTS_PER_USER;

  return (
    <section aria-label="Portfolio library" className="space-y-5">
      {statusMessage ? (
        <p aria-live="polite" className="text-sm text-ink-muted" role="status">
          {statusMessage}
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-ink">
            Your portfolios
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {drafts.length} of {MAX_DRAFTS_PER_USER} portfolios
          </p>
        </div>
        <Button
          disabled={atLimit}
          onClick={() => {
            setActionError(null);
            setCreateOpen(true);
          }}
          type="button"
        >
          <FilePlus2 aria-hidden="true" />
          New portfolio
        </Button>
      </div>

      {drafts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-surface px-6 py-12 text-center">
          <h3 className="text-base font-semibold text-ink">
            Your portfolio library is empty
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-muted">
            Choose a template and create a version of your portfolio.
          </p>
          <Button
            className="mt-5"
            onClick={() => setCreateOpen(true)}
            type="button"
          >
            <FilePlus2 aria-hidden="true" />
            Create your first portfolio
          </Button>
        </div>
      ) : (
        <ol aria-label="Your portfolios" className="space-y-3">
          {drafts.map((draft) => {
            const templateName =
              templates.find((template) => template.id === draft.templateId)
                ?.name ?? draft.templateId;

            return (
              <li
                className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:p-5"
                key={draft.id}
              >
                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-semibold text-ink">
                    <Link
                      className="underline-offset-4 hover:underline"
                      href={`/dashboard/portfolios/${draft.id}/edit`}
                    >
                      {draft.name}
                    </Link>
                  </h3>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
                    {templateName} template
                    {liveDraftId === draft.id ? (
                      <span className="rounded-full bg-live-soft px-2 py-0.5 text-xs font-medium text-live">Live</span>
                    ) : (
                      <span className="rounded-full bg-canvas px-2 py-0.5 text-xs">Not published</span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-ink-subtle">
                    Updated{" "}
                    {new Date(draft.updatedAt).toLocaleDateString("en-US", {
                      timeZone: "UTC",
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => openRename(draft)}
                    type="button"
                    variant="outline"
                  >
                    <Pencil aria-hidden="true" />
                    Rename
                  </Button>
                  <Button
                    disabled={atLimit}
                    onClick={() => openDuplicate(draft)}
                    type="button"
                    variant="outline"
                  >
                    <Copy aria-hidden="true" />
                    Duplicate
                  </Button>
                  <Button
                    onClick={() => {
                      setActionError(null);
                      setDeleteTarget(draft);
                    }}
                    type="button"
                    variant="destructive"
                  >
                    <Trash2 aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {atLimit ? (
        <p className="text-sm text-warn">
          You’ve reached the 5-portfolio limit. Delete a portfolio to create
          another.
        </p>
      ) : null}

      <Dialog
        onOpenChange={(open) => {
          if (!open && !isPending) {
            closeCreate();
          }
        }}
        open={createOpen}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {createStep === "template"
                ? "Choose a template"
                : "Name your portfolio"}
            </DialogTitle>
            <DialogDescription>
              {createStep === "template"
                ? "You can change the template later."
                : "Your main profile information will be copied into this portfolio."}
            </DialogDescription>
          </DialogHeader>
          {createStep === "template" ? (
            <div
              aria-label="Portfolio template"
              className="grid gap-3 sm:grid-cols-2"
              role="radiogroup"
            >
              {templates.map((template) => (
                <div
                  className={`rounded-lg border p-4 transition-colors ${
                    selectedTemplate === template.id
                      ? "border-accent bg-accent-soft"
                      : "border-line bg-surface"
                  }`}
                  key={template.id}
                >
                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      checked={selectedTemplate === template.id}
                      className="mt-1 size-4 accent-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      name="portfolio-template"
                      onChange={() => setSelectedTemplate(template.id)}
                      type="radio"
                      value={template.id}
                    />
                    <span>
                      <span className="block font-semibold text-ink">
                        {template.name}
                      </span>
                      <span className="mt-1 block text-sm leading-5 text-ink-muted">
                        {template.tagline}
                      </span>
                    </span>
                  </label>
                  <Link
                    className="mt-3 inline-block text-sm text-accent underline-offset-4 hover:underline"
                    href={`/preview/sample/${template.id}`}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Preview {template.name}
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <form className="space-y-4" onSubmit={handleCreate}>
              <div className="space-y-2">
                <Label htmlFor="new-portfolio-name">Portfolio name</Label>
                <Input
                  autoFocus
                  id="new-portfolio-name"
                  maxLength={40}
                  onChange={(event) => setNewName(event.currentTarget.value)}
                  required
                  value={newName}
                />
              </div>
              {actionError ? (
                <p className="text-sm text-danger" role="alert">
                  {actionError}
                </p>
              ) : null}
              <DialogFooter>
                <Button
                  disabled={isPending}
                  onClick={() => {
                    setActionError(null);
                    setCreateStep("template");
                  }}
                  type="button"
                  variant="outline"
                >
                  Back
                </Button>
                <Button disabled={isPending} type="submit">
                  {isPending ? "Creating…" : "Create portfolio"}
                </Button>
              </DialogFooter>
            </form>
          )}
          {createStep === "template" ? (
            <>
              {actionError ? (
                <p className="text-sm text-danger" role="alert">
                  {actionError}
                </p>
              ) : null}
              <DialogFooter>
                <Button
                  disabled={isPending}
                  onClick={closeCreate}
                  type="button"
                  variant="outline"
                >
                  Cancel
                </Button>
                <Button
                  disabled={!selectedTemplate || isPending}
                  onClick={() => {
                    setActionError(null);
                    setCreateStep("name");
                  }}
                  type="button"
                >
                  Continue
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        onOpenChange={(open) => {
          if (!open && !isPending) {
            setRenameTarget(null);
          }
        }}
        open={renameTarget !== null}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename portfolio</DialogTitle>
            <DialogDescription>
              Choose a name of up to 40 characters.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleRename}>
            <div className="space-y-2">
              <Label htmlFor="rename-portfolio-name">Portfolio name</Label>
              <Input
                autoFocus
                id="rename-portfolio-name"
                maxLength={40}
                onChange={(event) => setRenameName(event.currentTarget.value)}
                required
                value={renameName}
              />
            </div>
            {actionError ? (
              <p className="text-sm text-danger" role="alert">
                {actionError}
              </p>
            ) : null}
            <DialogFooter>
              <Button
                disabled={isPending}
                onClick={() => setRenameTarget(null)}
                type="button"
                variant="outline"
              >
                Cancel
              </Button>
              <Button disabled={isPending} type="submit">
                {isPending ? "Saving…" : "Save name"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        onOpenChange={(open) => {
          if (!open && !isPending) {
            setDuplicateTarget(null);
          }
        }}
        open={duplicateTarget !== null}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Duplicate portfolio</DialogTitle>
            <DialogDescription>
              The copy will use the same template, profile information, and
              projects.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleDuplicate}>
            <div className="space-y-2">
              <Label htmlFor="duplicate-portfolio-name">Copy name</Label>
              <Input
                autoFocus
                id="duplicate-portfolio-name"
                maxLength={40}
                onChange={(event) =>
                  setDuplicateName(event.currentTarget.value)
                }
                required
                value={duplicateName}
              />
            </div>
            {actionError ? (
              <p className="text-sm text-danger" role="alert">
                {actionError}
              </p>
            ) : null}
            <DialogFooter>
              <Button
                disabled={isPending}
                onClick={() => setDuplicateTarget(null)}
                type="button"
                variant="outline"
              >
                Cancel
              </Button>
              <Button disabled={isPending} type="submit">
                {isPending ? "Duplicating…" : "Duplicate"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        onOpenChange={(open) => {
          if (!open && !isPending) {
            setDeleteTarget(null);
          }
        }}
        open={deleteTarget !== null}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this portfolio?</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? liveDraftId === deleteTarget.id
                  ? `Deleting “${deleteTarget.name}” will unpublish it first. Its public link will stop working, and its project references will be removed. This can’t be undone.`
                  : `“${deleteTarget.name}” and its project references will be removed. This can’t be undone.`
                : "This portfolio will be removed."}
            </DialogDescription>
          </DialogHeader>
          {actionError ? (
            <p className="text-sm text-danger" role="alert">
              {actionError}
            </p>
          ) : null}
          <DialogFooter>
            <Button
              disabled={isPending}
              onClick={() => setDeleteTarget(null)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              disabled={isPending}
              onClick={handleDelete}
              type="button"
              variant="destructive"
            >
              {isPending ? "Deleting…" : "Delete portfolio"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
