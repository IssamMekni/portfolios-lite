# feature/profiles

**Branch:** feature/profiles
**Phase:** 1
**Date:** 2026-12-18

## Goal

Implement username claiming, two-step onboarding, and the editable main profile using the existing `profiles` table.

## Scope
- Add username validation, reserved-name checks, availability queries, and atomic claim behavior.
- Add thin Server Actions and profile repository/service layers.
- Add the two-step onboarding flow and redirect users without usernames there from dashboard routes.
- Add the main profile editor with autosave and visible saving/error states.
- Add unit/service tests and browser coverage where the configured test account allows it.

## Out of scope
- Public portfolio pages and username route rendering.
- Copying main profile data into portfolio drafts.
- New database tables or applying remote migrations.
- Project library, template, or portfolio editor work.

## Steps
1. Read the installed Next.js and Supabase guides relevant to this slice.
2. Implement profile schemas, repository, and service using the existing migration/types.
3. Implement username availability/claim actions and route-level onboarding guards.
4. Build onboarding and profile editor UI with accessible loading, error, and saved states.
5. Run checks and browser tests; keep the previously deferred RLS test deferred per `DECISIONS.md`.

## Acceptance criteria
- [x] Usernames enforce the documented 3–30 character format and reserved-name list.
- [x] Availability is debounced by 400 ms and reports checking, available, taken, and invalid states.
- [x] Concurrent claims cannot claim the same username; the losing request returns `USERNAME_TAKEN`.
- [x] New users complete the username step and name/headline step before reaching the dashboard.
- [x] Users without usernames are redirected to onboarding from dashboard routes.
- [x] The main profile can be edited with autosave and clear save/error states.
- [x] Unit/service tests cover invalid, reserved, taken, and concurrent claim outcomes.

## Tests
- Unit: username schema, reserved names, and normalization.
- Service: availability/claim behavior and unique-constraint conflict mapping.
- E2E: onboarding/profile journey when a dedicated test account is configured; unauthenticated route protection.

## Human setup remaining
- RLS verification remains deferred until 2027-01-18 per `DECISIONS.md`.
- The authenticated browser journey requires the dedicated E2E test account secrets documented in `docs/CI_SETUP.md`.
- The unauthenticated onboarding route guard is covered by Playwright; the authenticated onboarding/profile journey remains unverified until that account is configured.
