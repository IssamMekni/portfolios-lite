# Portfolios Lite - agent rules

Read docs/AGENT_WORKFLOW.md before any task. This file is the short version.

## Always
- Work on one slice at a time, on a branch named in the plan. Create `.ai/tasks/<phase>-<slice>.md` first.
- Layers: app -> features/<x>/service -> features/<x>/repository. Only repositories call Supabase.
- A service may call another feature's service, never its repository.
- Server Actions are thin: auth -> Zod parse -> one service call -> revalidate -> ActionResult.
- Every table has RLS and an RLS test. Never edit a merged migration.
- Templates are pure display components with scoped CSS and designed empty states.
- Check the official docs for the installed version before using a Next.js or Supabase API.
- Run `pnpm check` before every PR. Update PROGRESS.md and DECISIONS.md in the same PR.
- All code, comments, commit messages and docs are in English.
- Use the Supabase cloud project directly. Do not run Supabase locally with Docker.

## Git
- Branches: feature/<name> (one feature only) or chore|infra|fix/<name> (cross-cutting).
- Branches live a few days. Commits are small: lower-case, imperative, <= 72 chars.
- PR before merge, CI green, squash merge, delete branch. Never push to main. Never use --no-verify.

## Never
- Secrets in git. Service-role key outside features/auth/admin.repository.ts.
- Business logic in pages, actions or templates.
- New dependencies without a one-line reason.
- Work outside the current slice.

## Ask the human when
- Behaviour is ambiguous, a key or account is needed, an action is destructive on a remote system,
  or a documented decision looks wrong.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
