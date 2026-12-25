\set ON_ERROR_STOP on
\pset format unaligned
\pset tuples_only on
\set A '11111111-1111-4111-8111-111111111111'
\set B '22222222-2222-4222-8222-222222222222'
\set C '33333333-3333-4333-8333-333333333333'
\set E '55555555-5555-4555-8555-555555555555'

-- Seed through the TRUSTED path only, so "denied" below cannot be an
-- artefact of an empty table.
insert into public.users(id, email, username) values
  (:'A', 'synthetic-a@example.invalid', 'synthetic-a'),
  (:'B', 'synthetic-b@example.invalid', 'synthetic-b');
insert into public.notifications(user_id, title, message)
values (:'A', 'synthetic-1', 'isolated fixture');
insert into public.messages(user_id, author_id)
values (:'A', :'A');

-- ============ PHASE: AFTER ============

set role anon;
select jsonb_build_object('phase','after','actor','anon','case','select_all',            'result', public.pu_try_select_all()) as r;
select jsonb_build_object('phase','after','actor','anon','case','insert_arbitrary_id',    'result', public.pu_try_insert(:'C','synthetic-c@example.invalid','synthetic-c')) as r;
select jsonb_build_object('phase','after','actor','anon','case','insert_duplicate_email', 'result', public.pu_try_insert('66666666-6666-4666-8666-666666666666','synthetic-a@example.invalid','dup')) as r;
select jsonb_build_object('phase','after','actor','anon','case','update_registered_row',  'result', public.pu_try_update(:'B','hijacked-by-anon')) as r;
select jsonb_build_object('phase','after','actor','anon','case','delete_registered_row',  'result', public.pu_try_delete(:'B')) as r;
select jsonb_build_object('phase','after','actor','anon','case','trusted_bootstrap',      'result', public.pu_try_bootstrap('77777777-7777-4777-8777-777777777777','synthetic-tb','tb@example.invalid')) as r;
select jsonb_build_object('phase','after','actor','anon','case','fk_dependent_message',   'result', public.pu_try_fk_message(:'A')) as r;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :'A', false);
select jsonb_build_object('phase','after','actor','authenticated_A','case','select_all_incl_other_email','result', public.pu_try_select_all()) as r;
select jsonb_build_object('phase','after','actor','authenticated_A','case','insert_self',            'result', public.pu_try_insert(:'A','synthetic-a2@example.invalid','synthetic-a')) as r;
select jsonb_build_object('phase','after','actor','authenticated_A','case','insert_forged_identity','result', public.pu_try_insert(:'E','synthetic-e@example.invalid','forged-e')) as r;
select jsonb_build_object('phase','after','actor','authenticated_A','case','update_own',            'result', public.pu_try_update(:'A','synthetic-a-renamed')) as r;
select jsonb_build_object('phase','after','actor','authenticated_A','case','update_other',          'result', public.pu_try_update(:'B','hijacked-by-auth')) as r;
select jsonb_build_object('phase','after','actor','authenticated_A','case','delete_other',          'result', public.pu_try_delete(:'B')) as r;
select jsonb_build_object('phase','after','actor','authenticated_A','case','trusted_bootstrap',     'result', public.pu_try_bootstrap('88888888-8888-4888-8888-888888888888','synthetic-auth-tb','auth-tb@example.invalid')) as r;
select jsonb_build_object('phase','after','actor','authenticated_A','case','trusted_notify_producer','result', public.pu_try_notify(:'A')) as r;
reset role;

set role service_role;
select jsonb_build_object('phase','after','actor','service_role','case','select_all',      'result', public.pu_try_select_all()) as r;
select jsonb_build_object('phase','after','actor','service_role','case','insert',          'result', public.pu_try_insert('99999999-9999-4999-8999-999999999999','synthetic-sr@example.invalid','synthetic-sr')) as r;
select jsonb_build_object('phase','after','actor','service_role','case','trusted_notify',  'result', public.pu_try_notify('99999999-9999-4999-8999-999999999999')) as r;
reset role;

-- FK behaviour must be untouched by containment
begin;
select jsonb_build_object(
  'phase','after','actor','postgres','case','fk_on_delete',
  'notifications_before', (select count(*) from public.notifications where user_id = :'A'),
  'messages_null_before', (select count(*) from public.messages where user_id = :'A'),
  'delete', 'ok'
) as r;
delete from public.users where id = :'A';
select jsonb_build_object(
  'phase','after','actor','postgres','case','fk_on_delete_effect',
  'notifications_after', (select count(*) from public.notifications where user_id = :'A'),
  'messages_user_id_set_null', (select count(*) from public.messages where user_id is null),
  'messages_author_id_kept',   (select count(*) from public.messages where author_id = :'A')
) as r;
rollback;

-- FK enforcement itself: an orphan reference must still be rejected
begin;
set local role service_role;
select jsonb_build_object(
  'phase','after','actor','service_role','case','fk_orphan_rejected',
  'result', (select public.pu_try_notify('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'))
) as r;
reset role;
rollback;

select jsonb_build_object(
  'phase','after','actor','postgres','case','effective_privileges',
  'anon_insert', has_table_privilege('anon','public.users','INSERT'),
  'anon_select', has_table_privilege('anon','public.users','SELECT'),
  'authenticated_insert', has_table_privilege('authenticated','public.users','INSERT'),
  'authenticated_select', has_table_privilege('authenticated','public.users','SELECT'),
  'authenticated_delete', has_table_privilege('authenticated','public.users','DELETE'),
  'service_role_insert', has_table_privilege('service_role','public.users','INSERT'),
  'policies', (select count(*) from pg_policy where polrelid='public.users'::regclass),
  'rls', (select relrowsecurity from pg_class where oid='public.users'::regclass),
  'inbound_fks', (select count(*) from pg_constraint where contype='f' and confrelid='public.users'::regclass),
  'columns', (select count(*) from information_schema.columns where table_schema='public' and table_name='users')
) as r;
