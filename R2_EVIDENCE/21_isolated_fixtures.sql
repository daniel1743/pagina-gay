\set ON_ERROR_STOP on
\pset format unaligned
\pset tuples_only on

-- Synthetic local-only fixtures. No production identifiers or data.
begin;
insert into public.users(id, username) values
  ('11111111-1111-4111-8111-111111111111', 'r2-1-local-a'),
  ('22222222-2222-4222-8222-222222222222', 'r2-1-local-b')
on conflict (id) do nothing;
insert into public.notifications(user_id, title, message)
values
  ('11111111-1111-4111-8111-111111111111', 'seed-a', 'local fixture'),
  ('22222222-2222-4222-8222-222222222222', 'seed-b', 'local fixture');
commit;

-- SECURITY DEFINER producer probe owned by postgres, mirroring the captured
-- attribute model of the three trusted producers. It is a probe, not a
-- substitute for the real business functions.
set role postgres;
create or replace function public.r2_1_producer_probe(p_user uuid)
returns uuid
language sql
security definer
set search_path = public, pg_temp
as $fn$
  insert into public.notifications(user_id, title, message, type, is_read)
  values (p_user, 'producer-probe', 'local fixture', 'info', false)
  returning id
$fn$;
grant execute on function public.r2_1_producer_probe(uuid) to authenticated;
reset role;

-- Test harness helpers are SECURITY INVOKER, so the caller's privileges and
-- RLS are the ones under test.
create or replace function public.r2_1_try_notif(p_user uuid, p_title text)
returns text
language plpgsql
security invoker
as $fn$
begin
  insert into public.notifications(user_id, title, message)
  values (p_user, p_title, 'local fixture');
  return 'ALLOWED';
exception when others then
  return 'DENIED:' || SQLSTATE;
end
$fn$;
grant execute on function public.r2_1_try_notif(uuid, text) to public;

create or replace function public.r2_1_try_producer(p_user uuid)
returns text
language plpgsql
security invoker
as $fn$
begin
  perform public.r2_1_producer_probe(p_user);
  return 'ALLOWED';
exception when others then
  return 'DENIED:' || SQLSTATE;
end
$fn$;
grant execute on function public.r2_1_try_producer(uuid) to public;

select jsonb_build_object(
  'fixture', 'loaded',
  'users', (select count(*) from public.users where id in ('11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222')),
  'notifications', (select count(*) from public.notifications),
  'policy_count', (select count(*) from pg_policy where polrelid = 'public.notifications'::regclass),
  'producer_probe_owner', (select pg_get_userbyid(proowner) from pg_proc where oid = 'public.r2_1_producer_probe(uuid)'::regprocedure)
) as fixture_receipt;
