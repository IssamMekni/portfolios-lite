create table public.drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  template_id text not null check (template_id in ('paper', 'console')),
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
  position int not null default 0 check (position >= 0),
  primary key (draft_id, project_id)
);

create index draft_projects_project_idx on public.draft_projects(project_id);

alter table public.drafts enable row level security;
alter table public.draft_projects enable row level security;

create policy "drafts_owner_all" on public.drafts
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "draft_projects_owner_all" on public.draft_projects
  for all to authenticated
  using (
    exists (
      select 1
      from public.drafts as draft
      where draft.id = draft_id
        and draft.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.drafts as draft
      where draft.id = draft_id
        and draft.user_id = auth.uid()
    )
    and exists (
      select 1
      from public.projects as project
      where project.id = project_id
        and project.user_id = auth.uid()
    )
  );

revoke all on public.drafts, public.draft_projects from anon, public;
grant select, insert, update, delete on public.drafts to authenticated;
grant select, insert, update, delete on public.draft_projects to authenticated;

create function public.enforce_draft_limit() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(new.user_id::text, 0)
  );

  if (
    select count(*)
    from public.drafts
    where user_id = new.user_id
  ) >= 5 then
    raise exception 'Portfolio limit reached'
      using errcode = '23514', constraint = 'drafts_user_limit';
  end if;

  return new;
end;
$$;

create trigger drafts_limit before insert on public.drafts
  for each row execute function public.enforce_draft_limit();

create function public.duplicate_draft(
  p_source_draft_id uuid,
  p_new_name text
)
returns uuid
language plpgsql set search_path = '' as $$
declare
  source_draft public.drafts%rowtype;
  new_draft_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if char_length(btrim(p_new_name)) not between 1 and 40 then
    raise exception 'Portfolio names must contain between 1 and 40 characters'
      using errcode = '22023';
  end if;

  select *
    into source_draft
    from public.drafts
    where id = p_source_draft_id
      and user_id = auth.uid()
    for share;

  if not found then
    raise exception 'Portfolio not found' using errcode = 'P0002';
  end if;

  insert into public.drafts (
    user_id,
    name,
    template_id,
    template_options,
    general
  )
  values (
    auth.uid(),
    btrim(p_new_name),
    source_draft.template_id,
    source_draft.template_options,
    source_draft.general
  )
  returning id into new_draft_id;

  insert into public.draft_projects (draft_id, project_id, position)
    select new_draft_id, project_id, position
    from public.draft_projects
    where draft_id = p_source_draft_id;

  return new_draft_id;
end;
$$;

grant execute on function public.duplicate_draft(uuid, text) to authenticated;
revoke all on function public.duplicate_draft(uuid, text) from public, anon;