# Project library

**Branch:** feature/projects  **Phase:** 3  **Date:** 2026-12-18

## Goal
Implement the shared project library with owner-scoped persistence, secure image storage, and a complete dashboard CRUD experience.

## Scope
- Add separate migrations for the projects table and public project-images storage bucket with owner-folder policies.
- Add project schemas, types, repository, service, and thin authenticated Server Actions.
- Implement project listing, empty state, create/edit side sheet, delete confirmation, reorder, and image upload progress.
- Enforce project field constraints, supported image types and size, and the 30-project limit.
- Add unit, cloud RLS/storage policy, and Playwright coverage; update progress and decisions.

## Out of scope
- Draft/portfolio attachment counts and project usage details.
- Project editor inside a portfolio, publishing, image cropping, and bulk operations.
- Running Supabase locally or applying migrations to a production project.

## Steps
1. Read the installed Next.js and Supabase documentation and existing repository conventions.
2. Add the projects and storage migrations, RLS/storage policies, and project types/schemas.
3. Implement repository and service behavior, including the project limit and safe image deletion.
4. Add authenticated actions and the responsive Projects dashboard UI.
5. Add focused unit, cloud policy, and E2E tests; run checks and build.

## Acceptance criteria
- [ ] Users can create, view, edit, delete, and reorder their own projects.
- [ ] Projects persist across reloads; reorder positions remain stable.
- [ ] A user cannot read or modify another user's projects or write to another user's storage folder.
- [ ] Image uploads accept only JPEG, PNG, or WebP up to 2 MB, show progress, and use `project-images/{userId}/{uuid}.{ext}`.
- [ ] The service enforces the 30-project limit and the UI presents the limit error clearly.
- [ ] The library has a designed empty state, accessible side sheet, and confirmed deletion.
- [ ] All new tables and storage objects have owner-scoped policies and tests.

## Tests
- Unit: project schemas, service limits, ownership, CRUD, and reorder behavior.
- Cloud RLS: cross-user table and storage-folder isolation using dedicated non-production test accounts.
- E2E: create, edit, reorder, and delete a project; verify persistence after reload.

## Current status
- The migrations are applied to the approved non-production `Lite` project, database types are regenerated, and the remote dry-run is up to date.
- Typecheck, lint, unit tests, production build, and the E2E suite pass. The authenticated Projects E2E test is skipped because dedicated credentials are unavailable.
- Cloud RLS tests remain deferred until 2027-01-18. Complete the deferred authenticated E2E and RLS verification before real production deployment.
