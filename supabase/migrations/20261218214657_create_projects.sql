create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  live_url text check (live_url is null or live_url ~* '^https?://'),
  repo_url text check (repo_url is null or repo_url ~* '^https?://'),
  image_path text,
  tags text[] not null default '{}' check (cardinality(tags) <= 6),
  position int not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_image_path_owner check (
    image_path is null or image_path ~ (
      '^' || user_id::text ||
      '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.](jpg|png|webp)$'
    )
  )
);

create index projects_user_idx on public.projects(user_id, position);

create trigger projects_updated before update on public.projects
  for each row execute function public.set_updated_at();

alter table public.projects enable row level security;

create policy "projects_owner_all" on public.projects
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update, delete on public.projects to authenticated;

create function public.enforce_project_limit() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(new.user_id::text, 0)
  );

  if (
    select count(*)
    from public.projects
    where user_id = new.user_id
  ) >= 30 then
    raise exception 'Project limit reached'
      using errcode = '23514', constraint = 'projects_user_limit';
  end if;

  return new;
end;
$$;

create trigger projects_limit before insert on public.projects
  for each row execute function public.enforce_project_limit();

create function public.reorder_projects(project_ids uuid[]) returns void
language plpgsql set search_path = '' as $$
declare
  owned_project_count integer;
begin
  if project_ids is null
    or cardinality(project_ids) <> (
      select count(distinct submitted.id)
      from unnest(project_ids) as submitted(id)
    ) then
    raise exception 'Project order must contain unique project IDs'
      using errcode = '22023';
  end if;

  select count(*)
    into owned_project_count
    from public.projects
    where user_id = auth.uid();

  if owned_project_count <> cardinality(project_ids) or exists (
    select 1
      from unnest(project_ids) with ordinality as submitted(id, position)
      left join public.projects as project
        on project.id = submitted.id
        and project.user_id = auth.uid()
      where project.id is null
  ) then
    raise exception 'Project order must contain every owned project'
      using errcode = '22023';
  end if;

  update public.projects as project
    set position = submitted.position - 1
    from unnest(project_ids) with ordinality as submitted(id, position)
    where project.id = submitted.id
      and project.user_id = auth.uid();
end;
$$;

grant execute on function public.reorder_projects(uuid[]) to authenticated;
revoke all on function public.reorder_projects(uuid[]) from public, anon;