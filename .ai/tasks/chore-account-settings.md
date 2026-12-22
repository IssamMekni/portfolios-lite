# Account settings

**Branch:** chore/account-settings  **Phase:** 6.2  **Date:** 2026-12-22

## Goal
Let signed-in users change their public username, sign out, and delete their account with explicit confirmation.

## Scope
- Add owner-authenticated username availability and change flows, including public route invalidation through the publishing service.
- Add a server-only admin repository that uses the service-role key only for Auth deletion and storage cleanup.
- Add a service action and typed-username confirmation UI for account deletion.
- Keep sign out available in account settings.
- Add unit/component coverage and update `PROGRESS.md` and `DECISIONS.md`.

## Out of scope
- Applying migrations to production or deleting any real user account during implementation.
- Changing onboarding username rules or public portfolio snapshot behavior.

## Acceptance criteria
- [ ] A user can check and change their username; the old public URL stops working and the new URL resolves.
- [ ] Username changes explain that the old link will stop working.
- [ ] Sign out remains available.
- [ ] Account deletion requires typing the current username and removes owned rows and storage files.
- [ ] The service-role key is read only in `features/auth/admin.repository.ts`.
- [ ] `pnpm check` passes.
