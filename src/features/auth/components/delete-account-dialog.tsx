"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type DeleteAccountAction = (value: unknown) => Promise<
  | { ok: true; data: { username: string | null } }
  | {
      ok: false;
      error: { message: string; fieldErrors?: Record<string, string> };
    }
>;

export function DeleteAccountDialog({
  action,
  username,
}: {
  action: DeleteAccountAction;
  username: string;
}) {
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (confirmation.trim() !== username || isDeleting) {
      return;
    }

    setIsDeleting(true);
    setError(null);
    try {
      const result = await action({ confirmation });
      if (!result.ok) {
        setError(result.error.fieldErrors?.confirmation ?? result.error.message);
        return;
      }

      setOpen(false);
    } catch {
      setError("Couldn't delete this account. Try again.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section
      aria-labelledby="delete-account-heading"
      className="rounded-xl border border-danger/30 bg-surface p-5 sm:p-8"
    >
      <h2
        className="text-base font-semibold text-ink"
        id="delete-account-heading"
      >
        Delete account
      </h2>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-muted">
        Permanently delete your portfolios, projects, images, profile, and sign-in.
        This can’t be undone.
      </p>
      <Dialog
        onOpenChange={(nextOpen) => {
          if (!isDeleting) {
            setOpen(nextOpen);
            if (!nextOpen) {
              setConfirmation("");
              setError(null);
            }
          }
        }}
        open={open}
      >
        <DialogTrigger
          render={<Button className="mt-5 min-h-10" variant="destructive" />}
        >
          Delete account…
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              Your public portfolio will stop working, and your account data and
              uploaded images will be removed. Type <strong>{username}</strong> to
              confirm.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="delete-account-confirmation">Username</Label>
            <Input
              aria-invalid={Boolean(error)}
              autoComplete="off"
              autoFocus
              id="delete-account-confirmation"
              onChange={(event) => {
                setConfirmation(event.currentTarget.value);
                setError(null);
              }}
              spellCheck={false}
              value={confirmation}
            />
            {error ? (
              <p className="text-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              disabled={isDeleting}
              onClick={() => setOpen(false)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button
              disabled={confirmation.trim() !== username || isDeleting}
              onClick={() => void handleDelete()}
              type="button"
              variant="destructive"
            >
              {isDeleting ? "Deleting…" : "Delete account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
