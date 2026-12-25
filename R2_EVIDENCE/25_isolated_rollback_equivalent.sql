\set ON_ERROR_STOP on
\pset format unaligned
\pset tuples_only on
\set a '11111111-1111-4111-8111-111111111111'
\set b '22222222-2222-4222-8222-222222222222'

-- Transactional proof that the rollback statements restore the vulnerable
-- prestate: apply the delta, then run the rollback delta, then test. The whole
-- transaction is rolled back, so no persistent local change survives.
begin;

drop policy "Anyone can create notifications" on public.notifications;
revoke insert on table public.notifications from anon;
revoke insert on table public.notifications from authenticated;

create policy "Anyone can create notifications" on public.notifications
  as permissive for insert to public with check (true);
grant insert on table public.notifications to anon;
grant insert on table public.notifications to authenticated;

set local role anon;
select jsonb_build_object('phase','rollback_equivalent','actor','anon','case','insert_for_other','result',public.r2_1_try_notif(:'b','anon probe')) as r;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', :'a', true);
select jsonb_build_object('phase','rollback_equivalent','actor','authenticated_a','case','insert_other','result',public.r2_1_try_notif(:'b','auth other')) as r;
reset role;

select jsonb_build_object(
  'phase','rollback_equivalent',
  'policy_count',(select count(*) from pg_policy where polrelid='public.notifications'::regclass),
  'target_policy',(select count(*) from pg_policy where polrelid='public.notifications'::regclass and polname='Anyone can create notifications'),
  'anon_insert',has_table_privilege('anon','public.notifications','INSERT'),
  'authenticated_insert',has_table_privilege('authenticated','public.notifications','INSERT'),
  'service_role_insert',has_table_privilege('service_role','public.notifications','INSERT'),
  'public_insert',exists(select 1 from pg_class c cross join lateral aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a where c.oid='public.notifications'::regclass and a.grantee=0 and a.privilege_type='INSERT')
) as r;

rollback;
