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
- [x] Supabase Auth responds through the configured cloud project.
- [x] The Next.js Proxy calls `getClaims()` and forwards Supabase cookie/cache updates.
- [x] Local environment values remain ignored and are not committed.

## Tests
- [x] `pnpm check`
- [x] `pnpm build`
- [x] `pnpm test:e2e` against the cloud-backed Proxy

Authenticated refresh-cookie coverage will be added with the auth sign-in flow.
