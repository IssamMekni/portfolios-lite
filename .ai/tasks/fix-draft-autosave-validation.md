# Draft editor autosave validation

**Branch:** fix/bug-issues  **Phase:** 4.2 follow-up  **Date:** 2026-12-22

## Goal
Resolve draft save validation mismatches and make nested general-info and project validation errors visible on their corresponding editor fields.

## Scope
- Inspect the draft general-info save action, validation schema, editor error mapping, and regression tests.
- Accept Supabase timestamps with explicit UTC offsets in all draft concurrency actions.
- Return nested general-info and project validation errors at the matching field in draft actions and the main profile action.
- Add focused regression coverage for an invalid general-info field and a successful retry after correction.
- Update progress and decisions only if the fix changes documented status or a product decision.

## Out of scope
- Changing draft validation rules or autosave timing.
- Database or RLS changes.

## Acceptance criteria
- [ ] Invalid general-info input identifies the corresponding editor field.
- [ ] Invalid project input identifies the corresponding project field.
- [ ] Invalid main-profile input identifies the corresponding profile field.
- [ ] Correcting the field and retrying saves the draft.
- [ ] Supabase timestamps with explicit UTC offsets pass the optimistic-concurrency schema.
- [ ] Existing draft autosave behavior remains intact.

## Findings
- Supabase `timestamptz` values may include an explicit offset such as `+00:00`; the save schemas previously accepted only `Z` timestamps. This rejected saves before the repository was called.
- General-info validation issues also need to map from `general.<field>` to the editor's field key.
