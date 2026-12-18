"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { OAuthProvider } from "../auth.schema";
import type {
  AuthFormAction,
  AuthFormState,
  OAuthFormAction,
} from "../auth.types";

type AuthFormProps = {
  mode: "login" | "signup";
  nextPath: string;
  callbackError?: string;
  signInAction: AuthFormAction;
  signUpAction: AuthFormAction;
  startOAuthAction: OAuthFormAction;
};

function OAuthButton({
  provider,
  nextPath,
  action,
}: {
  provider: OAuthProvider;
  nextPath: string;
  action: OAuthFormAction;
}) {
  const [state, formAction, pending] = useActionState(
    action.bind(null, provider),
    null,
  );
  const providerName = provider === "google" ? "Google" : "GitHub";

  return (
    <form action={formAction}>
      <input name="next" type="hidden" value={nextPath} />
      <Button
        className="min-h-11 w-full"
        disabled={pending}
        type="submit"
        variant="outline"
      >
        {pending ? "Connecting…" : `Continue with ${providerName}`}
      </Button>
      {state && !state.ok ? (
        <p className="mt-2 text-sm text-danger" role="alert">
          {state.error.message}
        </p>
      ) : null}
    </form>
  );
}

function fieldError(state: AuthFormState, field: string) {
  return state && !state.ok ? state.error.fieldErrors?.[field] : undefined;
}

export function AuthForm({
  mode,
  nextPath,
  callbackError,
  signInAction,
  signUpAction,
  startOAuthAction,
}: AuthFormProps) {
  const isSignup = mode === "signup";
  const action = isSignup ? signUpAction : signInAction;
  const [state, formAction, pending] = useActionState(action, null);
  const emailError = fieldError(state, "email");
  const passwordError = fieldError(state, "password");
  const feedback =
    state && !state.ok
      ? state.error.message
      : state?.ok
        ? state.data.message
        : undefined;

  return (
    <section className="w-full max-w-[400px] rounded-xl border border-line bg-surface p-6 sm:p-8">
      <Link
        className="text-sm font-medium text-ink-muted hover:text-ink"
        href="/"
      >
        Portfolios
      </Link>
      <h1 className="mt-6 text-2xl font-semibold tracking-tight text-ink">
        {isSignup ? "Create your portfolio" : "Welcome back"}
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        {isSignup
          ? "Sign up to start building your portfolio."
          : "Log in to continue to your portfolio."}
      </p>

      {callbackError ? (
        <p
          aria-live="polite"
          className="mt-5 rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm text-danger"
          role="alert"
        >
          {callbackError}
        </p>
      ) : null}

      <div className="mt-6 space-y-3">
        <OAuthButton
          action={startOAuthAction}
          nextPath={nextPath}
          provider="google"
        />
        <OAuthButton
          action={startOAuthAction}
          nextPath={nextPath}
          provider="github"
        />
      </div>

      <div className="my-6 flex items-center gap-3 text-xs text-ink-subtle">
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        <span>or</span>
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
      </div>

      <form action={formAction} className="space-y-4">
        <input name="next" type="hidden" value={nextPath} />
        <div className="space-y-2">
          <Label htmlFor={`${mode}-email`}>Email</Label>
          <Input
            aria-describedby={emailError ? `${mode}-email-error` : undefined}
            aria-invalid={Boolean(emailError)}
            autoComplete="email"
            id={`${mode}-email`}
            name="email"
            required
            type="email"
          />
          {emailError ? (
            <p className="text-sm text-danger" id={`${mode}-email-error`}>
              {emailError}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${mode}-password`}>Password</Label>
          <Input
            aria-describedby={
              passwordError
                ? `${mode}-password-error`
                : isSignup
                  ? `${mode}-password-hint`
                  : undefined
            }
            aria-invalid={Boolean(passwordError)}
            autoComplete={isSignup ? "new-password" : "current-password"}
            id={`${mode}-password`}
            name="password"
            required
            type="password"
          />
          {passwordError ? (
            <p className="text-sm text-danger" id={`${mode}-password-error`}>
              {passwordError}
            </p>
          ) : isSignup ? (
            <p
              className="text-xs text-ink-subtle"
              id={`${mode}-password-hint`}
            >
              Use at least 6 characters.
            </p>
          ) : null}
        </div>

        {feedback ? (
          <p
            aria-live="polite"
            className={`rounded-lg p-3 text-sm ${
              state?.ok
                ? "bg-live-soft text-live"
                : "bg-danger/5 text-danger"
            }`}
            role={state?.ok ? "status" : "alert"}
          >
            {feedback}
          </p>
        ) : null}

        <Button
          className="min-h-11 w-full"
          disabled={pending}
          type="submit"
        >
          {pending
            ? isSignup
              ? "Creating account…"
              : "Logging in…"
            : isSignup
              ? "Create account"
              : "Log in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        {isSignup ? "Already have an account? " : "New to Portfolios? "}
        <Link
          className="font-medium text-accent underline-offset-4 hover:underline"
          href={
            isSignup
              ? `/login?next=${encodeURIComponent(nextPath)}`
              : `/signup?next=${encodeURIComponent(nextPath)}`
          }
        >
          {isSignup ? "Log in" : "Create an account"}
        </Link>
      </p>
    </section>
  );
}
