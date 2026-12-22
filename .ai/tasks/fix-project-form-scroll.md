# Project form sheet scrolling

**Branch:** fix/bug-issues  **Phase:** 7.2 follow-up  **Date:** 2026-12-22

## Goal
Keep the project form's fields scrollable inside the side sheet on short screens while keeping its actions visible.

## Scope
- Fix the flex sizing constraints between the sheet, form, and scrolling field area.
- Verify the form retains a fixed action row and scrollable fields.

## Out of scope
- Changing project fields, validation, or save behavior.

## Acceptance criteria
- [x] The project form field area scrolls when taller than the sheet viewport.
- [x] Cancel and save/retry controls remain visible at the bottom.
- [x] `pnpm check` passes.
