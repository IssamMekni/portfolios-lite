# Onboarding prerender boundary

**Branch:** fix/onboarding-prerender **Phase:** follow-up fix **Date:** 2026-12-22

## Goal

Keep the authenticated onboarding profile read out of the prerendered shell so Supabase session expiry checks do not call `Date.now()` during prerendering.

## Scope

- Call Next.js `io()` before the onboarding profile read, inside its existing Suspense child.
- Record the audit finding in `PROGRESS.md` and `DECISIONS.md`.

## Out of scope

- Changing Supabase session handling or adding another auth client.

## Acceptance criteria

- [ ] Onboarding calls `await io()` before reading the current profile.
- [ ] The onboarding read remains behind a Suspense boundary.
- [ ] `pnpm check` passes.
