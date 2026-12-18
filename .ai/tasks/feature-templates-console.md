# Console template

**Branch:** feature/templates-console  **Phase:** 2  **Date:** 2026-12-18

## Goal
Implement the Console template using the shared template contract and prove it with fixture, accessibility, contrast, and responsive visual tests.

## Scope
- Add Console accent choices and register the template.
- Implement the responsive Console layout, accessible identity links, about/projects sections, and reduced-motion behavior.
- Add focused rendering and contrast tests plus Playwright visual baselines at 375, 768, and 1280 px.
- Update progress and decisions documentation.

## Out of scope
- Template editor, user-specific previews, template selection persistence, and publishing.
- Changes to the Paper design or shared contract unless required by the Console implementation.

## Steps
1. [x] Read the installed Next.js documentation and existing template conventions relevant to this slice.
2. [x] Implement Console options, template, and scoped styles.
3. [x] Register Console in the template gallery and sample preview route.
4. [x] Add contract, contrast, and responsive visual tests.
5. [x] Run checks, build, and browser visual checks where supported.

## Acceptance criteria
- [x] Console renders full, minimal, and Arabic fixtures with every accent choice.
- [x] The responsive layout matches the 6.4 design at desktop and mobile widths.
- [x] Template styles are scoped; content uses `dir="auto"` and semantic HTML.
- [x] Optional fields have designed absence states; the layout has no horizontal overflow at 320 px.
- [x] Hover/focus and availability pulse respect reduced-motion preferences.
- [x] Every tested text/background pair meets WCAG AA contrast for each accent choice.
- [x] Accent selection changes only the accent; existing Paper output remains unchanged.
- [x] Sample preview and gallery card render Console without client data fetching.

## Tests
- Unit: Console renders the shared fixtures and every option choice without errors.
- Unit: contrast helper verifies every accent choice against relevant foreground/background pairs.
- E2E: sample preview at mobile, tablet, and desktop viewport widths.

## Verification
- `pnpm check` — passed (11 files, 42 tests).
- `pnpm build` — passed.
- `pnpm test:e2e` — passed (5 passed, 1 skipped because dedicated auth credentials are not configured).
- Lighthouse mobile audits passed the workflow thresholds on repeat runs (Console 100 performance, 100 accessibility); one initial performance result was an outlier at 92.
