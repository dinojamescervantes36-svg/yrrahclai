-- A memory is one gallery card: a few photos sharing a title, date and story.
-- id is a random id for new uploads. For a photo uploaded before this table
-- existed (or shipped in /public) it is that photo's own name, created the
-- first time someone edits its details.
create table if not exists public.memories (
  id text primary key,
  title text check (title is null or char_length(title) <= 60),
  taken_on date,
  note text check (note is null or char_length(note) <= 500),
  uploaded_by text
    check (uploaded_by is null or uploaded_by in ('Yrrah Clai Corpuz', 'Dino James Cervantes')),
  -- File names in the photos bucket, or /public paths.
  photos text[] not null check (cardinality(photos) between 1 and 10),
  created_at timestamptz not null default now()
);

-- Same trust model as messages (no real login).
alter table public.memories enable row level security;
grant select, insert, update, delete on public.memories to anon, authenticated;

drop policy if exists "memories_all" on public.memories;
create policy "memories_all" on public.memories
  for all to anon, authenticated using (true) with check (true);
