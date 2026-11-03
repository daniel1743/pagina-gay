\set ON_ERROR_STOP on
\pset format unaligned
\pset tuples_only on

-- Harness completion: the candidate guards assert chactivo landmarks
-- (auth.users + profiles -> auth.users FK). Add them to the local replica.
-- Synthetic only; still nothing to do with production or QA.
create table if not exists auth.users (
  id uuid primary key,
  email text
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text,
  profile_role text
);

-- Return the replica to the fresh production prestate (0 rows everywhere
-- that matters), so the candidate's prestate guards are exercised for real.
delete from public.messages;
delete from public.notifications;
delete from public.users;

select jsonb_build_object(
  'harness', 'prestate_reset',
  'users', (select count(*) from public.users),
  'messages', (select count(*) from public.messages),
  'notifications', (select count(*) from public.notifications),
  'policies', (select count(*) from pg_policy where polrelid = 'public.users'::regclass),
  'inbound_fks', (select count(*) from pg_constraint where contype = 'f' and confrelid = 'public.users'::regclass),
  'auth_users_landmark', to_regclass('auth.users') is not null,
  'profiles_landmark', to_regclass('public.profiles') is not null
) as reset_receipt;
