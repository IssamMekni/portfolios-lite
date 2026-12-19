create table public.published_portfolios (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  username citext not null unique,
  draft_id uuid references public.drafts(id) on delete set null,
  template_id text not null check (template_id in ('paper', 'console')),
  payload jsonb not null,
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  published_at timestamptz not null default now()
);

alter table public.published_portfolios enable row level security;

create policy "published_select_public"
  on public.published_portfolios
  for select
  to anon, authenticated
  using (true);

create policy "published_owner_write"
  on public.published_portfolios
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and username = (
      select profile.username
      from public.profiles as profile
      where profile.id = published_portfolios.user_id
    )
  );

revoke all on public.published_portfolios from public, anon, authenticated;
grant select on public.published_portfolios to anon, authenticated;
grant insert, update, delete on public.published_portfolios to authenticated;
