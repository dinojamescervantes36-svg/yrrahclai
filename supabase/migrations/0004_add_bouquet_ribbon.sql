-- Ribbon colour tied around a bouquet; null means no ribbon.
alter table public.messages
  add column if not exists ribbon text
    check (ribbon is null or ribbon in ('lavender', 'pink', 'red', 'gold', 'blue', 'white'));
