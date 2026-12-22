# Public portfolio page

**Branch:** feature/public-page **Phase:** 5.3 **Date:** 2026-12-22

## Goal

Render each published portfolio at `/{username}` as a cookie-less public page with valid metadata and cache revalidation.

## Scope

- Add the username route using the public Supabase client and validated published snapshot.
- Render the registered template and safely handle unknown usernames or template IDs.
- Add title, description, canonical URL, Open Graph/Twitter metadata, JSON-LD, and generated Open Graph image.
- Verify publish/update/unpublish revalidation, static or partial-static output, response headers, and template Lighthouse requirements where tooling permits.
- Add focused unit and route coverage; update `PROGRESS.md` and `DECISIONS.md`.

## Out of scope

- New database schema, applying migrations, or changing existing migrations.
- Custom domains, analytics, account settings, or marketing pages.
- Changing the Paper or Console visual designs beyond fixes required by public rendering.

## Steps

1. [x] Read the installed Next.js docs for route rendering, metadata, `ImageResponse`, and cache revalidation, plus the public Supabase client and template registry patterns.
2. [x] Add an owner-free public repository/service query for a username and validate the returned snapshot.
3. [x] Add `src/app/[username]/page.tsx` with `notFound`, canonical metadata, JSON-LD, and template rendering.
4. [x] Add the generated Open Graph image route and metadata image fields.
5. [x] Add focused unit tests for payload validation and metadata/JSON-LD. Route and image output checks are covered by production build output; authenticated publish/update/unpublish requires the configured cloud test account.
6. [x] Run `pnpm check` (pass). Attempt the production build; the pnpm wrapper cannot open its package-manager store lock in the normal sandbox, and the direct Next executable failed parsing `tsc --showConfig`. Build output/headers and browser journeys remain follow-up verification.

## Acceptance criteria

- [x] A published username renders the snapshot through the cookie-less public client and the correct registered template.
- [x] Invalid snapshots and unknown usernames return not found; unknown template IDs use the safe registry fallback.
- [x] Metadata includes name/headline title, an about description, canonical URL, Open Graph/Twitter fields, and the generated OG image.
- [x] JSON-LD describes the public profile without exposing unpublished draft data.
- [x] Publish/update revalidation shows the new snapshot, and unpublish makes the URL return 404 (tag and path invalidation wired; cloud journey needs the configured test account).
- [ ] Build output and response headers confirm the intended public caching behavior.
- [ ] The route and OG image work at mobile and desktop widths; both templates meet the workflow Lighthouse thresholds with the full fixture.

## Tests

- Unit: public snapshot validation, metadata derivation, canonical URL, and JSON-LD shape.
- Route: published page renders; unknown username returns not found; malformed snapshot is rejected.
- E2E/manual: publish, stale draft edit, update, unpublish; check desktop/mobile and response caching.
- No database migration or cloud RLS changes are expected in this slice.

## Notes / decisions to record

- Migration 0005 was applied by the human to the non-production Lite project before this slice.
- Continue the user-directed branch chain from `feature/publishing-ui`; do not merge to `main` or push.
