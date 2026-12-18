# infra/bootstrap

**Branch:** infra/bootstrap
**Phase:** 0
**Date:** 2026-12-18

## Goal

Create the Next.js foundation, repository folders, operating documents and package scripts required for the first vertical slices.

## Scope
- Create the App Router TypeScript application.
- Add strict TypeScript and Node/pnpm requirements.
- Add the repository folder skeleton.
- Add design tokens and baseline product files.

## Out of scope
- Supabase schema or credentials.
- Authentication and dashboard features.
- Local Docker/Supabase usage.

## Acceptance criteria
- [ ] `pnpm dev` serves a page.
- [ ] `pnpm check` passes.
- [ ] The repository contains no secrets.

## Tests
- Validation: typecheck, lint and build.
