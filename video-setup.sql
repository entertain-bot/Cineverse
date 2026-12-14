-- CINEVERSE — VIDEO SETUP. Run ONCE in Supabase > SQL Editor (after admin-tools.sql). Safe to run again.
-- Adds the "media" table: one row per playable video.
--   Movies: one row with ep = 0.   Series: one row per episode (ep = 1, 2, 3 ...).
-- Everyone can read it (the player needs the link). Only admins can add, change or delete.

create table if not exists public.media (
  title_id   text not null references public.titles(id) on delete cascade,
  ep         int  not null default 0 check (ep between 0 and 5000),
  name       text not null default '' check (char_length(name) <= 200),
  url        text not null check (url ~* '^https://' and char_length(url) <= 2000),
  created_at timestamptz not null default now(),
  primary key (title_id, ep)
);

alter table public.media enable row level security;
drop policy if exists "media: anyone can read"  on public.media;
drop policy if exists "media: admin can add"    on public.media;
drop policy if exists "media: admin can change" on public.media;
drop policy if exists "media: admin can delete" on public.media;
create policy "media: anyone can read"  on public.media for select to anon, authenticated using (true);
create policy "media: admin can add"    on public.media for insert to authenticated with check (public.is_admin());
create policy "media: admin can change" on public.media for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "media: admin can delete" on public.media for delete to authenticated using (public.is_admin());

grant select on public.media to anon, authenticated;
grant insert, update, delete on public.media to authenticated;
