# Portfolio drafts

**Branch:** feature/drafts  **Phase:** 4.1  **Date:** 2026-12-18

## Goal
Implement the private portfolio-draft lifecycle and creation flow with owner-scoped persistence.

## Scope
- Add the drafts and draft-projects migration with RLS and the five-portfolio limit.
- Add draft schemas, types, repository, service, and thin authenticated Server Actions.
- Support creating from the main profile, listing, renaming, duplicating, and deleting drafts.
- Build the Portfolios page and the choose-template/name creation flow.
- Add focused unit, cloud RLS, and Playwright coverage; update progress and decisions.

## Out of scope
- The draft editor, autosave, preview route, and content editing (Phase 4.2).
- Attaching, detaching, and reordering projects in a draft (Phase 4.3).
- Publishing, template-option editing, and portfolio usage analytics.
- Running Supabase locally or applying migrations to a production project.

## Steps
1. Read the installed Next.js and Supabase documentation and existing repository conventions.
2. Add the drafts schema, owner policies, draft-project ownership checks, and limit enforcement.
3. Implement draft lifecycle behavior, including profile copying and atomic duplication.
4. Add authenticated actions and the responsive Portfolios page and creation flow.
5. Add focused tests, run checks and build, and apply cloud migrations only with approval.

## Acceptance criteria
- [ ] Users can create, list, rename, duplicate, and delete their own portfolios.
- [ ] New drafts copy the current main-profile general data without linking later edits.
- [ ] Duplicates copy general data, template, and project references, and are never live.
- [ ] A user cannot read or modify another user's drafts or attach another user's project.
- [ ] The service and database enforce the five-portfolio limit.
- [ ] The creation flow collects a template and name, then opens the editor route implemented in Phase 4.2.

## Tests
- Unit: profile-copy independence, draft lifecycle, duplicate behavior, and limit handling.
- Cloud RLS: draft isolation and rejection of cross-owner project references.
- E2E: create, rename, duplicate, and delete a portfolio; verify persistence after reload.

## Current status
- The drafts migration is applied to the approved non-production `Lite` project; generated types are current and the remote dry-run is clean.
- Typecheck, lint, unit tests, production build, and the E2E suite pass. The authenticated lifecycle test is skipped because dedicated credentials are unavailable.
- Cloud RLS execution remains deferred until 2027-01-18. The creation flow targets the editor route implemented in Phase 4.2.
