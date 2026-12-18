# chore/design-tokens

**Branch:** chore/design-tokens
**Phase:** 0
**Date:** 2026-12-18

## Goal

Build the responsive platform shell and shared status UI using the product's design tokens.

## Scope
- Add desktop sidebar and mobile bottom navigation.
- Add the dashboard page header and live status chip.
- Create responsive placeholder dashboard pages for the planned destinations.
- Add focused coverage and document token contrast measurements.

## Out of scope
- Authentication, dashboard data, and business logic.
- Editor-specific navigation.
- Dark mode.

## Steps
1. Review the installed Next.js Link API and the design-token specification.
2. Implement the shared app shell and static dashboard routes.
3. Add a focused accessibility/contrast test and record measurements.
4. Verify at mobile and desktop viewport widths.

## Acceptance criteria
- [x] Sidebar and status chip render on desktop; bottom navigation is usable on mobile.
- [x] Dashboard placeholders are responsive and have headings and navigation labels.
- [x] Focus styling is visible and token contrasts are recorded and tested.
- [x] `pnpm check`, `pnpm build`, and E2E smoke test pass.

## Tests
- [x] Unit: token contrast values.
- [x] E2E: navigation and shell at 360 px and 1280 px, keyboard focus and horizontal overflow.
