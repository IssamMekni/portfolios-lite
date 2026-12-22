# Portfolios Lite — Agent Workflow

**Version:** 1.0 · **Date:** 2026-12-18 · **Owner:** Ximo (solo developer)
**Audience:** an AI coding agent (Codex / Claude Code) that builds the project end to end, and the human who supervises it.
**Save as:** `docs/AGENT_WORKFLOW.md` in the new repository. Treat it as the baseline. Do not change a decision in it unless the human asks.

---

## 0. How to use this file

1. Read sections 1–4 once. They define _what_ is being built and the rules that never change.
2. Sections 5–6 define the visual and UX design. They are binding, not suggestions.
3. Sections 7–8 define how to work: Git, the task loop, and when to stop and ask.
4. Section 9 is the plan. Work through the phases **in order**. Each phase is split into slices. One slice = one branch = one pull request.
5. Section 13 lists the few open questions. Each has a default. Use the default and keep going unless the human answers differently.
6. The appendices hold ready-to-copy files: `AGENTS.md`, the task-file template, the PR template, and the reserved-username list.

---

## 1. Product definition

### 1.1 One sentence

Portfolios Lite lets a developer fill in their information once, create one or more portfolio versions from two ready-made templates, and publish exactly one of them at `/<username>`.

### 1.2 Scope

| In scope                                                          | Out of scope (do not build, do not stub)                    |
| ----------------------------------------------------------------- | ----------------------------------------------------------- |
| Email/password, Google and GitHub sign-in (Supabase Auth)         | Template contributions from other developers                |
| Main profile (general information)                                | Marketplace, pricing, payments, hearts, usage counters      |
| Shared **project library**                                        | `template-sdk`, CLI, `templates-private`, Backend Proxy     |
| Multiple portfolio versions per user (internally called _drafts_) | Sandbox, Vue/Svelte support                                 |
| Two templates: **Paper** and **Console**                          | Custom domains, subdomains                                  |
| Live preview, autosave, desktop/mobile preview                    | Analytics and visit counters                                |
| Publish, update live site, unpublish, switch the live portfolio   | Dark mode for the platform UI (tokens must allow it later)  |
| English only                                                      | i18n, RTL UI (user-written text still uses `dir="auto"`)    |
| One repository                                                    | Docker in the product (see 2.1 note about the Supabase CLI) |

### 1.3 Personas

- **Visitor:** opens `/<username>` and reads a fast, accessible page.
- **Builder:** a developer who wants a good portfolio in under five minutes and may keep a second version for a different job target.
- **Owner (Ximo):** builds and maintains everything alone.

### 1.4 Success criteria

- A new user can go from sign-up to a published portfolio in **under 5 minutes** without reading any help text.
- The published page scores **≥ 95 Performance, 100 Accessibility, 100 SEO** in Lighthouse (mobile) for both templates.
- Editing never risks showing half-typed text on the live page (see the snapshot rule in 3.2).
- Every table has Row Level Security, and the tests prove that one user cannot read or write another user's data.

---

## 2. Technical decisions

### 2.1 Inherited unchanged from Portfolios

| Area                  | Decision                                                                                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework             | Next.js (App Router, TypeScript strict) on Vercel                                                                                                           |
| Backend               | Supabase: Postgres, Auth, Storage                                                                                                                           |
| Runtime               | Node.js 22 LTS (`.nvmrc` = `22`, `engines.node >= 22`)                                                                                                      |
| Package manager       | pnpm, pinned through `packageManager` (use pnpm 9 like `platform`)                                                                                          |
| Other tools           | Latest stable versions of everything else (decision of Oct 2026)                                                                                            |
| Architecture          | Strict layers: `app/` → `features/<name>/service` → `features/<name>/repository`                                                                            |
| Feature-based folders | Each feature owns its service, repository, schema, types and components                                                                                     |
| Cross-feature rule    | A service may call another feature's **service**, never its repository                                                                                      |
| Raw vs clean types    | `database.types.ts` is used **only** inside repositories, which map rows to clean types                                                                     |
| Migrations            | SQL files in `supabase/migrations/`, never edited by hand in the dashboard; PR runs `--dry-run`, merge to `main` runs `db push`, then types are regenerated |
| RLS                   | Enabled on every table, no exceptions                                                                                                                       |
| Tests                 | Vitest (unit and integration) in `__tests__/` mirroring `src/features/`; Playwright E2E in `e2e/`                                                           |
| Rendering             | Public page is static HTML served from the Vercel CDN and refreshed by on-demand revalidation                                                               |
| Git                   | Branch conventions in section 7                                                                                                                             |

> **Cloud-only Supabase.** This project uses the Supabase cloud service directly. Do not start a local Supabase stack, use Docker for Supabase, or run `db reset`. Use a separate non-production cloud project for integration and RLS tests.

### 2.2 Changed for Lite (and why)

| #   | Change                                                                                                 | Reason                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| C1  | **One repository** named `portfolios-lite`. No `template-sdk`, `cli`, `templates`.                     | Nothing is shared with outside developers.                                                                               |
| C2  | **Six features** instead of four: `auth`, `profiles`, `projects`, `drafts`, `publishing`, `templates`. | Projects and publishing are now first-class concepts. `templates` is a static registry only, with no repository.         |
| C3  | **Publishing creates a snapshot** (`published_portfolios`). The public page reads only that table.     | The dashboard autosaves. Without a snapshot, half-typed text would go live. It also makes the public query a single row. |
| C4  | **Revalidate on publish, update, unpublish and username change**, not on every save.                   | Follows from C3.                                                                                                         |
| C5  | **Server Actions** replace `app/api/*` route handlers.                                                 | Idiomatic in the App Router. They play the same role: thin, no business logic.                                           |
| C6  | **No `DashboardForm` per template.** One dashboard for all templates.                                  | Already decided in Oct 2026. Templates are pure display components.                                                      |
| C7  | **No `next-intl`, no `[locale]` segment.**                                                             | English only.                                                                                                            |
| C8  | **Edge Runtime dropped** for the public page.                                                          | The page is static HTML from the CDN, so Edge gives no benefit and limits libraries.                                     |
| C9  | **UI says "Portfolio", code says `draft`.**                                                            | A live one is not a "draft". See section 13.                                                                             |

---

## 3. Domain model

### 3.1 Concepts

- **Main profile:** the account-level general information. It only seeds new portfolios.
- **Project library:** all projects the user owns. This is the single source of truth for project content.
- **Portfolio (draft):** a named version with its own template, its own copy of the general information, and a selected, ordered list of library projects.
- **Published portfolio:** a frozen snapshot of one portfolio. A user has at most one.

### 3.2 Rules (the heart of the product)

| Rule | Behaviour                                                                                                                                                                                                                                     |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1   | **General information is copied.** Creating a portfolio copies the main profile's general info into `drafts.general`. After that the two never sync. Editing a portfolio never changes the main profile, and the reverse is also true.        |
| R2   | **Projects are shared, not copied.** A portfolio stores only references (`draft_projects`) plus its own ordering. Editing a project from inside any portfolio edits the library record, so every portfolio that uses it changes.              |
| R3   | Removing a project from a portfolio only deletes the reference. Deleting a project from the library deletes it everywhere, after a confirmation that shows how many portfolios use it.                                                        |
| R4   | The order of projects is **per portfolio** (`draft_projects.position`). The library has its own order (`projects.position`).                                                                                                                  |
| R5   | A user has **at most one published portfolio**. Publishing another one replaces it.                                                                                                                                                           |
| R6   | Publish **freezes** the portfolio: general info, template, options and the current content of its projects are written to `published_portfolios.payload`. Later edits do not touch the live page until the user chooses **Update live site**. |
| R7   | "Unpublished changes" is computed by hashing the freshly built payload and comparing it with `content_hash`. It also catches edits made to a shared project from another portfolio.                                                           |
| R8   | Deleting the live portfolio unpublishes it first, after an explicit confirmation.                                                                                                                                                             |
| R9   | A portfolio can be duplicated. The copy gets its own general info, the same project references and the same template. It is never live.                                                                                                       |
| R10  | Saving is lenient (a half-filled form can be saved). Publishing is strict (required fields must be valid). Two Zod schemas exist for this reason.                                                                                             |

### 3.3 Validation

**General info** (`generalInfoDraftSchema` for saving, `generalInfoPublishSchema` for publishing)

| Field          | Save                                                                        | Publish                                            |
| -------------- | --------------------------------------------------------------------------- | -------------------------------------------------- |
| `name`         | string ≤ 60                                                                 | required, ≥ 1                                      |
| `headline`     | string ≤ 100                                                                | required, ≥ 1                                      |
| `about`        | string ≤ 1200, plain text, blank line = new paragraph                       | optional                                           |
| `location`     | string ≤ 60                                                                 | optional                                           |
| `contactEmail` | empty or valid email                                                        | empty or valid email                               |
| `links`        | max 6, `{ kind: github \| linkedin \| x \| website \| other, label?, url }` | each `url` must start with `http://` or `https://` |
| `avatarPath`   | storage path or null                                                        | optional                                           |
| `availability` | `{ open: boolean, text: string ≤ 60 }`                                      | optional                                           |

**Project:** `title` 1–80 (required), `description` ≤ 500, `liveUrl` and `repoUrl` http(s) only, `imagePath` optional, `tags` ≤ 6 items of ≤ 24 characters.
**Limits:** 5 portfolios per user, 30 projects per user, images ≤ 2 MB (`jpeg`, `png`, `webp`).
**Username:** 3–100 characters, `^[a-z0-9]([a-z0-9-]{1,98})[a-z0-9]$`, stored lower-case, not in the reserved list (Appendix D).
**Security:** user text is rendered as React text (escaped). No HTML and no Markdown in v1. Reject any URL whose protocol is not `http` or `https`.

### 3.4 Schema (write as separate migrations, in this order)

```sql
-- 0001_create_profiles.sql
create extension if not exists citext;

create function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username citext unique,
  general jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_lowercase check (username is null or username::text = lower(username::text)),
  constraint username_format check (username is null or username::text ~ '^[a-z0-9]([a-z0-9-]{1,98})[a-z0-9]$')
);
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, general)
  values (new.id, jsonb_build_object('name', coalesce(new.raw_user_meta_data->>'full_name', '')));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_username_available(candidate text) returns boolean
language sql security definer set search_path = '' stable as $$
  select not exists (select 1 from public.profiles where username = lower(candidate)::citext);
$$;

alter table public.profiles enable row level security;
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
```

```sql
-- 0002_create_projects.sql
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  live_url text,
  repo_url text,
  image_path text,
  tags text[] not null default '{}',
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_user_idx on public.projects(user_id, position);
create trigger projects_updated before update on public.projects
  for each row execute function public.set_updated_at();
alter table public.projects enable row level security;
create policy "projects_owner_all" on public.projects
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
```

```sql
-- 0003_create_storage_buckets.sql
-- Two public-read buckets: avatars, project-images.
-- Write, update and delete only inside the folder named after the user's id: {user_id}/{uuid}.{ext}
-- Policy check: (storage.foldername(name))[1] = auth.uid()::text
```

```sql
-- 0004_create_drafts.sql
create table public.drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  template_id text not null,
  template_options jsonb not null default '{}'::jsonb,
  general jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index drafts_user_idx on public.drafts(user_id, updated_at desc);
create trigger drafts_updated before update on public.drafts
  for each row execute function public.set_updated_at();

create table public.draft_projects (
  draft_id uuid not null references public.drafts(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  position int not null,
  primary key (draft_id, project_id)
);

alter table public.drafts enable row level security;
alter table public.draft_projects enable row level security;
create policy "drafts_owner_all" on public.drafts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- The with check clause is critical: it stops a user from attaching somebody else's project.
create policy "draft_projects_owner_all" on public.draft_projects
  for all
  using (exists (select 1 from public.drafts d where d.id = draft_id and d.user_id = auth.uid()))
  with check (
    exists (select 1 from public.drafts d where d.id = draft_id and d.user_id = auth.uid())
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = auth.uid())
  );
```

```sql
-- 0005_create_published_portfolios.sql
create table public.published_portfolios (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  username citext not null unique,
  draft_id uuid references public.drafts(id) on delete set null,
  template_id text not null,
  payload jsonb not null,
  content_hash text not null,
  published_at timestamptz not null default now()
);
alter table public.published_portfolios enable row level security;
create policy "published_select_public" on public.published_portfolios for select using (true);
create policy "published_owner_write" on public.published_portfolios
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
```

`payload` shape (validated with Zod before writing and before rendering):

```ts
type PublishedPayload = {
  general: GeneralInfo; // publish-strict version
  options: Record<string, string>; // e.g. { accent: "vermilion" }
  projects: Array<{
    // already ordered
    id: string;
    title: string;
    description: string;
    liveUrl: string | null;
    repoUrl: string | null;
    imageUrl: string | null; // absolute public URL resolved at publish time
    tags: string[];
  }>;
};
```

`content_hash` = SHA-256 of the canonical JSON of the payload (keys sorted, no whitespace). The function is pure and unit-tested.

### 3.5 Concurrency and storage edge cases

- **Two tabs.** Every update sends `expectedUpdatedAt`. The repository adds `.eq('updated_at', expected)`. Zero rows updated means a conflict. The UI then shows "This was changed in another tab. Reload to continue." with a Reload button. Last write never silently wins.
- **Images and the snapshot.** The live snapshot stores image URLs. If an image file were deleted when the user replaced it, the live page would show a broken image until the next publish. Therefore: file names are unique (`{uuid}.{ext}`), and **files are never deleted on replace or on project delete in v1**. Record this in `DECISIONS.md` as a known limitation with a future cleanup job.
- **Username change.** The service updates `profiles.username`, then `published_portfolios.username` if a row exists, then revalidates both the old and the new path. The old URL returns 404.
- **Account deletion.** Needs the service-role key. That key may appear in exactly one server-only module (`features/auth/admin.repository.ts`). Cascades remove all rows. The service also removes the user's storage folders.

---

## 4. Architecture

### 4.1 Repository layout

```
portfolios-lite/
├── .github/
│   ├── workflows/{ci.yml, migrations.yml, e2e.yml}
│   └── pull_request_template.md
├── .ai/tasks/                      one task file per branch (Appendix B)
├── AGENTS.md  PROGRESS.md  DECISIONS.md
├── docs/AGENT_WORKFLOW.md          this file
├── supabase/{migrations/, config.toml, seed.sql}
├── src/
│   ├── app/                        presentation and routing only
│   │   ├── (marketing)/page.tsx                       landing
│   │   ├── (auth)/{login,signup}/page.tsx
│   │   ├── auth/callback/route.ts                     OAuth code exchange
│   │   ├── onboarding/page.tsx
│   │   ├── (dashboard)/dashboard/{page.tsx, portfolios/page.tsx, projects/page.tsx, profile/page.tsx, settings/page.tsx}
│   │   ├── (editor)/dashboard/portfolios/[id]/page.tsx   full-screen editor, no sidebar
│   │   ├── preview/[draftId]/page.tsx                 authenticated, noindex, used by the editor iframe
│   │   ├── preview/sample/[templateId]/page.tsx       sample data, used by gallery thumbnails
│   │   └── [username]/page.tsx                        public page (static + on-demand revalidation)
│   ├── features/
│   │   ├── auth/       service, repository, admin.repository, schema, types, components
│   │   ├── profiles/   service, repository, schema, types, components
│   │   ├── projects/   service, repository, schema, types, components
│   │   ├── drafts/     service, repository, schema, types, components (editor, tabs)
│   │   ├── publishing/ service, repository, snapshot.ts, hash.ts, schema, types, components
│   │   └── templates/  registry.ts, types.ts, fixtures.ts, paper/, console/, components/   (no repository)
│   ├── lib/
│   │   ├── supabase/{server.ts, browser.ts, public.ts, database.types.ts}
│   │   ├── result.ts               ActionResult<T> helpers
│   │   └── utils/
│   └── components/{ui/ (shadcn), app-shell/, common/}
├── __tests__/                      mirrors src/features/ (+ rls/ for policy tests)
├── e2e/
└── package.json  .nvmrc  tsconfig.json  .env.example
```

### 4.2 Layer rules

```
app/ (pages, layouts, server actions)   →  never touches Supabase
features/<x>/service                    →  business rules, no HTTP, no React
features/<x>/repository                 →  the only place that talks to Supabase, maps raw rows → clean types
```

- A **Server Action** is a thin wrapper: authenticate → parse input with Zod → call one service function → call `revalidatePath` when needed → return `ActionResult<T>`. It contains no business rules.
- `ActionResult<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string; fieldErrors?: Record<string, string> } }`. Expected failures return `ok: false`. Only unexpected failures throw.
- Error codes: `UNAUTHENTICATED`, `VALIDATION`, `NOT_FOUND`, `CONFLICT`, `LIMIT_REACHED`, `USERNAME_TAKEN`, `PUBLISH_BLOCKED`, `UNKNOWN`.
- Supabase clients: `server.ts` (cookie session, for authenticated requests), `browser.ts` (client components and direct storage upload), `public.ts` (anon key, **no cookies**, used by the public page so the output stays static).
- Route protection: the root request hook (`middleware.ts`, or `proxy.ts` in Next.js 16+; **check the installed version's docs**) refreshes the session and redirects unauthenticated users away from `/dashboard`, `/onboarding` and `/preview/[draftId]`. Services re-check ownership regardless. RLS is the last line of defence.
- Before using any Next.js or Supabase API, **read the current official documentation for the installed major version**. Do not rely on memory. Record the chosen caching and revalidation API (`revalidatePath` vs `cacheTag`/`revalidateTag`) in `DECISIONS.md`.

### 4.3 Public page behaviour

- `src/app/[username]/page.tsx` loads one row from `published_portfolios` with the cookie-less client, validates the payload with Zod, and renders the template component.
- No row → `notFound()`. Unknown usernames are generated on first request and cached, then refreshed by on-demand revalidation.
- Metadata: `<title>` = `{name} — {headline}`, description = first 160 characters of `about`, canonical URL, Open Graph and Twitter tags, a generated OG image, and JSON-LD (`Person`).
- Images use `next/image` with the Supabase storage host in `remotePatterns`, explicit `sizes`, and `priority` only for the avatar.

### 4.4 Environment variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=   # the public (anon) key shown in the Supabase dashboard
SUPABASE_SERVICE_ROLE_KEY=              # server only, used in one module (3.5)
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

CI secrets for migrations: `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF`, `SUPABASE_DB_PASSWORD`. Never commit values and never print them.

---

## 5. Platform design and UX

This section matters most. The product wins or loses on how the dashboard and the publish flow feel.

### 5.1 Principles

1. **Always visible results.** Every edit shows up in the preview within one frame. Users never wonder what their page looks like.
2. **Nothing is lost.** Autosave everywhere. The only explicit "commit" action is Publish.
3. **Publishing is deliberate and reversible.** It is a clear step with a summary, never a side effect of typing.
4. **Shared things look shared.** Wherever a project can be edited, the interface says that the change applies everywhere.
5. **Quiet interface, loud content.** Neutral surfaces, one accent, almost no decoration. The user's portfolio is the colourful part.
6. **Honest states.** Every screen has designed empty, loading, error and saving states.

### 5.2 Visual language

| Token           | Value                  | Use                                                          |
| --------------- | ---------------------- | ------------------------------------------------------------ |
| `--canvas`      | `#FAFAF9`              | App background                                               |
| `--surface`     | `#FFFFFF`              | Cards, panels                                                |
| `--ink`         | `#18181B`              | Primary text                                                 |
| `--ink-muted`   | `#52525B`              | Secondary text (contrast 7.7:1 on white)                     |
| `--ink-subtle`  | `#71717A`              | Hints, placeholders (4.8:1)                                  |
| `--line`        | `#E4E4E7`              | Borders and dividers                                         |
| `--accent`      | `#4F46E5`              | Primary buttons, focus ring, selected state (6.3:1 on white) |
| `--accent-soft` | `#EEF2FF`              | Selected backgrounds                                         |
| `--live`        | `#15803D` on `#DCFCE7` | "Live" status only                                           |
| `--warn`        | `#B45309` on `#FEF3C7` | "Unpublished changes", warnings                              |
| `--danger`      | `#B91C1C`              | Destructive actions and errors                               |

- **Typography:** Geist Sans for all UI, Geist Mono for URLs and the username chip. Scale: 12 / 14 / 16 / 20 / 24 / 32 / 48. Body 14 in the dashboard, 16 in marketing. Headings use weight 600 and `tracking-tight`.
- **Spacing:** 4 px grid. Panels use 16–24 px padding. Page gutters 24 px (mobile 16 px).
- **Shape:** radius 10 px for cards and inputs, 8 px for buttons, full for chips. Borders instead of shadows. One soft shadow (`0 1px 2px rgb(0 0 0 / 0.06)`) for popovers only.
- **Motion:** 150 ms ease-out for hover and focus, 200 ms for sheets and dialogs. Respect `prefers-reduced-motion` (no transforms, no pulsing).
- **Icons:** `lucide-react`, 16 px in text, 20 px in buttons.
- **Components:** shadcn/ui (`button`, `input`, `textarea`, `label`, `form`, `dialog`, `sheet`, `tabs`, `dropdown-menu`, `tooltip`, `badge`, `switch`, `select`, `skeleton`, `separator`) and `sonner` for toasts.
- **Accessibility floor:** WCAG 2.2 AA, visible focus ring (2 px accent, 2 px offset), every control reachable by keyboard, targets ≥ 40 px on touch, status never conveyed by colour alone (always a label or icon).
- **Voice:** plain, short, no exclamation marks, no jargon. Say "portfolio", not "draft", in the interface.

### 5.3 Information architecture

```
/                            Landing (public)
/login  /signup              Auth
/onboarding                  Two steps, once
/dashboard                   Overview
/dashboard/portfolios        All portfolios (cards)
/dashboard/portfolios/[id]   Editor (full screen, no sidebar)
/dashboard/projects          Project library
/dashboard/profile           Main profile
/dashboard/settings          Username, account
/<username>                  Public portfolio
```

Sidebar (240 px; becomes a bottom tab bar on mobile): **Overview · Portfolios · Projects · Profile · Settings**. The top of the sidebar shows a **live status chip**: a green dot with `/<username>` when something is live, or a grey "Not published" otherwise. Clicking it opens the live page.

### 5.4 Screens

**Landing.** One screen of promise, one of proof, one call to action.

- Hero: "Your portfolio, live in five minutes." Sub-line: "Fill in your details once. Pick a template. Publish a link." Buttons: **Create your portfolio** (primary) and **See an example** (scrolls to the previews).
- Proof: both templates shown as live scaled previews (the `preview/sample` route) side by side, each with a name and a one-line description.
- Three short steps (Add your details → Choose a template → Publish) and a closing CTA. Footer: GitHub link and copyright only.

**Auth.** Centered card, 400 px. Order: Google, GitHub, a divider with "or", then email and password. Inline validation on blur. Password rule shown as a hint, not as an error wall. The sign-up page says "Already have an account? Log in".

**Onboarding (two steps, one screen each, progress dots).**

1. _Pick your link._ A large input prefixed with `{site}/`, a debounced availability check (400 ms) with three states: checking, available (green check), taken or invalid (message under the field). Rules are shown in plain words.
2. _About you._ Name and headline only, with a live mini-preview of how they look. The button reads **Continue to dashboard**. Everything else is filled in later.
   After step 2 the user lands on the Overview with an empty-state card: "Create your first portfolio".

**Overview.** The answer to "where am I?".

```
┌ Sidebar ─┬──────────────────────────────────────────────────────────┐
│ ● /ximo  │  Overview                                                 │
│          │ ┌──────────────────────────────────────────────────────┐ │
│ Overview │ │ ● Live   portfolios.app/ximo        [Copy] [Open ↗]   │ │
│ Portfol. │ │ "Software" · published 2 hours ago                    │ │
│ Projects │ │ ▲ Unpublished changes              [Update live site] │ │
│ Profile  │ └──────────────────────────────────────────────────────┘ │
│ Settings │  Your portfolios                              [+ New]    │
│          │  ┌────────┐ ┌────────┐ ┌ ─ ─ ─ ─ ┐                       │
│          │  │preview │ │preview │   + Create                        │
│          │  │Software│ │Marketing│                                   │
│          │  │● Live  │ │Not pub. │                                   │
│          │  └────────┘ └────────┘                                    │
└──────────┴──────────────────────────────────────────────────────────┘
```

- Top card states: **Not published** (explains and offers a Publish shortcut), **Live**, **Live with unpublished changes** (amber strip and the Update button).
- Portfolio card: scaled live preview (non-interactive iframe), name, template name, status chip, last edited. Menu: Rename, Duplicate, Delete.

**Editor (the most important screen).** Full screen, no sidebar.

```
┌ ← Portfolios │ Software ✎ │ ● Saved │      [Desktop|Mobile]  Open ↗  [ Publish ▾ ] ┐
├────────────────────────────┬──────────────────────────────────────────────────────┤
│ [Content] [Projects] [Template]│                                                  │
│                            │   ┌────────── iframe: /preview/[id] ─────────────┐   │
│  Identity                  │   │                                              │   │
│   Name ______________      │   │       the real template, real data           │   │
│   Headline ___________     │   │       updates as you type                    │   │
│   Photo  [Upload]          │   │                                              │   │
│  About                     │   └──────────────────────────────────────────────┘   │
│  Contact                   │                                                      │
│  Links                     │                                                      │
│  Availability              │                                                      │
└────────────────────────────┴──────────────────────────────────────────────────────┘
        440 px fixed                           fills the rest, centered, checkerboard-free neutral background
```

- **Top bar:** back link, inline-editable name (click to edit, Enter to save), save indicator, device toggle, "Open ↗" (opens the preview in a new tab), and the Publish menu button.
- **Save indicator states:** `Saved` (check, muted) → `Saving…` (spinner) → `Saved` / `Couldn't save. Retry` (red, with a retry button). While a save fails the browser warns before leaving the page. `⌘/Ctrl + S` forces an immediate save.
- **Autosave:** debounce 800 ms after the last keystroke, flush on blur and on tab switch. Image uploads save as soon as the upload finishes.
- **Preview:** the iframe loads `/preview/[draftId]`. The editor sends form state through `postMessage` (throttled to one message per animation frame) and the preview re-renders without reloading. The iframe gives true media-query behaviour: **Desktop** = 1280 px wide scaled to fit, **Mobile** = 390 px wide inside a simple rounded frame. Validate `event.origin` and message shape on both sides.
- **Content tab.** Sections as always-open groups, not accordions (fewer clicks):
  - Banner at the top: "This content belongs to this portfolio only." with a text button **Copy from main profile…**. It opens a confirmation ("This replaces the content below.") and runs the copy.
  - Identity: name, headline, photo (drag-and-drop or click, crop to square on upload, show progress).
  - About: textarea with a live counter near the limit.
  - Contact: email, location.
  - Links: repeatable rows (kind select + URL + remove), **Add link** button, drag to reorder.
  - Availability: switch plus a short text such as "Open to work".
- **Projects tab.**

```
 ┌ Projects in this portfolio (3) ──────────────[ + Add projects ]┐
 │ ⠿ [img] Budget tracker     Edit  ⊖                              │
 │ ⠿ [img] Chess engine       Edit  ⊖                              │
 │ ⠿ [img] Portfolio site     Edit  ⊖                              │
 └──────────────────────────────────────────────────────────────────┘
```

- Drag handle reorders (keyboard: space to lift, arrows to move, space to drop, with announcements for screen readers).
- `⊖` has the tooltip **Remove from this portfolio** and never deletes the project.
- **Add projects** opens a checklist of library projects not yet attached, with a **New project** button at the top. A project created here goes into the library and is attached to this portfolio.
- **Edit** opens a side sheet with the project form. The sheet starts with an info strip: "Changes here update this project in all portfolios that use it. Used in 3 portfolios." The sheet autosaves like the rest and closes with Esc.
- **Template tab.** Two large cards with live previews of **the user's own data**, a radio-style selected state (accent border, check badge), and an **Options** area below the cards (accent colour presets as labelled swatches). Switching is instant and fully reversible because both templates read the same data.

**Publish menu (button with caret).** Contents depend on state:

- Not live: **Publish this portfolio…**
- This portfolio is live: **Update live site** (disabled and labelled "Up to date" when the hash matches), **Unpublish**, **Copy link**
- Another portfolio is live: **Publish this portfolio…** (the dialog warns it replaces the other one)

**Publish dialog.**

1. Title "Publish _Software_", sub-line with the target URL in Geist Mono and a copy button.
2. If another portfolio is live: a warning strip "This replaces _Marketing_, which is live now."
3. **Checklist** computed by the service (`getPublishReadiness`):
   - Blocking (red, button disabled, link jumps to the field): name missing, headline missing, invalid URL in links or projects.
   - Warnings (amber, publishing allowed): no projects, no contact method, empty about, a project without a description.
   - OK items show a green check, so the list reads as progress.
4. Buttons: **Cancel**, **Publish** (shows a spinner, then the success view).
5. **Success view:** "Your portfolio is live." The URL, **Copy link**, **Open page ↗**, and **Close**. Focus moves to the heading and the result is announced with `aria-live`.

**Projects page.** Library as a list (thumbnail, title, tags, "Used in N portfolios", Edit, Delete). Empty state: "Add the work you want people to see" with a primary **Add project** button. Delete confirmation names the project and the number of portfolios affected: "Deleting _Chess engine_ removes it from 2 portfolios. This can't be undone." The same project form is used here and in the editor sheet.

**Profile page.** The main general-info form. Info strip: "This is your starting point. New portfolios copy it. Existing portfolios aren't changed."

**Settings.** Username (with the same availability check and a warning "Your old link will stop working."), sign out, delete account (type the username to confirm).

### 5.5 Empty, loading and error states

| Place          | Empty                                                                | Loading                            | Error                                                |
| -------------- | -------------------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------- |
| Overview       | "Create your first portfolio" card with a template picker            | Skeleton cards                     | Inline banner with Retry                             |
| Portfolios     | Same as above                                                        | Skeleton                           | Inline banner                                        |
| Projects       | Illustration-free text plus **Add project**                          | Skeleton rows                      | Inline banner                                        |
| Editor preview | Template renders with placeholder text ("Your name") in a muted tone | Spinner overlay on first load only | "Preview unavailable" with Reload                    |
| Image upload   | Dashed drop zone                                                     | Progress bar                       | Message under the field ("File is larger than 2 MB") |

Destructive actions always use a dialog with the object's name and the consequence. Success feedback for small actions uses a toast. Success feedback for publishing uses the dialog's success view.

### 5.6 Responsive behaviour

- ≥ 1024 px: sidebar and split editor as drawn.
- < 1024 px: the editor shows a segmented control **Edit | Preview** under the top bar. Only one pane is visible at a time. The sidebar becomes a bottom tab bar. Sheets become bottom sheets.
- Every screen must be usable at 360 px wide without horizontal scrolling.

---

## 6. Template design

### 6.1 Contract

```ts
// src/features/templates/types.ts
export type TemplateData = Pick<PublishedPayload, "general" | "projects">;

export interface TemplateOption {
  id: string; // "accent"
  label: string; // "Accent colour"
  choices: { id: string; label: string; value: string }[];
  defaultChoice: string;
}

export interface TemplateProps {
  data: TemplateData;
  options: Record<string, string>; // option id → choice id
}

export interface TemplateConfig {
  id: "paper" | "console";
  name: string;
  tagline: string; // shown in the gallery
  options: TemplateOption[];
  Component: React.ComponentType<TemplateProps>;
}
```

`registry.ts` exports `templates: TemplateConfig[]` and `getTemplate(id)`. A draft or snapshot with an unknown `template_id` falls back to the first template and logs a warning.

### 6.2 Rules every template follows

1. A template is a **pure display component**. No data fetching, no Supabase, no server-only imports, no `window` access during render. This lets the same component render in the public page, in the editor preview (client-side, driven by `postMessage`) and in thumbnails.
2. Styles are scoped under `[data-template="<id>"]` with the template's own CSS variables. Templates never use the platform's design tokens, so the platform can be restyled without touching a template.
3. Fonts are loaded with `next/font` inside the template module and applied on the template's root element.
4. Every optional field has a designed absence: no avatar → initials in a circle; no project image → deterministic CSS pattern derived from the project title and the accent; no links → section hidden; no projects → section hidden; no email → the contact section shows only links; no contact data at all → no contact section.
5. User text containers carry `dir="auto"` so Arabic or Hebrew content aligns correctly without any RTL UI work.
6. Semantic HTML: one `<h1>` (the name), `<header>`, `<main>`, `<section aria-labelledby>`, `<article>` per project, `<footer>`. External links use `rel="noopener noreferrer"` and `target="_blank"` with an accessible hint such as "(opens in a new tab)" in visually-hidden text.
7. Responsive from 320 px. No horizontal scrolling at any width. Honour `prefers-reduced-motion`. Contrast ≥ 4.5:1 for all text in every accent choice (verify with a unit test that computes contrast for each preset).
8. No client JavaScript is required to read the page. Use CSS for hover and layout. No scroll-jacking, no typing effects.
9. Images use `next/image`, with `sizes` set, and a fixed aspect ratio so nothing shifts.

### 6.3 Template 1 — **Paper**

_An editorial single-column page for people who want to be read._ Best for developers who write well and have fewer, deeper projects.

- **Fonts:** Newsreader (display, headings) and Inter (body).
- **Palette:** background `#FBF9F4`, text `#1C1917`, muted `#6B655C`, rule `#E4DED2`.
- **Accent choices:** Vermilion `#C2410C` (default), Forest `#15803D`, Ink blue `#1D4ED8`, Plum `#7E22CE`.
- **Layout:** one column, `max-width: 680px`, centred, side padding 24 px (40 px from 640 px up), vertical rhythm on a 8 px base.
- **Header:** name in Newsreader at `clamp(2.5rem, 6vw, 3.5rem)`, headline at 20 px muted, location and an availability pill below ("● Open to work" in the accent colour on a tinted background). Links as an inline row of underlined text links, separated by spaces, not icons.
- **About:** 18 px / 1.7 Inter, paragraphs split on blank lines, max 65 characters per line.
- **Projects:** an ordered list separated by hairlines. Each row is a two-column grid from 640 px up: a narrow column with the index (`01`, `02` in tabular numerals, muted) and a wide column with the title (Newsreader 24 px, linked to the live URL when present), the description (16 px / 1.6), tags as a single comma-separated muted line in small caps, and "Live ↗ · Source ↗" links. If an image exists it sits below the text at 16:9 with a 1 px border and 4 px radius. On mobile the index moves above the title.
- **Contact footer:** heading "Get in touch", the email as a large underlined link, social links, then `© {year} {name}`.
- **Interaction:** link underline thickens and the colour changes to the accent on hover and focus. Nothing else moves.

### 6.4 Template 2 — **Console**

_A dark, structured page with a fixed identity column._ Best for developers with many projects and a technical audience.

- **Fonts:** Inter (body) and JetBrains Mono (labels, tags, section markers).
- **Palette:** background `#0B0D10`, panel `#11151A`, border `#1E252D`, text `#E6EDF3`, muted `#8B98A5`.
- **Accent choices:** Mint `#3DDC97` (default), Sky `#4CC2FF`, Amber `#FFB454`, Violet `#B79CFF`.
- **Layout (≥ 1024 px):** a two-column grid. The left column is 320 px, sticky, and holds the avatar (96 px, 16 px radius), name (Inter 24 px, weight 600), headline (muted), location, availability badge, a vertical list of links with icons, and an email button. The right column is `max-width: 760px`.
- **Layout (< 1024 px):** one column. The identity block comes first, then the content.
- **Section markers:** `// about` and `// projects` in JetBrains Mono, 12 px, uppercase, wide tracking, accent colour. They are decoration for sighted users and each section still has a proper visually-hidden or real heading for assistive technology.
- **About:** 16 px / 1.7.
- **Projects:** a two-column grid on desktop, one column on mobile, 16 px gap. Card: panel background, 1 px border, 12 px radius. Image at 16:10 on top. Below: title (18 px, 600), description (14 px, muted, clamped to 4 lines), tags as mono chips (12 px, 1 px border, 6 px radius), and a footer with icon links for live and source. Hover and focus-within: the border turns to the accent at 40% opacity, with a 2 px upward shift (disabled for reduced motion).
- **Availability badge:** a small pulsing dot in the accent colour. The pulse is removed for reduced motion.

### 6.5 Gallery, fixtures, tests

- **Fixtures** (`fixtures.ts`): `fullData` (five projects, every field filled, one very long title, one description at the limit), `minimalData` (name and headline only), `arabicData` (checks `dir="auto"`).
- **Contract test:** every registered template renders with all three fixtures and every option choice without throwing, with no React warnings and no console errors.
- **Contrast test:** every text and background pair, for every accent choice, is ≥ 4.5:1.
- **Visual checks:** Playwright screenshots of `/preview/sample/<id>` at 375, 768 and 1280 px for each template. Commit the baselines.
- **Gallery card:** `TemplateCard` renders `/preview/sample/<id>` (or the user's own draft) in a scaled, non-interactive iframe (`inert`, `loading="lazy"`, `title` set).

---

## 7. Git workflow

Follow the same conventions as `platform`. They are not optional.

### 7.1 Branches

| Change type                                                                     | Pattern                                         | Example                                                               |
| ------------------------------------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------- |
| Work that stays inside **one** feature folder                                   | `feature/<name>`                                | `feature/projects`, `feature/drafts-editor`                           |
| Change that crosses features or touches shared files in `lib/` or `components/` | `chore/<name>`, `infra/<name>`, or `fix/<name>` | `infra/ci-pipeline`, `chore/landing-page`, `fix/preview-origin-check` |

1. **A branch lives for days, not weeks.** If a slice will take longer than about three days, split it. Slices of one feature use the suffix style `feature/drafts`, `feature/drafts-editor`.
2. **Never use `feature/<name>` for something that crosses folders.** Use the other prefix to make the cross-cutting nature visible.
3. **One branch = one task file** in `.ai/tasks/`. Do not mix tasks.
4. Always branch from an up-to-date `main`.

### 7.2 Commits

- Small and frequent, one logical change each. The repository must build after every commit.
- Message: lower-case, imperative, no full stop, up to 72 characters, describing _what changes_. Examples: `add drafts table and rls policies`, `add autosave state machine to editor`, `fix origin check in preview message handler`.
- Keep migrations in their own commit, apart from the feature code that uses them.
- Do not mix formatting-only changes with logic changes.
- Never use `--no-verify`. Never commit secrets, `.env*` files (except `.env.example`), or build output.

### 7.3 Pull requests

- Open a PR even though you work alone. CI must run **before** the merge.
- PR title uses the same style as a commit message. The body follows the template (Appendix C).
- Before opening: `git fetch origin && git rebase origin/main`, then `pnpm check`.
- Required CI checks: typecheck, lint, unit and integration tests, build, and (when `supabase/**` changed) the migration dry run. A Vercel preview deployment is created automatically.
- Merge with **squash**, delete the branch, then `git switch main && git pull --ff-only`.
- `main` is protected: no direct pushes, no force pushes, and it must always be deployable.
- On your own feature branch only, push forced updates with `--force-with-lease`.

### 7.4 Migrations

1. `supabase migration new <snake_case_name>` and write the SQL.
2. `pnpm db:dry-run` against the configured cloud project to inspect the migrations.
3. `pnpm db:types` to regenerate `database.types.ts` from the configured cloud project. Commit it.
4. Commit the migration on its own.
5. The PR runs `supabase db push --dry-run`.
6. Merge to `main` runs `supabase db push`, regenerates the types and, if they changed, commits them as a bot with `[skip ci]` in the message.
7. **Never edit a migration that has been merged.** Write a new one.
8. Never run `db reset`. Review and get human approval before applying migrations or other destructive changes to a remote project.

### 7.5 Command reference

```bash
git switch main && git pull --ff-only
git switch -c feature/projects
git add -p && git commit -m "add projects table and rls policies"
git fetch origin && git rebase origin/main
git push -u origin feature/projects          # later updates: git push --force-with-lease
gh pr create --fill                          # then complete the template
```

---

## 8. Agent operating procedure

### 8.1 Files the agent maintains

| File                           | Purpose                                                                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`                    | The short rule sheet loaded on every session (Appendix A)                                                                                   |
| `PROGRESS.md`                  | A table of slices with status (`todo`, `in progress`, `done`), PR links, and a "next" line. Update it in the same PR that finishes a slice. |
| `DECISIONS.md`                 | Every non-obvious choice, deviation from this file, known limitation, and the date. One short entry each.                                   |
| `.ai/tasks/<phase>-<slice>.md` | The plan for the current branch (Appendix B). Create it before writing code.                                                                |

### 8.2 The loop for every slice

1. **Orient.** Read `AGENTS.md`, `PROGRESS.md`, and the slice in section 9. Run `git status` and confirm the working tree is clean and you are on `main`.
2. **Plan.** Write the task file: goal, scope, out of scope, ordered steps, acceptance criteria, tests. Check the official docs for any API you will use.
3. **Branch.** Create the branch named in the slice.
4. **Build vertically, in this order:** migration → regenerate types → Zod schema and clean types → repository → service → server action → UI. Add the tests for each layer as you go, not at the end.
5. **Verify.** Run `pnpm check`. For UI work, also run the app, use the feature in a browser, and check 360 px and 1280 px widths. For database work, run the RLS tests.
6. **Commit** in small steps with the message style from 7.2.
7. **Open the PR.** Wait for CI. Fix failures on the same branch.
8. **Merge, update `PROGRESS.md` and `DECISIONS.md`**, and move to the next slice.

### 8.3 Stop and ask the human when

- A product behaviour is ambiguous and the file does not give a default.
- Something needs an account, a key, a secret or a setting only the human can create (Supabase project, Vercel link, GitHub secrets, OAuth apps). Provide exact step-by-step instructions, then wait.
- A destructive or irreversible action on a remote system is required.
- A decision in section 2 or 3 appears wrong or impossible. Explain why and propose an alternative. Do not change it unilaterally.
- A slice has grown beyond three days of work. Propose how to split it.

### 8.4 Never

- Edit the production database from the dashboard.
- Use the service-role key outside the single module named in 3.5.
- Call Supabase outside a repository.
- Put business rules in a Server Action, a page, or a template.
- Add a dependency without a one-line reason in the PR.
- Refactor outside the current slice. Write a note in `DECISIONS.md` instead.
- Mark a slice done while a test is failing, skipped or deleted.
- Invent keys, URLs or credentials.

### 8.5 Code conventions

- All code comments, identifiers, commit messages and docs are in **English**.
- TypeScript strict, plus `noUncheckedIndexedAccess`. No `any` unless commented with a reason.
- File names are kebab-case. Components are PascalCase. Feature files follow `<name>.service.ts`, `<name>.repository.ts`, `<name>.schema.ts`, `<name>.types.ts`.
- Server Components by default. Add `"use client"` only for state, effects or event handlers, and keep client components small and at the leaves.
- Dates in UTC in the database, formatted in the browser.
- Package scripts: `dev`, `build`, `start`, `typecheck`, `lint`, `test`, `test:rls`, `test:e2e`, `check` (typecheck + lint + test), `db:new`, `db:dry-run`, `db:push`, `db:types`.

---

## 9. Phases

Each slice lists its branch, what to build, and **acceptance criteria**. All criteria must pass before the PR merges.

### Phase 0 — Foundation (≈ 3 days)

**0.1 `infra/bootstrap`**

- Create the app with the latest stable `create-next-app` (TypeScript, Tailwind, App Router, `src/` directory, ESLint, pnpm). Add `.nvmrc` (`22`), `engines`, `packageManager`, strict TypeScript, the `@/` alias, Prettier with the Tailwind plugin.
- Create the folder skeleton from 4.1 with empty `index.ts` placeholders only where needed to compile.
- Add `AGENTS.md`, `PROGRESS.md`, `DECISIONS.md`, `.env.example`, `docs/AGENT_WORKFLOW.md`, and the package scripts from 8.5.
- Initialise shadcn/ui and add the components listed in 5.2.
- ✅ `pnpm dev` serves a page. `pnpm check` passes. The repository has no secrets.

**0.2 `infra/testing-setup`**

- Vitest (jsdom for components, node for services) and Playwright configured. One passing example test each.
- ✅ `pnpm test` and `pnpm test:e2e` run locally.

**0.3 `infra/supabase-setup`** _(needs the human for cloud keys)_

- `supabase init`, `config.jsonc`, the three client files in `lib/supabase/`, session refresh Proxy, and `result.ts`.
- Write exact instructions for the human to create the cloud project, copy the URL and publishable key, and enable Google and GitHub providers. Wait for confirmation.
- ✅ A server component can run a trivial query against the cloud project. Session cookies refresh correctly.

**0.4 `infra/ci-pipeline`**

- `ci.yml`: Node 22, pnpm cache, typecheck, lint, Vitest, build. `migrations.yml`: dry run on PRs that touch `supabase/**`; on `main`, `db push`, type regeneration and the bot commit with `[skip ci]`. `e2e.yml`: runs on `main` and on demand with the label `run-e2e` (it builds and starts the app and runs Playwright against the configured cloud test project). Add the PR template.
- Provide the list of secrets and the branch-protection settings for the human to apply.
- Setup values and branch-protection guidance are documented in `docs/CI_SETUP.md`.
- ✅ A trivial PR shows all checks green. A deliberately broken test turns CI red (then revert it).
- Note: Vercel deploys `main` immediately. A failed E2E run on `main` means "fix forward on a `fix/` branch right away".

**0.5 `chore/design-tokens`**

- Implement the tokens from 5.2 in `globals.css` as CSS variables mapped into Tailwind. Load Geist Sans and Mono. Build the static app shell (sidebar, bottom tab bar, page header) with placeholder pages, plus the status chip component.
- ✅ The shell renders correctly at 360 and 1280 px. All focus rings are visible. A contrast check on the token pairs is documented in `DECISIONS.md`.

### Phase 1 — Auth and onboarding (≈ 4 days)

**1.1 `feature/auth`**

- Migration `0001` (profiles, trigger, `is_username_available`, RLS).
- Sign-up, login, logout with email and password. Google and GitHub buttons through `signInWithOAuth`, and `auth/callback/route.ts`. Route protection as in 4.2. Redirect logged-in users away from `/login` and `/signup`. Respect a `next` parameter, but only for same-site paths.
- ✅ A user can sign up, log out and log in. `/dashboard` redirects to `/login` when logged out. Wrong password shows a clear inline error. Open-redirect attempts are ignored (unit test).
- ✅ RLS tests: a user can read and update only their own profile row.

**1.2 `feature/profiles`**

- Username schema and reserved list (Appendix D). The availability check (debounced) and the claim action. The two-step onboarding from 5.4. A user with no username is redirected to `/onboarding` from anywhere inside the dashboard. The main profile page.
- ✅ Invalid, reserved and taken usernames are rejected with specific messages, both in the UI and in the service. Two simultaneous claims of the same name: one wins, the other gets `USERNAME_TAKEN` (unique constraint). The main profile saves with autosave.

### Phase 2 — Templates (≈ 5 days). Done before the dashboard so the contract is proven first.

**2.1 `feature/templates`**

- `types.ts`, `fixtures.ts`, `registry.ts`, shared helpers (initials avatar, pattern generator, contrast utility), the `/preview/sample/[templateId]` route, the **Paper** template, the `TemplateCard` gallery component.
- ✅ Paper matches 6.3 at 375, 768 and 1280 px with all three fixtures. Contract and contrast tests pass. Lighthouse on the sample route: Performance ≥ 95, Accessibility 100.

**2.2 `feature/templates-console`**

- The **Console** template as in 6.4.
- ✅ Same checks as 2.1. Visual baselines committed for both templates. Switching `options.accent` changes only the accent.

### Phase 3 — Project library (≈ 3 days)

**3.1 `feature/projects`**

- Migrations `0002` (projects) and `0003` (storage buckets and policies). Repository, service, schemas, actions. The Projects page with list, empty state, create and edit in a side sheet, delete with confirmation, drag-to-reorder, and image upload straight to storage with client-side type and size checks and a progress bar. Enforce the 30-project limit in the service.
- Usage counts ("Used in N portfolios") are added in Phase 4. Until then the delete dialog omits the count.
- ✅ CRUD works end to end. Images upload to `project-images/{userId}/{uuid}.ext`. A user cannot upload into another user's folder (storage policy test). RLS tests prove isolation. Reorder persists after reload. Limit error shows a friendly message.

### Phase 4 — Portfolios and the editor (≈ 10 days)

**4.1 `feature/drafts`**

- Migration `0004`. Repository, service (create with copy-from-main-profile per R1, rename, duplicate per R9, delete, list, 5-portfolio limit), actions. The Portfolios page and the creation flow (choose a template, then name it, then the editor opens).
- ✅ Create, rename, duplicate and delete work. The copy at creation matches the main profile and later changes to either do not affect the other (service test). A user cannot attach another user's project (RLS test).

**4.2 `feature/drafts-editor`**

- The editor shell, the top bar, save-state machine (`idle → dirty → saving → saved | error`), autosave with debounce, optimistic concurrency (3.5), the `/preview/[draftId]` route, `postMessage` sync with origin and shape validation, device toggle, the Content tab with all fields, avatar upload, and the "Copy from main profile" action. Mobile Edit | Preview toggle.
- ✅ Typing updates the preview within one frame with no iframe reload. Reloading the editor shows the saved values. Forcing a failed save shows the error state and retry. Editing in two tabs produces the conflict message. The preview route is `noindex` and returns 404 for other users' drafts. Navigation with unsaved changes triggers the browser warning.

**4.3 `feature/drafts-projects-tab`**

- The Projects tab: attach and detach, per-portfolio reorder, create-and-attach, and the edit sheet with the shared-change strip. Usage counts in the Projects page and in the delete dialog.
- ✅ Editing a project in portfolio A changes it in portfolio B's preview and in the library (E2E). Reordering in A does not change B (service test). Removing a project from A leaves it in the library. Deleting from the library removes it from every portfolio, and the dialog count matches.

**4.4 `feature/drafts-template-tab`**

- The Template tab with live previews of the user's own data and the options area.
- ✅ Switching templates and accent options is instant, persists, and loses no data. An unknown `template_id` in the database falls back safely (unit test).

### Phase 5 — Publishing (≈ 6 days)

**5.1 `feature/publishing`**

- Migration `0005`. `snapshot.ts` (assembles the payload from a draft and its projects, resolving image URLs), `hash.ts`, repository, service: `getReadiness`, `publish` (upsert, R5), `unpublish`, `getStatus` (not published / live / live with changes, R7), `syncUsername`. Actions call `revalidatePath` for `/{username}` on publish, update, unpublish and username change.
- ✅ Unit tests: hash is stable across key order and changes on any content change. Publishing a second portfolio replaces the first. Strict validation blocks missing name or headline. RLS tests: anonymous users can read published rows and cannot write them; user A cannot overwrite user B's row.

**5.2 `feature/publishing-ui`**

- The Publish menu and dialog (5.4), status chips on cards, the Overview top card with Copy, Open, **Update live site** and the amber strip, the unpublish confirmation, and the delete-live-portfolio flow (R8).
- ✅ Every state in 5.4 is reachable and correct: not live, live and up to date, live with changes (including changes made through a shared project edited in another portfolio), another portfolio live. Blocking items disable Publish and link to the field. Focus management and announcements work with the keyboard and a screen reader.

**5.3 `feature/public-page`**

- `[username]/page.tsx` with the cookie-less client, payload validation, template rendering, `notFound()`, metadata, canonical URL, JSON-LD, and the generated OG image. Confirm static caching in the production build output.
- ✅ After publish the URL shows the page. After editing without updating, the URL still shows the old content. After **Update live site**, the next visit shows the new content. After unpublish, the URL returns 404. The page is served as static output (verify in the build summary and response headers). Lighthouse ≥ 95 / 100 / 100 for both templates with the full fixture.

### Phase 6 — Marketing and account (≈ 3 days)

**6.1 `chore/landing-page`**

- Build the landing page from 5.4 using real template previews.
- ✅ Lighthouse ≥ 95 / 100 / 100. Primary call to action leads to sign-up. Works at 360 px.

**6.2 `chore/account-settings`**

- Username change with side effects (3.5), sign out, delete account (`admin.repository.ts` with the service-role key, storage folder cleanup, typed confirmation).
- ✅ After a username change the old URL returns 404 and the new one works. After account deletion, no rows remain for that user in any table and the public URL returns 404 (integration test against the dedicated cloud test project).

### Phase 7 — Quality pass (≈ 4 days)

**7.1 `chore/e2e-journeys`** — Playwright journeys:

- J1: sign up → onboarding → create portfolio → add a project → publish → anonymous visitor opens the URL.
- J2: shared project edit propagates between two portfolios.
- J3: publish portfolio B while A is live → A's content is gone, B's is live.
- J4: unpublish → 404.
- J5: stale tab conflict message.
- J6: automated accessibility scan (axe) on landing, login, overview, editor, projects, and both public templates, with zero serious or critical violations.

**7.2 `chore/polish`**

- Audit every empty, loading and error state against 5.5. Keyboard-only walkthrough of onboarding, editor and publish. Check 360 px, 768 px and 1280 px. Check reduced-motion behaviour. Fix findings on `fix/*` branches.
- ✅ A short manual test script in `docs/QA.md` has been run with no open issues.

### Phase 8 — Launch (≈ 2 days) — `infra/production-setup` _(needs the human)_

- Production Supabase project: apply migrations through CI, set auth redirect URLs and email templates, enable email confirmation, confirm RLS on every table, enable leaked-password protection if available.
- Vercel production environment variables, domain, `NEXT_PUBLIC_SITE_URL`.
- Smoke test J1 on production with a fresh account, then delete that account.
- ✅ `README.md` explains setup in under ten commands. `PROGRESS.md` shows every slice as done. Tag `v1.0.0`.

**Total estimate:** about 7–8 weeks of part-time work. Phases 2 and 4 carry the most risk and the most value.

---

## 10. Testing strategy

| Layer                                                                         | Tool                                                                                                                                                         | What it proves                                                                  |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Schemas, hash, snapshot builder, username rules, contrast, redirect sanitiser | Vitest (unit)                                                                                                                                                | Pure logic                                                                      |
| Services                                                                      | Vitest with a mocked repository                                                                                                                              | Business rules R1–R10, limits, error codes                                      |
| RLS and storage policies                                                      | Vitest against a **dedicated non-production Supabase cloud project** with two test users and one anonymous client (`__tests__/rls/`, script `pnpm test:rls`) | A cannot touch B's rows or files. Anonymous users can only read published rows. |
| Templates                                                                     | Vitest and Playwright screenshots                                                                                                                            | Contract, absence handling, responsive layout                                   |
| Journeys                                                                      | Playwright                                                                                                                                                   | Section 9, slice 7.1                                                            |

Rules: every bug fix starts with a failing test. Tests never depend on each other or on clock time. A skipped test needs a linked entry in `DECISIONS.md` and an expiry date.

---

## 11. CI/CD summary

```
Every push / PR   typecheck → lint → unit + service tests → build → (Vercel preview)
PR touching       supabase db push --dry-run
supabase/**
Merge to main     migrations applied → types regenerated (bot commit, [skip ci]) → Vercel production deploy
                  → e2e.yml (Playwright against the dedicated cloud test project)
On demand         label "run-e2e" on a PR runs e2e.yml for that branch
```

---

## 12. Definition of done (every slice)

- [ ] All acceptance criteria in the slice pass.
- [ ] `pnpm check` is green locally and CI is green.
- [ ] New tables have RLS and an RLS test.
- [ ] No Supabase call outside a repository. No business rule outside a service.
- [ ] Every new screen has empty, loading and error states and works at 360 px.
- [ ] Keyboard-only use works, focus is visible, and labels and `aria-*` are correct.
- [ ] `PROGRESS.md` and `DECISIONS.md` are updated in the same PR.
- [ ] The PR description lists what changed, how it was tested, and any deviations.

---

## 13. Open questions (use the default unless the human answers)

| #   | Question                                                                       | Default                                                                                                      |
| --- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Q1  | Use "Portfolio" in the UI and `draft` in code?                                 | Yes (C9).                                                                                                    |
| Q2  | Publish as a snapshot (C3) or let the live page follow the draft in real time? | Snapshot. Reverting to live-follow would remove `published_portfolios.payload` and revalidate on every save. |
| Q3  | Public URL format?                                                             | Path-based, `{NEXT_PUBLIC_SITE_URL}/{username}`. Subdomains are out of scope.                                |
| Q4  | Should a user be able to hide their page from search engines?                  | Not in v1. Listed as a future setting.                                                                       |
| Q5  | Product name and domain?                                                       | Use the placeholder "Portfolios" and `NEXT_PUBLIC_SITE_URL` everywhere so a rename is a one-line change.     |

---

## Appendix A — `AGENTS.md` (copy to the repository root)

```markdown
# Portfolios Lite — agent rules

Read docs/AGENT_WORKFLOW.md before any task. This file is the short version.

## Always

- Work on one slice at a time, on a branch named in the plan. Create `.ai/tasks/<phase>-<slice>.md` first.
- Layers: app → features/<x>/service → features/<x>/repository. Only repositories call Supabase.
- A service may call another feature's service, never its repository.
- Server Actions are thin: auth → Zod parse → one service call → revalidate → ActionResult.
- Every table has RLS and an RLS test. Never edit a merged migration.
- Templates are pure display components with scoped CSS and designed empty states.
- Check the official docs for the installed version before using a Next.js or Supabase API.
- Run `pnpm check` before every PR. Update PROGRESS.md and DECISIONS.md in the same PR.
- All code, comments, commit messages and docs are in English.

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
```

## Appendix B — Task file template (`.ai/tasks/<phase>-<slice>.md`)

```markdown
# <Slice name>

**Branch:** feature/… **Phase:** N **Date:** YYYY-MM-DD

## Goal

One or two sentences.

## Scope

- …

## Out of scope

- …

## Steps (in order)

1. Migration …
2. Types + schema …
3. Repository …
4. Service …
5. Action …
6. UI …

## Acceptance criteria

- [ ] …

## Tests

- Unit: …
- RLS: …
- E2E: …

## Notes / decisions to record

- …
```

## Appendix C — Pull request template (`.github/pull_request_template.md`)

```markdown
## What changed

-

## Why

-

## How I tested it

- [ ] pnpm check
- [ ] RLS tests (if the database changed)
- [ ] Manual: 360 px and 1280 px, keyboard only
- [ ] E2E (if a journey changed)

## Deviations from docs/AGENT_WORKFLOW.md

None / list them and add an entry to DECISIONS.md

## Checklist

- [ ] Migration committed separately and never edited after merge
- [ ] PROGRESS.md and DECISIONS.md updated
- [ ] New dependencies justified
```

## Appendix D — Reserved usernames

Reject these, case-insensitively, in addition to the format rule:

```
about, account, admin, api, app, assets, auth, billing, blog, callback, contact, dashboard,
docs, editor, explore, favicon.ico, help, home, index, legal, login, logout, new, next, null,
onboarding, portfolio, portfolios, preview, pricing, privacy, profile, project, projects,
public, robots.txt, root, settings, signin, signout, signup, sitemap.xml, static, status,
support, template, templates, terms, undefined, user, users, www, _next
```
