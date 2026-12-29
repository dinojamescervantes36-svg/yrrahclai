-- Flower bouquets: the typed letters are stored, the app draws the flowers.
alter table public.messages
  add column if not exists bouquet text
    check (bouquet is null or bouquet ~ '^[A-Z]{1,30}$');

-- Gallery photos. The bucket is public so photos load from a plain link; the
-- size and type limits are enforced by Supabase, not just by the app.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 2097152, array['image/webp', 'image/jpeg'])
on conflict (id) do nothing;

-- Same trust model as messages (no real login): the app's key may list, add
-- and remove photos in this bucket only.
drop policy if exists "photos_select" on storage.objects;
create policy "photos_select" on storage.objects
  for select to anon, authenticated using (bucket_id = 'photos');

drop policy if exists "photos_insert" on storage.objects;
create policy "photos_insert" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'photos');

drop policy if exists "photos_delete" on storage.objects;
create policy "photos_delete" on storage.objects
  for delete to anon, authenticated using (bucket_id = 'photos');
