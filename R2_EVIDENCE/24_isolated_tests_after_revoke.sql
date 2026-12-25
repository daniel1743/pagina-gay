\set ON_ERROR_STOP on
\pset format unaligned
\pset tuples_only on
\set a '11111111-1111-4111-8111-111111111111'
\set b '22222222-2222-4222-8222-222222222222'

-- Transactional equivalent of the post-apply privilege state. The writes are
-- rolled back, so the isolated schema returns to its pre-test state.
begin;

revoke insert on table public.notifications from anon;
revoke insert on table public.notifications from authenticated;

set local role anon;
select jsonb_build_object('phase','after_fix','actor','anon','case','insert_for_other','result',public.r2_1_try_notif(:'b','anon probe')) as r;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', :'a', true);
select jsonb_build_object('phase','after_fix','actor','authenticated_a','case','insert_self','result',public.r2_1_try_notif(:'a','auth self')) as r;
select jsonb_build_object('phase','after_fix','actor','authenticated_a','case','insert_other','result',public.r2_1_try_notif(:'b','auth other')) as r;
select jsonb_build_object('phase','after_fix','actor','authenticated_a','case','producer_security_definer','result',public.r2_1_try_producer(:'b')) as r;
select jsonb_build_object('phase','after_fix','actor','authenticated_a','case','select_own','n',(select count(*) from public.notifications where user_id = :'a')) as r;
select jsonb_build_object('phase','after_fix','actor','authenticated_a','case','select_other','n',(select count(*) from public.notifications where user_id = :'b')) as r;
with u as (update public.notifications set is_read = true where user_id = :'a' returning 1)
select jsonb_build_object('phase','after_fix','actor','authenticated_a','case','update_own','n',(select count(*) from u)) as r;
with d as (delete from public.notifications where user_id = :'a' returning 1)
select jsonb_build_object('phase','after_fix','actor','authenticated_a','case','delete_own','n',(select count(*) from d)) as r;
reset role;

set local role service_role;
select jsonb_build_object('phase','after_fix','actor','service_role','case','insert','result',public.r2_1_try_notif(:'b','service probe')) as r;
reset role;

rollback;
