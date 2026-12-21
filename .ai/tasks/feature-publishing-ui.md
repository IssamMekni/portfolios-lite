# Publishing controls and live status

**Branch:** feature/publishing-ui **Phase:** 5.2 **Date:** 2026-12-19

## Goal

Expose publishing readiness and live status throughout the portfolio dashboard and editor, with accessible confirmation and success flows.

## Scope

- Add a publish menu and readiness dialog to the editor, including blockers, warnings, replacement notice, copy/open actions, and success feedback.
- Show live/not-published/changed status on portfolio entries and the dashboard overview card.
- Add overview Copy, Open, and Update live site actions.
- Ensure deleting the live draft unpublishes it only after the user confirms the named consequence.
- Refresh status after publish, unpublish, delete, and editor changes.
- Add focused component/service tests and update progress/decisions.

## Out of scope

- Public portfolio route, metadata, and Open Graph image (Phase 5.3).
- Account settings and deletion (Phase 6).
- Applying migration 0005 or running cloud RLS tests without separate approval.

## Steps

1. [ ] Review exact dashboard/editor flows and current dialog, action, and deletion patterns.
2. [ ] Add reusable live status and publish checklist UI with keyboard-accessible field navigation.
3. [ ] Wire editor publish/update/unpublish and status refresh actions.
4. [ ] Add dashboard overview live card and portfolio status indicators.
5. [ ] Integrate explicit live-draft unpublish confirmation with deletion and invalidate the public path.
6. [ ] Add focused tests and run `pnpm check` and `pnpm build`.

## Acceptance criteria

- [ ] Each publishing state is represented accurately: not live, live/up-to-date, live/changed, and another portfolio live.
- [ ] Publish blockers prevent submission and focus/navigate to the corresponding editor field.
- [ ] Warnings allow publishing; successful publish exposes Copy and Open actions with an announced, focused result.
- [ ] Update, unpublish, and live-draft deletion refresh the public URL and dashboard state.
- [ ] Deleting a live draft requires confirmation that names both the portfolio and unpublish consequence.

## Tests

- Component tests cover readiness states, dialogs, status chips, clipboard/error handling, and destructive confirmation.
- Unit tests cover live-draft deletion unpublishing before the draft is removed.
- Cloud RLS remains deferred until the migration is separately approved and dedicated test credentials are available.

## Current status

- Planned from local `main`; no implementation or remote operation has started.
