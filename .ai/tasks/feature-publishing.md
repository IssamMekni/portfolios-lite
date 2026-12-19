# Portfolio publishing service

**Branch:** feature/publishing **Phase:** 5.1 **Date:** 2026-12-19

## Goal

Publish a validated, immutable portfolio snapshot with stable content hashing, one-live-portfolio semantics, and username synchronization.

## Scope

- Add migration `0005` for `published_portfolios`, public read RLS, and owner-only writes.
- Add strict published-payload and readiness schemas, snapshot assembly, canonical hashing, repository, and service.
- Retain project image files on replacement or project deletion so existing published snapshots remain valid.
- Support readiness, publish/update, unpublish, live status, and profile-username synchronization.
- Keep profile Server Actions thin by integrating username synchronization in the profile service.
- Add focused unit and dedicated-cloud RLS tests; update progress and decisions.

## Out of scope

- Publish menus/dialogs, portfolio status chips, and overview UI (Phase 5.2).
- Public username route and metadata/OG image (Phase 5.3).
- Local Supabase or Docker.
- Applying the new migration to any Supabase project; that remote operation requires separate explicit approval.

## Steps

1. [x] Review the installed Supabase docs and existing profile, draft, template, and repository patterns.
2. [x] Create the published snapshot migration and typed database row contract.
3. [x] Add strict snapshot validation, project image URL mapping, canonical SHA-256 hash, and readiness checks.
4. [x] Implement owner-scoped publish/update, unpublish, status, and username-sync service/repository methods.
5. [x] Add authenticated Server Actions and integrate profile username synchronization/revalidation.
6. [x] Add unit and cloud RLS tests; verify typecheck, lint, units, build, and document the migration-approval gate.

## Acceptance criteria

- [x] Snapshot payload validates strict profile fields and ordered project data with resolved public image URLs.
- [x] Hashing is deterministic across object-key order and changes when any published content changes.
- [x] Publishing a second portfolio atomically replaces the user's live row; unpublish removes it.
- [x] Status detects unchanged and changed snapshots, including edits to shared projects.
- [x] Username changes synchronize the published row and revalidate old and new public paths.
- [ ] RLS allows anonymous reads only, with writes restricted to the owning user.

## Tests

- Unit: `pnpm check` passes: typecheck, lint, and 105 tests; `pnpm build` passes.
- RLS: test authored for anonymous read/write restrictions and user isolation; cloud execution remains deferred until migration approval and 2027-01-18.
- No migration push until the human explicitly approves applying migration 0005 to the non-production cloud project.

## Current status

- Implementation complete on `feature/publishing`; migration creation is in scope, remote application is not authorized by this task.
