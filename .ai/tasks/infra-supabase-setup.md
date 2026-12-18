# infra/supabase-setup

**Branch:** infra/supabase-setup
**Phase:** 0
**Date:** 2026-12-18

## Goal

Configure the application to use the Supabase cloud project directly.

## Scope
- Initialize Supabase CLI configuration.
- Add server, browser and cookie-less public clients.
- Add the shared ActionResult type.
- Configure local environment variables.

## Out of scope
- Docker or the local Supabase stack.
- OAuth provider implementation.
- Database migrations.

## Acceptance criteria
- [ ] A server component can run a trivial request against the cloud project.
- [ ] Session cookies refresh correctly in later authentication slices.
- [ ] No secrets are committed.

## Human setup remaining
- Enable Google and GitHub providers.
- Add redirect URLs for local and deployed environments.
