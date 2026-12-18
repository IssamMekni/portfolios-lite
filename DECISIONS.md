# Decisions

## 2026-12-18 - Supabase cloud only

The workflow's Docker/local-Supabase option is overridden for this project. Development and testing use the Supabase cloud service directly. There is no local Supabase stack and no Docker dependency in the product workflow.

## 2026-12-18 - Cloud setup required

Supabase project URL, publishable key, service-role key, OAuth providers and migration credentials must be supplied outside source control.

## 2026-12-18 - Supabase CLI configuration

The CLI configuration was initialized with `supabase init`, but no local stack or Docker database is used. Database workflows target the `lhbazfyekucmxvgovxqq` cloud project through explicit CLI commands.
