# Decisions

## 2026-12-18 - Supabase cloud only

The workflow's Docker/local-Supabase option is overridden for this project. Development and testing use the Supabase cloud service directly. There is no local Supabase stack and no Docker dependency in the product workflow.

## 2026-12-18 - Cloud setup required

Supabase project URL, publishable key, service-role key, OAuth providers and migration credentials must be supplied outside source control.

## 2026-12-18 - Supabase CLI configuration

The CLI configuration was initialized with `supabase init`, but no local stack or Docker database is used. Database workflows target the `lhbazfyekucmxvgovxqq` cloud project through explicit CLI commands.

## 2026-12-18 - Cloud Auth and session refresh

Google and GitHub providers are configured in the cloud project. Next.js 16's `proxy.ts` uses Supabase `getClaims()` to refresh the cookie-backed session. The linked project named `Lite` is used for testing and other non-production work; it is not a live production project despite the workflow environment naming.

## 2026-12-18 - Cloud integration test isolation

RLS and integration tests must use non-production Supabase cloud resources and dedicated test accounts. The human approved using the shared `Lite` project for the initial profiles migration and RLS checks, with the understanding that its `auth.users` trigger creates profiles for every new account in that project. Never target a real production project with these tests.

## 2026-12-18 - Local branch integration

The human requested completed slices be merged directly into the local `main` branch without opening pull requests for now. Do not push `main` to GitHub; keep CI workflows ready for when branches are published under the normal review process.

## 2026-12-18 - Cloud migration deployment approval

Production migrations remain gated through the protected `supabase-production` GitHub environment. The human separately approved applying the initial profiles migration to the non-production `Lite` project, which is complete. This approval does not authorize applying migrations to a real production project.

## 2026-12-18 - Initial profiles migration applied to Lite

The human confirmed that `Lite` is a shared non-production project and approved applying migration `20261218194959_create_profiles.sql` there. The migration is applied and database types were generated; RLS behavior still needs verification with the dedicated test accounts.

## 2026-12-18 - Project migrations required separate approval

Approval for the initial profiles migration did not authorize applying the Projects or image-storage migrations. A dry-run was performed and separate approval was obtained before applying them to `Lite`.

## 2026-12-18 - Project migrations applied to Lite

After separate human approval, migrations `20261218214657_create_projects.sql` and `20261218214659_create_project_images_storage.sql` were applied to the shared non-production `Lite` project. Database types were regenerated and a subsequent dry-run confirmed no pending migrations.

## 2026-12-18 - Draft migration applied to Lite

After separate human approval, migration `20261218221755_create_drafts.sql` was applied to the shared non-production `Lite` project. Database types were regenerated and a subsequent dry-run confirmed no pending migrations.

## 2026-12-18 - Check private preview ownership before streaming

With Next.js Cache Components, a request-time `notFound()` inside a streamed page can retain HTTP 200 after the shell starts. The Proxy checks the authenticated user's draft ownership through the drafts service/repository before the preview route streams, returning a private, no-store 404 for invalid or foreign draft IDs; the page also performs its own owner-scoped read.

## 2026-12-18 - Retain replaced avatar files

Avatar uploads use unique owner-scoped paths. Replaced avatar files are not deleted in v1 because published snapshots may still reference their public URLs; a future cleanup job can remove unreferenced files.

## 2026-12-18 - Defer cloud RLS test execution

Cloud RLS test execution for profiles, projects, and drafts is deferred so implementation can continue. Keep the tests enabled and require dedicated test accounts when they are run; revisit by 2027-01-18 and before any real production deployment.

## 2026-12-18 - Authenticated E2E setup

Authenticated dashboard, Projects, draft lifecycle, and editor-preview E2E tests are skipped when the dedicated non-production test account is not configured. Configure `E2E_TEST_USER_EMAIL` and `E2E_TEST_USER_PASSWORD` in the `supabase-e2e` environment; remove this temporary skip by 2027-01-18.

## 2026-12-18 - Username claims and profile autosave

Availability checks are advisory; the profile table's unique username constraint is authoritative, and a concurrent conflict returns `USERNAME_TAKEN`. Main-profile autosave is debounced by 800 ms and tracks revisions so an older response cannot mark newer edits as saved; failures expose a retry action.

## 2026-12-18 - Platform token contrast

The WCAG relative-luminance check in `__tests__/tokens.test.ts` measures ink/canvas 16.96:1, muted/surface 7.73:1, subtle/surface 4.83:1, accent/surface 6.29:1, live/live-soft 4.57:1, warn/warn-soft 4.51:1, and danger/surface 6.47:1. All tested text pairs meet the 4.5:1 AA threshold.

## 2026-12-18 - Sample preview not-found status

With Next.js Cache Components, the prerendered shell starts streaming with HTTP 200 before a request-time template ID check runs. Unknown sample template IDs therefore render the not-found UI and `noindex` metadata with a 200 status; the E2E test verifies the visible not-found UI. A hard 404 would require validating the ID before streaming, such as in Proxy.

## 2026-12-18 - Template Lighthouse verification

The Paper and Console production previews pass the workflow's mobile Lighthouse thresholds on repeat runs: performance is at least 95 and accessibility is 100. Performance varied between audits in this environment, so repeat an outlier before changing template code based on its score.

## 2026-12-18 - Stable Playwright template screenshots

Playwright starts Next.js with `PLAYWRIGHT_TEST=1` so the development indicator does not appear in visual snapshots. The setting is limited to the E2E server; normal development retains the indicator.

## 2026-12-19 - Per-portfolio project references

Portfolio Projects tabs reuse the existing `draft_projects` table; project content remains shared in the user's library, while draft references own their independent order. Reordering uses one bulk upsert after service-level ownership and set validation, so Phase 4.3 needs no schema migration.

## 2026-12-19 - Template selection fallback

Draft reads resolve stored template IDs through the registry, which warns and falls back to Paper for unknown values. Stored options are normalized to the resolved template's registered choices, while saves validate the selected template's exact option keys and choices.

## 2026-12-19 - Retain project images referenced by published snapshots

Project image files are not deleted when a project image is replaced or its project is deleted. Published portfolios store resolved image URLs in immutable snapshots, so removing the source object would break the live page until the owner republishes. This is a v1 storage-retention limitation; a future cleanup job may remove files no longer referenced by any live snapshot.

## 2026-12-21 - Publishing UI path invalidation

Publishing, unpublishing, and deleting the live portfolio invalidate the affected public username path with Next.js `revalidatePath`, plus the dashboard layout for refreshed status. The editor refreshes live status when opening the publish flow so shared-project edits are reflected before update.

## 2026-12-22 - Dashboard request-time rendering

With Next.js 16 Cache Components and Partial Prefetching, dashboard and private preview data reads run after `await io()` inside Suspense boundaries. This keeps request-dependent auth/database work out of the prerendered shell and avoids unstable current-time reads during prefetch.

## 2026-12-22 - Cache public portfolio snapshots by username

The public username page and Open Graph image read only the validated published snapshot through a cookie-less Supabase client. The service caches results with `use cache` and a per-username tag; publish, unpublish, live portfolio deletion, and username changes expire affected tags with `updateTag` and invalidate their paths. Unknown or malformed snapshots return not found, and unknown stored template IDs use the registry's Paper fallback.

## 2026-12-22 - Landing page template previews

The marketing home page reuses `TemplateCard` and the static `/preview/sample/{templateId}` routes for Paper and Console. This keeps the public examples on the same template components used by portfolio previews without adding client-side template rendering.

## 2026-12-22 - Account deletion cleanup order

Account deletion recursively removes the user's files from the `avatars` and `project-images` buckets before deleting the Supabase Auth user, because Auth deletion is blocked while that user owns Storage objects. The service-role key is read only in the server-only auth admin repository. Account settings signs out the current device after deletion; regular sign out also uses local scope to match the settings copy.

## 2026-12-22 - Account settings cloud verification

Username change and deletion are covered by service/component tests, but the URL transition and cascade/storage cleanup require a dedicated non-production account. Do not run deletion against a real account; complete the cloud journey when the dedicated credentials are configured.

## 2026-12-22 - Username length

Usernames may contain up to 100 characters. The validation schema and profile database constraint enforce the same 3–100 character rule, and the database change is delivered as a new migration because merged migrations are immutable.

## 2026-12-22 - Duplicate email sign-up feedback

When Supabase Auth returns an obfuscated existing-user response with an empty `identities` list, sign-up reports that the email is already in use. This is an intentional product choice to tell the user to log in instead of claiming a confirmation email was sent; Supabase's default behavior is designed to avoid revealing account existence.

## 2026-12-22 - Onboarding request-time profile read

The onboarding route reads the current Supabase session to load the user's profile, so it calls `await io()` inside its existing Suspense child before the profile service. This keeps Supabase Auth's session expiry comparison out of the prerendered shell, matching the other authenticated dashboard routes.
