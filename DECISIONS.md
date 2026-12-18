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

## 2026-12-18 - Local branch integration

The human requested completed slices be merged directly into the local `main` branch without opening pull requests for now. Do not push `main` to GitHub; keep CI workflows ready for when branches are published under the normal review process.

## 2026-12-18 - Cloud migration deployment approval

The migration workflow applies schema changes only through the protected `supabase-production` GitHub environment. Configure required reviewers there before enabling the workflow; do not apply migrations directly from a developer machine.

## 2026-12-18 - Platform token contrast

The WCAG relative-luminance check in `__tests__/tokens.test.ts` measures ink/canvas 16.96:1, muted/surface 7.73:1, subtle/surface 4.83:1, accent/surface 6.29:1, live/live-soft 4.57:1, warn/warn-soft 4.51:1, and danger/surface 6.47:1. All tested text pairs meet the 4.5:1 AA threshold.
