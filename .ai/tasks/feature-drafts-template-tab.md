# Portfolio template tab

**Branch:** feature/drafts-template-tab **Phase:** 4.4 **Date:** 2026-12-19

## Goal

Let users switch a portfolio's template and accent options without losing content, with immediate updates in the real-data preview.

## Scope

- Add owner-scoped, optimistic-concurrency-safe persistence for a draft's template and validated options.
- Safely fall back to the first registered template when stored data contains an unknown template ID.
- Extend the validated preview message to update template ID, data, and options together.
- Add a Template editor tab with previews of the user's current portfolio data and controls for each registered option.
- Add focused schema, service, preview-message, component, and Playwright coverage.
- Update progress and decisions; no schema migration or remote Supabase operation is expected.

## Out of scope

- Publishing, public pages, and snapshots (Phase 5).
- Marketing, username management, or account deletion (Phase 6).
- Cloud RLS test execution during the documented deferral.
- Changing template designs or adding new template dependencies.

## Steps

1. [x] Review installed Next.js docs and existing template, draft-save, and preview-message patterns.
2. [x] Add safe template-option normalization and validated draft-template update persistence.
3. [x] Add the authenticated server action and revalidation for saved template changes.
4. [x] Add real-data template previews, template selection, and option controls to the editor.
5. [x] Synchronize template ID/options through the origin- and shape-validated preview message.
6. [x] Add focused tests and verify typecheck, lint, units, build, and E2E; update progress and decisions.

## Acceptance criteria

- [x] Switching templates is immediate, preserves portfolio content, and persists across reload.
- [x] Each template's option controls use registered choices and persist independently.
- [x] Preview messages validate and update data, template, and options without reloading the iframe.
- [x] Unknown stored template IDs log a warning and safely fall back to Paper with valid defaults.
- [x] Failed or conflicting saves are shown and restore the prior template selection.

## Tests

- Unit: unknown-template fallback, option normalization/validation, and optimistic conflicts.
- Component: template selection, option selection, save failure, and preview updates.
- RLS: draft ownership continues to be enforced by the repository query (cloud execution remains deferred until 2027-01-18).
- E2E: choose Console and an accent, reload to verify persistence, and confirm the iframe updates without reloading.

## Current status

- Implementation and local validation complete on `feature/drafts-template-tab`.
- `pnpm check`, `pnpm build`, and `pnpm test:e2e` pass. Authenticated E2E cases are skipped without dedicated credentials; cloud RLS execution remains deferred until 2027-01-18.
- Reuses the existing draft columns and requires no migration.
