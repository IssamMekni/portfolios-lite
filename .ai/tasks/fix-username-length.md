# Username length

**Branch:** fix/username-length **Phase:** follow-up fix **Date:** 2026-12-22

## Goal

Allow usernames up to 100 characters consistently across validation, forms, and the database.

## Scope

- Update username schema and both username form limits/help text.
- Add a migration that replaces the profile username format check with a 100-character pattern.
- Update the documented username rule and add schema coverage for 100 and 101 characters.

## Out of scope

- Changing username character rules, reserved names, or existing usernames.

## Acceptance criteria

- [ ] Usernames of 3 through 100 characters pass; 101 characters fail.
- [ ] Onboarding and settings inputs permit 100 characters.
- [ ] Database constraint allows the same maximum length.
- [ ] `pnpm check` passes.
