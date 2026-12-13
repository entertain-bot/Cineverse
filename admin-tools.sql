-- CINEVERSE — ADMIN TOOLS SETUP. Run ONCE in Supabase > SQL Editor (after supabase-setup.sql and admin-setup.sql).
-- Safe to run again: it only creates what is missing and refreshes the rules.
--
-- What it does:
--   1. titles table  -> your catalogue now lives in the database, so you add movies from the Admin page.
--   2. posters bucket -> where posters you upload from your phone/tablet are stored.
--   3. Rules: EVERYONE can read titles and posters. ONLY an admin (profiles.is_admin = true) can add, change or delete them.
--   4. Two admin-only helpers for the Members tab.

-- 0. Make sure the admin helper exists (same as admin-setup.sql)
alter table public.profiles add column if not exists is_admin boolean not null default false;
create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- 1. Titles
create table if not exists public.titles (
  id         text primary key check (id ~ '^[a-z0-9][a-z0-9-]{0,80}$'),
  cat        text not null check (cat in ('anime','movies','cartoons','donghua','kdrama')),
  type       text not null default 'movie' check (type in ('movie','series')),
  title      text not null check (char_length(title) between 1 and 200),
  genres     text[] not null default '{}',
  synopsis   text not null default '' check (char_length(synopsis) <= 2000),
  image      text not null default '' check (image = '' or image ~* '^https://'),
  year       int check (year between 1900 and 2100),
  featured   boolean not null default false,
  mature     boolean not null default false,
  sort       int not null default 1000,
  created_at timestamptz not null default now()
);
create index if not exists titles_sort_idx on public.titles (sort, title);
create index if not exists titles_created_idx on public.titles (created_at desc);

alter table public.titles enable row level security;
drop policy if exists "titles: anyone can read"  on public.titles;
drop policy if exists "titles: admin can add"    on public.titles;
drop policy if exists "titles: admin can change" on public.titles;
drop policy if exists "titles: admin can delete" on public.titles;
create policy "titles: anyone can read"  on public.titles for select to anon, authenticated using (true);
create policy "titles: admin can add"    on public.titles for insert to authenticated with check (public.is_admin());
create policy "titles: admin can change" on public.titles for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "titles: admin can delete" on public.titles for delete to authenticated using (public.is_admin());

grant select on public.titles to anon, authenticated;
grant insert, update, delete on public.titles to authenticated;

-- 2. Poster storage (public read, admin-only write, max 512 KB, images only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('posters', 'posters', true, 524288, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 524288,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "posters: anyone can read"  on storage.objects;
drop policy if exists "posters: admin can add"    on storage.objects;
drop policy if exists "posters: admin can change" on storage.objects;
drop policy if exists "posters: admin can delete" on storage.objects;
create policy "posters: anyone can read"  on storage.objects for select to anon, authenticated using (bucket_id = 'posters');
create policy "posters: admin can add"    on storage.objects for insert to authenticated with check (bucket_id = 'posters' and public.is_admin());
create policy "posters: admin can change" on storage.objects for update to authenticated using (bucket_id = 'posters' and public.is_admin()) with check (bucket_id = 'posters' and public.is_admin());
create policy "posters: admin can delete" on storage.objects for delete to authenticated using (bucket_id = 'posters' and public.is_admin());

-- 3. Members tab helpers (the database re-checks that the caller is an admin)
create or replace function public.admin_list_users()
returns table (id uuid, email text, display_name text, plan text, is_admin boolean, created_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  return query
    select p.id, u.email::text, p.display_name, p.plan, p.is_admin, p.created_at
    from public.profiles p join auth.users u on u.id = p.id
    order by p.created_at desc limit 500;
end $$;
revoke all on function public.admin_list_users() from public, anon;
grant execute on function public.admin_list_users() to authenticated;

create or replace function public.admin_set_plan(target uuid, new_plan text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  if new_plan not in ('free','premium') then raise exception 'bad plan'; end if;
  update public.profiles set plan = new_plan where id = target;
end $$;
revoke all on function public.admin_set_plan(uuid, text) from public, anon;
grant execute on function public.admin_set_plan(uuid, text) to authenticated;
