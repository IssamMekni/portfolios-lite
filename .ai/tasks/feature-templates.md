# feature/templates

**Branch:** feature/templates
**Phase:** 2
**Date:** 2026-12-18

## Goal

Prove the template contract with a complete Paper template, sample preview route, shared rendering helpers, and a template gallery card.

## Scope
- Define template data, option, and registry types; implement fixtures for full, minimal, and Arabic content.
- Add shared template helpers for initials, deterministic project patterns, and accent contrast.
- Implement the Paper template and its scoped styles, responsive layout, optional-field states, and accessibility requirements.
- Add the sample preview route and a non-interactive template gallery card.
- Add contract and contrast tests for every fixture and accent choice.

## Out of scope
- Console template.
- User-specific draft previews or editing.
- Template selection persistence and portfolio creation.
- Production publishing and public username routes.

## Steps
1. [x] Read the installed Next.js documentation and existing UI/template conventions relevant to this slice.
2. [x] Implement the shared template contract, fixtures, and helpers.
3. [x] Implement Paper and the sample route/card using the shared contract.
4. [x] Add focused rendering and color-contrast tests.
5. [x] Run checks, build, and browser visual checks where supported.

## Acceptance criteria
- [x] Paper renders full, minimal, and Arabic fixtures with all accent choices.
- [x] Template styles are scoped; content uses `dir="auto"` and semantic HTML.
- [x] Empty optional fields have designed states and the layout has no horizontal overflow at 320 px.
- [x] Shared helpers are deterministic and the contrast tests verify AA contrast for each accent choice.
- [x] The sample preview route and gallery card render Paper without client data fetching.

## Tests
- Unit: template registry/contract renders all fixtures and option choices without errors.
- Unit: contrast helper verifies every accent choice against relevant foreground/background pairs.
- E2E: sample preview at mobile, tablet, and desktop viewport widths; invalid IDs render the not-found UI.

## Verification
- `pnpm check` — passed (10 files, 37 tests).
- `pnpm build` — passed.
- `pnpm test:e2e` — passed (4 passed, 1 skipped because dedicated auth credentials are not configured).
- Lighthouse mobile audits passed the workflow thresholds on repeat runs (Paper 99–100 performance, 100 accessibility); one initial performance result was an outlier at 83.
