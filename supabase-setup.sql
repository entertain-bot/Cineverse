-- CINEVERSE — Supabase setup. Paste ALL of this into: Supabase dashboard > SQL Editor > New query > Run.
-- Safe to run once. It creates 3 tables and locks them so each user can only touch their own rows.

-- 1) Tables -------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  plan         text not null default 'free' check (plan in ('free','premium')),
  created_at   timestamptz not null default now()
);

create table if not exists public.watchlist (
  user_id    uuid not null references auth.users(id) on delete cascade,
  title_id   text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, title_id)
);

create table if not exists public.history (
  user_id    uuid not null references auth.users(id) on delete cascade,
  title_id   text not null,
  episode    int,
  watched_at timestamptz not null default now(),
  primary key (user_id, title_id)
);

-- 2) Row Level Security: nobody sees anyone else's data ------------------
alter table public.profiles  enable row level security;
alter table public.watchlist enable row level security;
alter table public.history   enable row level security;

drop policy if exists "profiles read own"   on public.profiles;
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles read own"   on public.profiles for select to authenticated using (auth.uid() = id);
create policy "profiles update own" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "watchlist read own"   on public.watchlist;
drop policy if exists "watchlist insert own" on public.watchlist;
drop policy if exists "watchlist delete own" on public.watchlist;
create policy "watchlist read own"   on public.watchlist for select to authenticated using (auth.uid() = user_id);
create policy "watchlist insert own" on public.watchlist for insert to authenticated with check (auth.uid() = user_id);
create policy "watchlist delete own" on public.watchlist for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "history read own"   on public.history;
drop policy if exists "history insert own" on public.history;
drop policy if exists "history update own" on public.history;
drop policy if exists "history delete own" on public.history;
create policy "history read own"   on public.history for select to authenticated using (auth.uid() = user_id);
create policy "history insert own" on public.history for insert to authenticated with check (auth.uid() = user_id);
create policy "history update own" on public.history for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "history delete own" on public.history for delete to authenticated using (auth.uid() = user_id);

-- 3) Users may change their display name, but NEVER their own plan -------
revoke update on public.profiles from anon, authenticated;
grant  update (display_name) on public.profiles to authenticated;

-- 4) Auto-create a profile whenever someone signs up ---------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'display_name',''), split_part(new.email,'@',1)));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5) Let signed-in users reach their own rows through the website API (newer Supabase projects need this explicitly)
grant usage on schema public to anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select, insert, delete on public.watchlist to authenticated;
grant select, insert, update, delete on public.history to authenticated;

-- To make someone Premium by hand (until payments exist), run:
--   update public.profiles set plan = 'premium' where id = (select id from auth.users where email = 'person@example.com');
