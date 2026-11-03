-- V2_IDENTITY_MIGRATION_MAPPING_VERIFIER_R1
-- READ-ONLY. No DDL. No DML. No secrets.
-- Target: Production or a disposable PostgreSQL fixture with the target schema.
-- Usage:
--   psql "$DATABASE_URL" -v batch='firebase_auth_export_20261031' \
--        -f V2_IDENTITY_MIGRATION_MAPPING_VERIFIER_R1.sql
--
-- Authority decision under test:
--   public.user_migration_map is the ONLY write authority for Firebase UID -> Supabase UUID.
--   public.auth_identity_links is legacy/read-only; no new Firebase import rows.

\set ON_ERROR_STOP on
\if :{?batch}
\else
  \set batch 'firebase_auth_export_20261031'
\endif

\echo '=== V2 identity migration mapping verifier (read-only) ==='
select current_database() as database, current_user as run_as, now() as run_at, :'batch' as batch;

select (to_regclass('public.user_migration_map') is not null)::text as has_map \gset
select (to_regclass('public.auth_identity_links') is not null)::text as has_links \gset
select (to_regclass('public.profiles') is not null)::text as has_profiles \gset
select (to_regclass('auth.users') is not null)::text as has_auth \gset
select (exists (
  select 1 from information_schema.columns
  where table_schema = 'auth' and table_name = 'users' and column_name = 'email_confirmed_at'
))::text as has_ec \gset

\echo '--- Object presence'
select 'user_migration_map' as object, :has_map as present
union all select 'auth_identity_links', :has_links
union all select 'profiles', :has_profiles
union all select 'auth.users', :has_auth;

\if :has_map
\echo '--- user_migration_map columns (live, information_schema)'
select ordinal_position, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'user_migration_map'
order by ordinal_position;

\echo '--- user_migration_map constraints and indexes'
select c.conname, c.contype, pg_get_constraintdef(c.oid) as definition
from pg_constraint c
where c.conrelid = 'public.user_migration_map'::regclass
order by c.conname;
select i.relname as index_name, ix.indisunique, ix.indisprimary,
       pg_get_indexdef(ix.indexrelid) as definition
from pg_index ix
join pg_class i on i.oid = ix.indexrelid
join pg_class t on t.oid = ix.indrelid
where t.oid = 'public.user_migration_map'::regclass
order by i.relname;

\echo '--- CHECK: map one-to-one keys'
select case
  when exists (
    select 1 from pg_constraint
    where conrelid = 'public.user_migration_map'::regclass
      and contype in ('p','u')
      and pg_get_constraintdef(oid) ~ '\(legacy_provider, legacy_uid\)'
  )
  and exists (
    select 1 from pg_constraint
    where conrelid = 'public.user_migration_map'::regclass
      and contype in ('p','u')
      and pg_get_constraintdef(oid) ~ '\(supabase_user_id\)'
  ) then 'PASS' else 'FAIL'
end as check, 'unique (legacy_provider, legacy_uid) and unique (supabase_user_id)' as requirement;

\echo '--- CHECK: duplicate legacy keys'
select case when count(*) = 0 then 'PASS' else 'FAIL' end as check,
       count(*) as duplicate_groups
from (
  select legacy_provider, legacy_uid
  from public.user_migration_map
  group by 1,2 having count(*) > 1
) d;

\echo '--- CHECK: duplicate Supabase user ids'
select case when count(*) = 0 then 'PASS' else 'FAIL' end as check,
       count(*) as duplicate_groups
from (
  select supabase_user_id
  from public.user_migration_map
  group by 1 having count(*) > 1
) d;

\echo '--- CHECK: imported rows must carry imported_at'
select case when count(*) = 0 then 'PASS' else 'FAIL' end as check,
       count(*) as bad_rows
from public.user_migration_map
where migration_status = 'imported' and imported_at is null;

\echo '--- CHECK: mapping points to an existing auth user'
select case when count(*) = 0 then 'PASS' else 'FAIL' end as check,
       count(*) as orphans
from public.user_migration_map m
where not exists (select 1 from auth.users u where u.id = m.supabase_user_id);

\if :has_profiles
\echo '--- CHECK: every mapping has a profile'
select case when count(*) = 0 then 'PASS' else 'FAIL' end as check,
       count(*) as missing_profiles
from public.user_migration_map m
where not exists (select 1 from public.profiles p where p.id = m.supabase_user_id);
\endif

\echo '--- Batch counts'
select source_collection, migration_status, count(*) as rows
from public.user_migration_map
where source_collection = :'batch'
group by 1,2 order by 1,2;
select count(*) as batch_rows
from public.user_migration_map where source_collection = :'batch';

\echo '--- CHECK: batch auth users confirmed and profiled'
\if :has_ec
select case when count(*) = 0 then 'PASS' else 'FAIL' end as check,
       count(*) as unconfirmed
from public.user_migration_map m
join auth.users u on u.id = m.supabase_user_id
where m.source_collection = :'batch'
  and u.email_confirmed_at is null;
\else
\echo 'SKIP: auth.users.email_confirmed_at is absent in this fixture.'
\endif

\if :has_profiles
select case when count(*) = 0 then 'PASS' else 'FAIL' end as check,
       count(*) as batch_users_without_profile
from public.user_migration_map m
join auth.users u on u.id = m.supabase_user_id
where m.source_collection = :'batch'
  and not exists (select 1 from public.profiles p where p.id = u.id);
\endif

\echo '--- CHECK: auth email uniqueness (normalized)'
select case when count(*) = 0 then 'PASS' else 'FAIL' end as check,
       count(*) as duplicate_email_groups
from (
  select lower(btrim(email)) as e
  from auth.users
  where email is not null
  group by 1 having count(*) > 1
) d;

\echo '--- Client grants and RLS on the mapping table'
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'user_migration_map'
order by grantee, privilege_type;
select c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced,
       (select count(*) from pg_policy p where p.polrelid = c.oid) as policies
from pg_class c
where c.oid = 'public.user_migration_map'::regclass;

\echo '--- CHECK: anon/authenticated have no mapping privileges'
select case when count(*) = 0 then 'PASS' else 'FAIL' end as check,
       count(*) as client_grants
from information_schema.role_table_grants
where table_schema = 'public' and table_name = 'user_migration_map'
  and grantee in ('anon','authenticated');

\echo '--- Profile trigger / function (manual review)'
select p.proname,
       pg_get_function_identity_arguments(p.oid) as args,
       pg_get_functiondef(p.oid) as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'handle_new_user_profile';
select t.tgname, pg_get_triggerdef(t.oid) as definition
from pg_trigger t
where t.tgrelid = 'auth.users'::regclass and not t.tgisinternal
order by t.tgname;

\echo '--- V2 profile columns (manual review; live schema may be older)'
select column_name
from information_schema.columns
where table_schema = 'public' and table_name = 'profiles'
order by ordinal_position;

\echo '--- V2 onboarding/photo tables (manual review)'
select 'onboarding_completions' as table_name, to_regclass('public.onboarding_completions') is not null as present
union all select 'onboarding_policy_receipts', to_regclass('public.onboarding_policy_receipts') is not null
union all select 'profile_photo_versions', to_regclass('public.profile_photo_versions') is not null
union all select 'product_rules', to_regclass('public.product_rules') is not null;
\else
\echo 'SKIP: public.user_migration_map is absent; run this verifier on Production or the target fixture.'
\endif

\if :has_links
\echo '--- CHECK: auth_identity_links remains legacy/read-only'
select mapping_type, count(*) as rows
from public.auth_identity_links
group by 1 order by 1;
select case when count(*) = 0 then 'PASS' else 'FAIL' end as check,
       count(*) as non_new_supabase_rows
from public.auth_identity_links
where mapping_type <> 'new_supabase';
\else
\echo 'SKIP: public.auth_identity_links is absent.'
\endif

\echo '=== verifier complete (read-only) ==='
