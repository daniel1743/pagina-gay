\set ON_ERROR_STOP on
\pset format unaligned
\pset tuples_only on

-- ============================================================
-- ISOLATED HARNESS BOOTSTRAP
-- Target: throwaway local cluster on 127.0.0.1:55432 (initdb, own pgdata).
-- NOT production (uvggszuvxdrdbaaedqyr) and NOT QA.
-- Object model is a byte-level mirror of the 2026-10-22 read-only capture:
--   public.users columns / defaults / PK / UNIQUE(email) / idx_users_email
--   RLS enabled, FORCE RLS off, 3 permissive PUBLIC policies
--   Supabase default grants: ALL on table to anon, authenticated, service_role
--   inbound FKs messages.user_id (SET NULL) and notifications.user_id (CASCADE)
-- Only synthetic identities are used.
-- ============================================================

create role anon nologin;
create role authenticated nologin;
create role service_role nologin;

create schema if not exists auth;
create or replace function auth.uid() returns uuid
language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

create table public.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  username text not null,
  avatar text,
  role text default 'user',
  is_premium boolean default false,
  verified boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  constraint users_email_key unique (email)
);
create index idx_users_email on public.users using btree (email);

alter table public.users enable row level security;

grant all on public.users to anon;
grant all on public.users to authenticated;
grant all on public.users to service_role;

create policy "Anyone can create user" on public.users
  as permissive for insert to public
  with check (true);

create policy "Users can read all profiles" on public.users
  as permissive for select to public
  using (true);

create policy "Users can update own profile" on public.users
  as permissive for update to public
  using ((auth.uid())::text = (id)::text);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid,
  user_id uuid references public.users(id) on delete set null,
  author_id uuid,
  created_at timestamptz default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text,
  message text,
  type text default 'info',
  is_read boolean default false,
  created_at timestamptz default now()
);

grant all on public.messages to anon, authenticated, service_role;
grant all on public.notifications to anon, authenticated, service_role;

-- Trusted bootstrap probe: mirrors a server-controlled / SECURITY DEFINER
-- producer owned by postgres. Used to prove the legitimate path survives.
create or replace function public.pu_trusted_bootstrap(p_id uuid, p_username text, p_email text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare v uuid;
begin
  insert into public.users(id, username, email)
  values (p_id, p_username, p_email)
  on conflict (id) do update set username = excluded.username
  returning id into v;
  return v;
end
$fn$;

-- Trusted notification producer (R2_1-style): SECURITY DEFINER, inserts a
-- notification for an existing user. Proves the FK-dependent producer path.
create or replace function public.pu_trusted_notify(p_user uuid, p_title text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare v uuid;
begin
  insert into public.notifications(user_id, title, message)
  values (p_user, p_title, 'isolated fixture') returning id into v;
  return v;
end
$fn$;

grant execute on function public.pu_trusted_bootstrap(uuid, text, text) to anon, authenticated, service_role;

-- Security-invoker probes: the CALLER's privileges and RLS are under test.
create or replace function public.pu_try_insert(p_id uuid, p_email text, p_username text)
returns text language plpgsql security invoker as $fn$
begin
  insert into public.users(id, email, username) values (p_id, p_email, p_username);
  return 'ALLOWED';
exception when others then return 'DENIED:' || SQLSTATE;
end $fn$;

create or replace function public.pu_try_select_all()
returns text language plpgsql security invoker as $fn$
declare n bigint; with_email bigint;
begin
  select count(*), count(*) filter (where email is not null) into n, with_email from public.users;
  return 'ALLOWED:rows=' || n || ',email_nonnull=' || with_email;
exception when others then return 'DENIED:' || SQLSTATE;
end $fn$;

create or replace function public.pu_try_update(p_id uuid, p_username text)
returns text language plpgsql security invoker as $fn$
declare n bigint;
begin
  with u as (update public.users set username = p_username where id = p_id returning 1)
  select count(*) into n from u;
  return 'ALLOWED:updated=' || n;
exception when others then return 'DENIED:' || SQLSTATE;
end $fn$;

create or replace function public.pu_try_delete(p_id uuid)
returns text language plpgsql security invoker as $fn$
declare n bigint;
begin
  with d as (delete from public.users where id = p_id returning 1)
  select count(*) into n from d;
  return 'ALLOWED:deleted=' || n;
exception when others then return 'DENIED:' || SQLSTATE;
end $fn$;

create or replace function public.pu_try_bootstrap(p_id uuid, p_username text, p_email text)
returns text language plpgsql security invoker as $fn$
begin
  perform public.pu_trusted_bootstrap(p_id, p_username, p_email);
  return 'ALLOWED';
exception when others then return 'DENIED:' || SQLSTATE;
end $fn$;

create or replace function public.pu_try_notify(p_user uuid)
returns text language plpgsql security invoker as $fn$
begin
  perform public.pu_trusted_notify(p_user, 'producer probe');
  return 'ALLOWED';
exception when others then return 'DENIED:' || SQLSTATE;
end $fn$;

create or replace function public.pu_try_fk_message(p_user uuid)
returns text language plpgsql security invoker as $fn$
begin
  insert into public.messages(user_id, author_id) values (p_user, p_user);
  return 'ALLOWED';
exception when others then return 'DENIED:' || SQLSTATE;
end $fn$;

grant execute on function public.pu_try_insert(uuid, text, text) to anon, authenticated, service_role;
grant execute on function public.pu_try_select_all() to anon, authenticated, service_role;
grant execute on function public.pu_try_update(uuid, text) to anon, authenticated, service_role;
grant execute on function public.pu_try_delete(uuid) to anon, authenticated, service_role;
grant execute on function public.pu_try_bootstrap(uuid, text, text) to anon, authenticated, service_role;
grant execute on function public.pu_try_notify(uuid) to anon, authenticated, service_role;
grant execute on function public.pu_try_fk_message(uuid) to anon, authenticated, service_role;

-- Synthetic fixtures: one existing legacy identity + one notification,
-- so email exposure and the FK-dependent producer are testable.
insert into public.users(id, email, username) values
  ('11111111-1111-4111-8111-111111111111', 'synthetic-a@example.invalid', 'synthetic-a'),
  ('22222222-2222-4222-8222-222222222222', 'synthetic-b@example.invalid', 'synthetic-b');
insert into public.notifications(user_id, title, message)
values ('11111111-1111-4111-8111-111111111111', 'synthetic-1', 'isolated fixture');
insert into public.messages(user_id, author_id)
values ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111');

select jsonb_build_object(
  'harness', 'bootstrapped',
  'server', current_setting('server_version'),
  'database', current_database(),
  'users_rows', (select count(*) from public.users),
  'notifications_rows', (select count(*) from public.notifications),
  'messages_rows', (select count(*) from public.messages),
  'policies', (select count(*) from pg_policy where polrelid = 'public.users'::regclass),
  'rls', (select relrowsecurity from pg_class where oid = 'public.users'::regclass),
  'force_rls', (select relforcerowsecurity from pg_class where oid = 'public.users'::regclass)
) as bootstrap_receipt;
