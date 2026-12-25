\set ON_ERROR_STOP on
\pset format unaligned
\pset tuples_only on

-- Recreate only the local test helpers (no fixture rows).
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
  'helpers', 'ready',
  'producer_owner', (select pg_get_userbyid(proowner) from pg_proc where oid = 'public.r2_1_producer_probe(uuid)'::regprocedure),
  'producer_security_definer', (select prosecdef from pg_proc where oid = 'public.r2_1_producer_probe(uuid)'::regprocedure)
) as helper_receipt;
