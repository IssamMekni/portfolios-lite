"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { usernameSchema } from "../profiles.schema";
import type { UsernameAvailabilityState } from "../profiles.types";
import type { MainProfile } from "../profiles.schema";

type CheckUsernameAction = (
  state: UsernameAvailabilityState,
  value: unknown,
) => Promise<UsernameAvailabilityState>;
type ChangeUsernameAction = (value: unknown) => Promise<
  | {
      ok: true;
      data: { profile: MainProfile };
    }
  | {
      ok: false;
      error: { message: string; fieldErrors?: Record<string, string> };
    }
>;

type UsernameSettingsFormProps = {
  checkUsernameAction: CheckUsernameAction;
  changeUsernameAction: ChangeUsernameAction;
  initialUsername: string;
};

export function UsernameSettingsForm({
  checkUsernameAction,
  changeUsernameAction,
  initialUsername,
}: UsernameSettingsFormProps) {
  const [username, setUsername] = useState(initialUsername);
  const [currentUsername, setCurrentUsername] = useState(initialUsername);
  const [requestId, setRequestId] = useState(0);
  const [availabilityState, checkAction] = useActionState(
    checkUsernameAction,
    null,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const parsedUsername = usernameSchema.safeParse(username);
  const normalizedUsername = parsedUsername.success
    ? parsedUsername.data
    : null;
  const hasChanges = normalizedUsername !== currentUsername;
  const needsCheck = hasChanges && username.trim().length > 0;
  const availabilityResult =
    availabilityState?.requestId === requestId
      ? availabilityState.result
      : null;

  useEffect(() => {
    if (!needsCheck || !normalizedUsername) {
      return;
    }

    const timeout = setTimeout(() => {
      startTransition(() => {
        checkAction({ requestId, username: normalizedUsername });
      });
    }, 400);

    return () => clearTimeout(timeout);
  }, [checkAction, needsCheck, normalizedUsername, requestId]);

  let availabilityMessage: string | null = null;
  let availabilityIsError = false;
  let isAvailable = false;
  if (needsCheck) {
    if (!parsedUsername.success) {
      availabilityMessage =
        parsedUsername.error.issues[0]?.message ?? "Enter a valid username.";
      availabilityIsError = true;
    } else if (!availabilityResult) {
      availabilityMessage = "Checking availability…";
    } else if (!availabilityResult.ok) {
      availabilityMessage = availabilityResult.error.message;
      availabilityIsError = true;
    } else if (availabilityResult.data.available) {
      availabilityMessage = "This link is available.";
      isAvailable = true;
    } else {
      availabilityMessage = "That username is already taken.";
      availabilityIsError = true;
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!normalizedUsername || !isAvailable || isSaving) {
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      const result = await changeUsernameAction({
        username: normalizedUsername,
      });
      if (!result.ok) {
        setSaveError(
          result.error.fieldErrors?.username ?? result.error.message,
        );
        return;
      }

      setUsername(result.data.profile.username ?? normalizedUsername);
      setCurrentUsername(result.data.profile.username ?? normalizedUsername);
      setSaveMessage(
        "Username updated. Your old portfolio link has stopped working.",
      );
    } catch {
      setSaveError("Couldn't update your username. Try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="username-settings-heading"
      className="rounded-xl border border-line bg-surface p-5 sm:p-8"
    >
      <h2
        className="text-base font-semibold text-ink"
        id="username-settings-heading"
      >
        Portfolio link
      </h2>
      <p className="mt-1 text-sm leading-6 text-ink-muted">
        Change the username in your public portfolio URL.
      </p>

      <form className="mt-5 max-w-xl space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label htmlFor="settings-username">Username</Label>
          <div className="flex min-h-11 items-center rounded-lg border border-input bg-canvas focus-within:ring-3 focus-within:ring-ring/50">
            <span
              aria-hidden="true"
              className="pl-3 font-mono text-sm text-ink-subtle"
            >
              /
            </span>
            <Input
              aria-describedby="settings-username-help"
              aria-invalid={Boolean(availabilityIsError || saveError)}
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              className="h-10 border-0 bg-transparent font-mono focus-visible:ring-0"
              id="settings-username"
              maxLength={100}
              onChange={(event) => {
                setRequestId((current) => current + 1);
                setUsername(event.currentTarget.value);
                setSaveError(null);
                setSaveMessage(null);
              }}
              spellCheck={false}
              value={username}
            />
          </div>
          <p className="text-xs text-ink-subtle" id="settings-username-help">
            Use 3–100 lowercase letters, numbers, or hyphens. Your old link will
            stop working after you save.
          </p>
          {availabilityMessage ? (
            <p
              aria-live="polite"
              className={`text-sm ${
                availabilityIsError ? "text-danger" : "text-ink-muted"
              }`}
              role={availabilityIsError ? "alert" : "status"}
            >
              {availabilityMessage}
            </p>
          ) : null}
          {saveError ? (
            <p className="text-sm text-danger" role="alert">
              {saveError}
            </p>
          ) : null}
          {saveMessage ? (
            <p className="text-sm text-live" role="status">
              {saveMessage}
            </p>
          ) : null}
        </div>
        <Button
          className="min-h-10"
          disabled={!isAvailable || isSaving}
          type="submit"
        >
          {isSaving ? "Saving…" : "Save username"}
        </Button>
      </form>
    </section>
  );
}
