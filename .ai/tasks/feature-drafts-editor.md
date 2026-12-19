# Portfolio draft editor

**Branch:** feature/drafts-editor  **Phase:** 4.2  **Date:** 2026-12-18

## Goal
Build the owner-scoped portfolio editor with reliable autosave and an interactive template preview.

## Scope
- Add the authenticated editor route and private `/preview/[draftId]` route, checking preview ownership in Proxy before response streaming so foreign IDs return HTTP 404.
- Add draft general-info save and copy-from-main-profile actions with optimistic concurrency.
- Build the editor shell, top bar, Content tab, save-state feedback, and mobile Edit | Preview toggle.
- Upload square-cropped avatars to the existing owner-scoped `avatars` bucket with progress feedback.
- Support adding, removing, and accessible reordering of profile links.
- Render the selected template in an iframe and synchronize validated draft changes without reloading it.
- Add focused unit, component, and Playwright coverage; update progress and decisions.

## Out of scope
- Attaching, detaching, and reordering projects (Phase 4.3).
- Editing template options (Phase 4.4).
- Publishing or public portfolio pages (Phase 5).
- Running cloud RLS tests during the documented deferral.
- Running Supabase locally or applying migrations to a production project.

## Steps
1. Read the installed Next.js documentation and current route, profile, template, and storage patterns.
2. Add owner-scoped draft loading and conditional updates using `expectedUpdatedAt`.
3. Implement authenticated save and copy-from-profile actions and their validation.
4. Build the editor fields, top bar, save state machine, autosave, conflict/retry behavior, and avatar upload.
5. Add the private preview route and origin/source/message-shape validated `postMessage` synchronization.
6. Verify desktop and mobile layouts, navigation warnings, and the specified save/preview journeys.
7. Run checks, build, and E2E; update `PROGRESS.md` and `DECISIONS.md`.

## Acceptance criteria
- [ ] Only the owning user can load or edit a draft; missing and foreign draft IDs return not found.
- [ ] General-info edits autosave after 800 ms, flush on blur/tab switch, support Cmd/Ctrl+S, and persist after reload.
- [ ] The save indicator covers idle, dirty, saving, saved, error, and stale-update conflict states; errors can be retried and conflicts require reload.
- [ ] The Content tab edits every general-info field and can copy the current main profile after confirmation.
- [ ] Links can be added, removed, and reordered with pointer and keyboard controls.
- [ ] Avatar upload validates supported image types and size, crops to square, uses owner-scoped unique paths, shows progress, and persists the storage path.
- [ ] Preview is private and noindex; valid same-origin messages update its template without iframe reload, and invalid messages are ignored.
- [ ] Desktop/mobile device preview and the mobile Edit | Preview switch work; navigating away with unsaved changes warns.

## Tests
- Unit: update conflict handling, validation, message shape/origin checks, and save-state transitions.
- Component: content fields, copy confirmation, retry/conflict states, and mobile preview toggle.
- E2E: edit a dedicated test draft, observe live preview updates, reload to verify persistence, and verify another user's draft is not found where credentials permit.
- Cloud RLS execution remains deferred until 2027-01-18; do not run `pnpm test:rls` during the deferral.

## Current status
- Editor and preview routes, autosave, conflict handling, avatar uploads, and tests are implemented. No database migration was needed.
- `pnpm check` and `pnpm build` pass. `pnpm test:e2e` reports 5 passed and 3 skipped; authenticated flows require the dedicated account.
- Cloud RLS execution remains deferred until 2027-01-18. No cloud RLS test was run.
- Implementation is complete; credential-backed verification remains deferred, and Phase 4.3 has not been started.
