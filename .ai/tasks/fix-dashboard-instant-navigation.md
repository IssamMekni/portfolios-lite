# Dashboard instant navigation

**Branch:** fix/bug-issues  **Phase:** 7.2 follow-up  **Date:** 2026-12-22

## Goal
Keep the dashboard's uncached account and portfolio data behind a route-local Suspense boundary so Next.js can render an instant navigation shell.

## Scope
- Read the installed Next.js instant-navigation and `io()` guidance.
- Move dashboard runtime data loading into a child covered by a dashboard-local Suspense fallback.
- Check sibling `io()` routes for the same missing-boundary pattern.

## Out of scope
- Enabling or migrating Cache Components or Partial Prefetching app-wide.
- Changing dashboard data or authorization behavior.

## Acceptance criteria
- [x] `/dashboard` has useful immediate shell content and a local loading fallback around uncached data.
- [x] Sibling runtime-data routes already follow the same boundary pattern or are fixed.
- [ ] `pnpm check` passes.

## Findings
- `/dashboard` called `io()` in its page component but had no Suspense boundary below the shared dashboard layout. Sibling pages that call `io()` already place their data component inside a route-local Suspense boundary.
