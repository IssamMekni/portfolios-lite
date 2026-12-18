# infra/ci-pipeline

**Branch:** infra/ci-pipeline
**Phase:** 0
**Date:** 2026-12-18

## Goal

Run the app's quality checks in GitHub Actions and provide gated cloud migration and browser-test workflows.

## Scope
- Add CI for typecheck, lint, unit tests and build.
- Add remote migration dry-run and approval-gated deployment workflow.
- Add Playwright workflow for main and manual/label-triggered runs.
- Add the pull request template and document required GitHub settings.

## Out of scope
- Applying migrations to a cloud project before the protected environment is configured.
- RLS integration tests without a dedicated non-production Supabase project.
- Vercel deployment setup.

## Steps
1. Add the general CI workflow.
2. Add the cloud migrations workflow with a protected deployment environment.
3. Add the cloud-backed E2E workflow and PR template.
4. Document required secrets and branch protection settings.
5. Run local CI-equivalent validation.

## Acceptance criteria
- [x] GitHub CI runs typecheck, lint, unit tests and build on pushes and pull requests.
- [x] Migration changes have a remote dry-run workflow; live push requires environment approval.
- [x] E2E can run on main, manually, or by the `run-e2e` PR label.
- [x] Required secrets and branch protection settings are documented.

## Tests
- [x] Local: `pnpm check`, `pnpm build`, `pnpm test:e2e`.
- [x] Workflow validation: Prettier and actionlint.

## Human setup remaining
- Configure the GitHub values and protected environments in `docs/CI_SETUP.md`.
- The user has paused PRs; CI was verified on a branch push instead.
- The remote migration dry-run and E2E cloud workflow require the dedicated test project and environment values in `docs/CI_SETUP.md`.
