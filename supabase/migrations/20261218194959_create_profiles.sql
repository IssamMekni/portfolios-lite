create extension if not exists citext;

create function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username citext unique,
  general jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_lowercase check (username is null or username::text = lower(username::text)),
  constraint username_format check (username is null or username::text ~ '^[a-z0-9]([a-z0-9-]{1,28})[a-z0-9]$')
);

create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, general)
  values (
    new.id,
    jsonb_build_object('name', coalesce(new.raw_user_meta_data->>'full_name', ''))
  );
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_username_available(candidate text) returns boolean
language sql security definer set search_path = '' stable as $$
  select not exists (
    select 1
    from public.profiles
    where username::text = lower(candidate)
  );
$$;

grant execute on function public.is_username_available(text) to anon, authenticated;

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid());

create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

grant select, update on public.profiles to authenticated;