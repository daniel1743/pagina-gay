\set ON_ERROR_STOP on
\pset format unaligned
\pset tuples_only on
\set A '11111111-1111-4111-8111-111111111111'

-- Semantic proof that ROLLBACK restores the audited prestate, not just its
-- catalog shape: the vulnerable client paths must work again afterwards.
set role anon;
select jsonb_build_object('phase','rolled_back','actor','anon','case','insert_arbitrary_id',
  'result', public.pu_try_insert(:'A','synthetic-a@example.invalid','synthetic-a')) as r;
select jsonb_build_object('phase','rolled_back','actor','anon','case','select_all',
  'result', public.pu_try_select_all()) as r;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :'A', false);
select jsonb_build_object('phase','rolled_back','actor','authenticated_A','case','insert_forged_identity',
  'result', public.pu_try_insert('55555555-5555-4555-8555-555555555555','synthetic-e@example.invalid','forged-e')) as r;
reset role;

select jsonb_build_object(
  'phase','rolled_back','actor','postgres','case','effective_privileges',
  'anon_insert', has_table_privilege('anon','public.users','INSERT'),
  'anon_select', has_table_privilege('anon','public.users','SELECT'),
  'authenticated_insert', has_table_privilege('authenticated','public.users','INSERT'),
  'policies', (select count(*) from pg_policy where polrelid='public.users'::regclass),
  'inbound_fks', (select count(*) from pg_constraint where contype='f' and confrelid='public.users'::regclass),
  'columns', (select count(*) from information_schema.columns where table_schema='public' and table_name='users')
) as r;
