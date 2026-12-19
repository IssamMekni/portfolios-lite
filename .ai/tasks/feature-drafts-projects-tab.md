# Portfolio project tab

**Branch:** feature/drafts-projects-tab **Phase:** 4.3 **Date:** 2026-12-19

## Goal

Manage shared library projects and their per-portfolio references from the editor.

## Scope

- Add owner-scoped draft project listing, attach, detach, reorder, and create-and-attach behavior.
- Show projects in a portfolio in its independent order and update the live preview from shared project data.
- Add an accessible project picker, keyboard/pointer reorder controls, and project edit sheet with shared-use information.
- Show portfolio usage counts in the Projects library and deletion confirmation.
- Add focused unit, component, RLS, and Playwright coverage; update progress and decisions.

## Out of scope

- Template selection and options (Phase 4.4).
- Publish, unpublish, public pages, and snapshots (Phase 5).
- Cloud RLS test execution during the documented deferral.
- Supabase schema changes, local Supabase, or production database operations.

## Steps

1. [x] Read installed Next.js/Supabase docs and existing project, draft, dialog, and editor patterns.
2. [x] Extend repositories/services with draft project references and shared usage counts.
3. [x] Add authenticated actions for project-reference mutations and draft-context project save/create.
4. [x] Build the Projects editor tab, picker, edit sheet, create-and-attach flow, and accessible reorder controls.
5. [x] Connect ordered shared project data to the iframe preview and add library usage/deletion feedback.
6. [x] Add focused tests and verify typecheck, lint, units, build, and E2E; update progress and decisions.

## Acceptance criteria

- [x] Attach and detach only change draft references; removing a reference leaves the library project intact.
- [x] Project order is independent per draft, persists, and is keyboard/pointer accessible with announcements.
- [x] Creating a project from a portfolio adds it to the shared library and attaches it to that draft.
- [x] Editing a shared project updates every portfolio preview that uses it and reports how many portfolios use it.
- [x] The library and delete confirmation show accurate usage counts; deleting a library project cascades its references.
- [x] Project edits autosave, handle errors, and preserve the existing library form behavior.

## Tests

- Unit: attach/detach/reorder ownership and validation, create-and-attach rollback, and usage counts.
- Component: picker filtering, accessible reorder, edit-sheet shared-use text, and autosave feedback.
- RLS: foreign draft/project references are denied (execution remains deferred until 2027-01-18).
- E2E: edit a shared project across two drafts, reorder in one without affecting the other, detach, and verify usage/delete counts when dedicated credentials are available.

## Current status

- Implementation and local validation complete on `feature/drafts-projects-tab`.
- `pnpm check`, `pnpm build`, and `pnpm test:e2e` pass. Authenticated E2E cases are skipped without dedicated credentials; cloud RLS execution remains deferred until 2027-01-18.
- Reuses the already-applied `draft_projects` table and requires no migration.
