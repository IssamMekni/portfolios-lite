# Landing page

**Branch:** chore/landing-page  **Phase:** 6.1  **Date:** 2026-12-22

## Goal
Replace the placeholder home page with the public marketing landing page for Portfolios Lite.

## Scope
- Add the hero with sign-up and example-preview calls to action.
- Show both real template previews using the existing sample preview route.
- Add the three-step explanation, closing CTA, and minimal footer.
- Keep the page usable at 360 px and aligned with the platform visual system.
- Update `PROGRESS.md` and `DECISIONS.md` for this slice.

## Out of scope
- Account settings and profile actions (Phase 6.2).
- New dependencies or changes to the template implementations.

## Acceptance criteria
- [x] Primary CTA links to sign-up; secondary CTA scrolls to the previews.
- [x] Paper and Console previews are visible as real scaled sample routes.
- [x] Three steps, closing CTA, GitHub link, and copyright are present.
- [x] Layout works at 360 px without horizontal scrolling in Playwright.
- [x] `pnpm check` passes.

## Notes
- The Lighthouse threshold is not yet verified because no Lighthouse runner is installed and the local Next.js production build previously hit a Turbopack worker permission failure.
- `e2e/home.spec.ts`: 2 passed, 1 authenticated dashboard test skipped without dedicated credentials.
