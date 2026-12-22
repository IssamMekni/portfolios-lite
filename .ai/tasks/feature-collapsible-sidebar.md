# Collapsible dashboard sidebar

**Branch:** fix/bug-issues  **Phase:** 7.2 follow-up  **Date:** 2026-12-22

## Goal
Let dashboard users collapse the desktop sidebar to an icon-only rail and expand it again.

## Scope
- Add an accessible sidebar toggle for desktop navigation.
- Keep navigation icons visible and provide accessible names while collapsed.
- Preserve the current mobile navigation layout.

## Out of scope
- Persisting the collapsed state across reloads or devices.

## Acceptance criteria
- [ ] The desktop sidebar toggles between labeled and icon-only widths.
- [ ] Collapsed navigation links and toggle remain accessible by name.
- [ ] Mobile navigation remains unchanged.
- [ ] `pnpm check` passes.
