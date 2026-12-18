# Decisions

## 2026-12-18 - Supabase cloud only

The workflow's Docker/local-Supabase option is overridden for this project. Development and testing use the Supabase cloud service directly. There is no local Supabase stack and no Docker dependency in the product workflow.

## 2026-12-18 - Cloud setup required

Supabase project URL, publishable key, service-role key, OAuth providers and migration credentials must be supplied outside source control.

## 2026-12-18 - Supabase CLI configuration

The CLI configuration was initialized with `supabase init`, but no local stack or Docker database is used. Database workflows target the `lhbazfyekucmxvgovxqq` cloud project through explicit CLI commands.

## 2026-12-18 - Cloud Auth and session refresh

Google and GitHub providers are configured in the cloud project. Next.js 16's `proxy.ts` uses Supabase `getClaims()` to refresh the cookie-backed session, and remote database commands explicitly target the configured project.

## 2026-12-18 - Cloud integration test isolation

RLS and integration tests must use a dedicated non-production Supabase cloud project. Do not run destructive integration tests against the configured application project.
