# GitHub Actions setup

The workflows are in `.github/workflows/`. Configure the following before relying on cloud-backed
migration or browser-test jobs.

## Repository variable

- `SUPABASE_PROJECT_REF`: project reference for the application/production Supabase project.

## Repository secrets

- `SUPABASE_ACCESS_TOKEN`: Supabase personal access token used by the CLI.

## `supabase-e2e` environment

Use a dedicated non-production Supabase project. Do not point browser or migration tests at the
production project.

Environment variables:

- `SUPABASE_TEST_PROJECT_REF`: project reference for the non-production project.

Environment secrets:

- `SUPABASE_TEST_DB_PASSWORD`: database password for the non-production project.
- `E2E_SUPABASE_URL`: project URL for the non-production project.
- `E2E_SUPABASE_PUBLISHABLE_KEY`: publishable key for the non-production project.

The E2E suite must use test accounts and clean up records it creates.

## `supabase-production` environment

Add a required reviewer before using this environment. The migration workflow pauses for approval
before applying migrations to the production project.

Environment secret:

- `SUPABASE_PRODUCTION_DB_PASSWORD`: database password for the production project.

The GitHub Actions bot also needs permission to push the regenerated database types commit. If
repository rules prevent that push, the migration job fails visibly and the generated types must be
committed through the repository's normal process.

## Branch protection

When remote branch protection is enabled, protect `main` from force pushes and deletion. Require the `CI / Checks` and `Supabase migrations / Migration dry run` status checks before
merging. The migration workflow reports a successful skipped check when a PR does not change
`supabase/`, and runs the cloud dry-run when it does. PRs labeled `run-e2e` run the Playwright
workflow.

This repository currently integrates completed slices into the local `main` without opening PRs, as
requested. Do not push directly to remote `main`; use the review process when remote publishing is
resumed.
