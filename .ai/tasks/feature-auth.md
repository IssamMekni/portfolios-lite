# feature/auth

**Branch:** feature/auth
**Phase:** 1
**Date:** 2026-12-18

## Current status

Implementation, local checks, and the approved `Lite` migration are complete. The human asked to defer live RLS verification until 2027-01-18; the test remains runnable once its six variables are configured.

## Goal

Implement email/password and Google/GitHub authentication, OAuth callback handling, and the initial profile table with RLS.

## Scope
- Add migration `0001` for profiles, new-user trigger, username availability function and policies.
- Add auth schemas, repository, service, Server Actions and callback route.
- Add login, sign-up and logout flows with safe same-site `next` handling.
- Add focused unit tests and cloud RLS tests that use dedicated test accounts.

## Out of scope
- Username claiming and onboarding (slice 1.2).
- Applying migrations to a real production project without approval.
- Account deletion.

## Steps
1. Check installed Next.js and Supabase Auth docs.
2. Add profile migration and auth schemas/types/repository/service.
3. Add Server Actions, OAuth callback and route guards.
4. Build login/sign-up UI and focused tests.
5. Run checks; run cloud RLS tests when the human enables the dedicated test credentials.

## Acceptance criteria
- [x] Email/password sign-up, login and logout are implemented.
- [x] Google/GitHub OAuth and callback are implemented.
- [x] `/dashboard` requires authentication and auth pages redirect authenticated users.
- [x] `next` is restricted to same-site paths.
- [x] Profile migration enables RLS with owner-only policies.
- [x] Auth unit tests and non-production cloud RLS tests are implemented.

## Tests
- Unit: schema parsing and redirect sanitization.
- RLS: profile read/update isolation using two configured test users.
- E2E: auth page rendering and protected dashboard redirect.

## Human setup remaining
- Configure the six `SUPABASE_TEST_*` RLS test variables documented in `docs/CI_SETUP.md` before the review date. Use dedicated test accounts on the non-production `Lite` project.
- The human approved migration `0001` on `Lite`; it is applied. No migration was applied to a real production project.
- Configure confirmed E2E test account secrets to run the authenticated responsive dashboard test; the temporary skip expires 2027-01-18.
