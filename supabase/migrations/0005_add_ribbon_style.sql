-- Ribbon shape (its colour stays in messages.ribbon) and the wrapping paper.
alter table public.messages
  add column if not exists ribbon_style text
    check (ribbon_style is null or ribbon_style in ('classic', 'double', 'long', 'band', 'twine')),
  add column if not exists wrapping text
    check (wrapping is null or wrapping in ('kraft', 'blush', 'lilac', 'white', 'dots', 'stripes'));
