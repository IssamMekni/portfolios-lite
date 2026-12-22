alter table public.profiles
  drop constraint username_format;

alter table public.profiles
  add constraint username_format
  check (
    username is null
    or username::text ~ '^[a-z0-9]([a-z0-9-]{1,98})[a-z0-9]$'
  );
