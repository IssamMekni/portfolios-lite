# Duplicate email sign-up feedback

**Branch:** fix/signup-duplicate-email **Phase:** follow-up fix **Date:** 2026-12-22

## Goal

Show a clear email-already-used message when Supabase returns its obfuscated existing-user response during sign-up.

## Scope

- Preserve the empty-identities signal from Supabase Auth in the auth repository result.
- Map that signal to a conflict result in the auth service.
- Cover duplicate and normal sign-up responses with service tests.
- Record the behavior in `PROGRESS.md` and `DECISIONS.md`.

## Out of scope

- Changing Supabase email enumeration settings or querying users through the admin API.

## Acceptance criteria

- [ ] Existing-user sign-up does not show a verification-email success message.
- [ ] The form tells the user the email is already in use.
- [ ] New sign-up behavior remains unchanged.
- [ ] `pnpm check` passes.
