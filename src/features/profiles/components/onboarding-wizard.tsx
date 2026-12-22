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
import type {
  OnboardingActionState,
  UsernameAvailabilityState,
} from "../profiles.types";

type UsernameCheckAction = (
  state: UsernameAvailabilityState,
  value: unknown,
) => Promise<UsernameAvailabilityState>;

type OnboardingAction = (
  state: OnboardingActionState,
  formData: FormData,
) => Promise<OnboardingActionState>;

type OnboardingWizardProps = {
  checkUsernameAction: UsernameCheckAction;
  completeOnboardingAction: OnboardingAction;
};

type AvailabilityStatus = {
  username: string;
  status: "checking" | "available" | "taken" | "invalid" | "error";
  message?: string;
};

export function OnboardingWizard({
  checkUsernameAction,
  completeOnboardingAction,
}: OnboardingWizardProps) {
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [headline, setHeadline] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [requestId, setRequestId] = useState(0);
  const [availabilityState, checkAction] = useActionState(
    checkUsernameAction,
    null,
  );
  const [completionState, completeAction, isCompleting] = useActionState(
    completeOnboardingAction,
    null,
  );
  const parsedUsername = usernameSchema.safeParse(username);
  const availabilityResult =
    availabilityState?.requestId === requestId
      ? availabilityState.result
      : null;
  const currentAvailability: AvailabilityStatus | null = !username.trim()
    ? null
    : !parsedUsername.success
      ? {
          username: username.trim().toLowerCase(),
          status: "invalid",
          message:
            parsedUsername.error.issues[0]?.message ??
            "Enter a valid username.",
        }
      : !availabilityResult
        ? { username: parsedUsername.data, status: "checking" }
        : !availabilityResult.ok
          ? {
              username: parsedUsername.data,
              status:
                availabilityResult.error.code === "VALIDATION"
                  ? "invalid"
                  : "error",
              message: availabilityResult.error.message,
            }
          : {
              username: availabilityResult.data.username,
              status: availabilityResult.data.available ? "available" : "taken",
              message: availabilityResult.data.available
                ? "This link is available."
                : "That username is already taken.",
            };
  const completionError =
    completionState && !completionState.ok ? completionState.error : null;

  useEffect(() => {
    const parsed = usernameSchema.safeParse(username);
    if (!parsed.success) {
      return;
    }

    const timeout = setTimeout(() => {
      startTransition(() => {
        checkAction({ requestId, username: parsed.data });
      });
    }, 400);

    return () => clearTimeout(timeout);
  }, [checkAction, requestId, username]);

  function handleUsernameChange(value: string) {
    setRequestId((current) => current + 1);
    setUsername(value);
  }

  function continueToDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (currentAvailability?.status === "available") {
      setStep(2);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <section
        aria-labelledby="onboarding-heading"
        className="w-full max-w-[560px] rounded-xl border border-line bg-surface p-6 sm:p-8"
      >
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-ink-muted">Portfolios</p>
          <ol
            aria-label="Onboarding progress"
            className="flex items-center gap-2"
          >
            {[1, 2].map((stepNumber) => (
              <li
                aria-current={step === stepNumber ? "step" : undefined}
                aria-label={`Step ${stepNumber}`}
                className={`size-2.5 rounded-full ${
                  step >= stepNumber ? "bg-accent" : "bg-line"
                }`}
                key={stepNumber}
              />
            ))}
          </ol>
        </div>

        <p className="mt-7 text-xs font-medium uppercase tracking-wide text-ink-subtle">
          Step {step} of 2
        </p>
        <h1
          className="mt-2 text-2xl font-semibold tracking-tight text-ink"
          id="onboarding-heading"
        >
          {step === 1 ? "Pick your link" : "Tell people about you"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          {step === 1
            ? "Choose the link people will use to find your portfolio."
            : "You can fill in the rest of your profile later."}
        </p>

        {step === 1 ? (
          <form className="mt-7 space-y-5" onSubmit={continueToDetails}>
            <div className="space-y-2">
              <Label htmlFor="onboarding-username">Your portfolio link</Label>
              <div className="flex min-h-11 items-center rounded-lg border border-input bg-canvas focus-within:ring-3 focus-within:ring-ring/50">
                <span
                  aria-hidden="true"
                  className="pl-3 font-mono text-sm text-ink-subtle"
                >
                  portfolios.app/
                </span>
                <Input
                  aria-describedby={
                    currentAvailability ? "username-feedback" : "username-rules"
                  }
                  aria-invalid={
                    currentAvailability?.status === "invalid" ||
                    currentAvailability?.status === "taken"
                  }
                  autoCapitalize="none"
                  autoComplete="off"
                  autoCorrect="off"
                  className="h-10 border-0 bg-transparent font-mono focus-visible:ring-0"
                  id="onboarding-username"
                  name="username"
                  onChange={(event) =>
                    handleUsernameChange(event.currentTarget.value)
                  }
                  spellCheck={false}
                  value={username}
                />
              </div>
              <p className="text-xs text-ink-subtle" id="username-rules">
                3–100 lowercase letters, numbers, or hyphens. No spaces.
              </p>
              {currentAvailability ? (
                <p
                  className={`text-sm ${
                    currentAvailability.status === "available"
                      ? "text-live"
                      : "text-danger"
                  }`}
                  id="username-feedback"
                  role={
                    currentAvailability.status === "checking"
                      ? "status"
                      : "alert"
                  }
                >
                  {currentAvailability.status === "checking"
                    ? "Checking availability…"
                    : currentAvailability.message}
                </p>
              ) : null}
            </div>
            <Button
              className="min-h-11 w-full"
              disabled={currentAvailability?.status !== "available"}
              type="submit"
            >
              Continue
            </Button>
          </form>
        ) : (
          <form action={completeAction} className="mt-7 space-y-5">
            <input
              name="username"
              type="hidden"
              value={
                currentAvailability?.username ?? username.trim().toLowerCase()
              }
            />
            <div className="space-y-2">
              <Label htmlFor="onboarding-name">Name</Label>
              <Input
                aria-invalid={Boolean(completionError?.fieldErrors?.name)}
                autoComplete="name"
                id="onboarding-name"
                maxLength={60}
                name="name"
                onChange={(event) => setName(event.currentTarget.value)}
                required
                value={name}
              />
              {completionError?.fieldErrors?.name ? (
                <p className="text-sm text-danger">
                  {completionError.fieldErrors.name}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="onboarding-headline">Headline</Label>
              <Input
                aria-invalid={Boolean(completionError?.fieldErrors?.headline)}
                id="onboarding-headline"
                maxLength={100}
                name="headline"
                onChange={(event) => setHeadline(event.currentTarget.value)}
                required
                value={headline}
              />
              {completionError?.fieldErrors?.headline ? (
                <p className="text-sm text-danger">
                  {completionError.fieldErrors.headline}
                </p>
              ) : null}
            </div>
            <div
              aria-live="polite"
              className="rounded-lg border border-line bg-canvas p-4"
            >
              <p className="text-xs text-ink-subtle">Preview</p>
              <p className="mt-2 text-base font-semibold text-ink">
                {name || "Your name"}
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                {headline || "Your headline"}
              </p>
            </div>
            {completionError ? (
              <p
                className="rounded-lg bg-danger/5 p-3 text-sm text-danger"
                role="alert"
              >
                {completionError.message}
              </p>
            ) : null}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <Button
                className="min-h-11"
                disabled={isCompleting}
                onClick={() => setStep(1)}
                type="button"
                variant="outline"
              >
                Back
              </Button>
              <Button
                className="min-h-11"
                disabled={isCompleting}
                type="submit"
              >
                {isCompleting ? "Saving profile…" : "Continue to dashboard"}
              </Button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
