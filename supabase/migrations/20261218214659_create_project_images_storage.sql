insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values
  (
    'avatars',
    'avatars',
    true,
    2097152,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'project-images',
    'project-images',
    true,
    2097152,
    array['image/jpeg', 'image/png', 'image/webp']
  )
on conflict (id) do nothing;

do $$
begin
  if exists (
    select 1
      from storage.buckets
      where id in ('avatars', 'project-images')
        and (
          public is distinct from true
          or file_size_limit is distinct from 2097152
          or allowed_mime_types is distinct from
            array['image/jpeg', 'image/png', 'image/webp']
        )
  ) then
    raise exception 'Image buckets must be public and restricted to JPEG, PNG, WebP up to 2 MB';
  end if;
end;
$$;

create policy "user_image_insert_own_folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id in ('avatars', 'project-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "user_image_select_own_folder" on storage.objects
  for select to authenticated
  using (
    bucket_id in ('avatars', 'project-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "user_image_update_own_folder" on storage.objects
  for update to authenticated
  using (
    bucket_id in ('avatars', 'project-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id in ('avatars', 'project-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "user_image_delete_own_folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id in ('avatars', 'project-images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );