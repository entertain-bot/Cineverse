-- CINEVERSE — ADMIN SETUP. Run ONCE in Supabase > SQL Editor (after supabase-setup.sql).
-- Step 1: add an admin flag to profiles. Normal users can NOT change it (the earlier script only lets them edit display_name).
alter table public.profiles add column if not exists is_admin boolean not null default false;

-- Step 2: a helper the database rules will use later (e.g. "only admins may add titles").
create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Step 3: make YOURSELF admin. First register on the site with this email, then change the email below and run:
update public.profiles set is_admin = true
where id = (select id from auth.users where email = 'YOUR_EMAIL_HERE');

-- To remove an admin later:
--   update public.profiles set is_admin = false where id = (select id from auth.users where email = 'someone@example.com');
