-- V2_TEMPORARY_AVATAR_24H_READONLY_VERIFIER_R1
-- READ ONLY. Safe to run against QA or Production.
-- It does not create, alter, grant, revoke or write anything.
--
-- Interpretación: ausencia de una tabla/función no es PASS; es SKIP/BLOCKED.
-- Run with psql so the \gset / \if guards work.

\set ON_ERROR_STOP on
\pset pager off

\echo '== 1. Table and RLS =='
select to_regclass('public.profile_temporary_avatars') is not null as has_temp_table \gset
\if :has_temp_table
  select column_name, data_type, is_nullable, column_default
    from information_schema.columns
   where table_schema = 'public' and table_name = 'profile_temporary_avatars'
   order by ordinal_position;

  select c.relrowsecurity as rls_enabled,
         (select count(*) from pg_policies p
           where p.schemaname = 'public' and p.tablename = 'profile_temporary_avatars') as policy_count
    from pg_class c
   where c.oid = 'public.profile_temporary_avatars'::regclass;

  select conname, pg_get_constraintdef(oid) as definition
    from pg_constraint
   where conrelid = 'public.profile_temporary_avatars'::regclass
   order by conname;

  select tgname, pg_get_triggerdef(oid) as definition
    from pg_trigger
   where tgrelid = 'public.profile_temporary_avatars'::regclass and not tgisinternal;

  select grantee, privilege_type
    from information_schema.role_table_grants
   where table_schema = 'public' and table_name = 'profile_temporary_avatars'
     and grantee in ('anon','authenticated','service_role')
   order by grantee, privilege_type;
\else
  select 'SKIP: public.profile_temporary_avatars does not exist' as result;
\endif

\echo '== 2. Functions =='
select p.proname, pg_get_function_identity_arguments(p.oid) as args
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in (
     'temporary_avatar_now','default_temporary_avatar_variant',
     'has_ready_photo','temporary_avatar_is_active','photo_requirement_state',
     'can_read_content','can_initiate_private','is_eligible','session_state',
     'temporary_avatar_vm','content_author_photo_state',
     'v2_touch_first_access_internal','v2_touch_first_access',
     'set_temporary_avatar','onboarding_get_state',
     'enforce_private_request_real_photo'
   )
 order by p.proname;

\echo '== 3. Authority definitions =='
select case
         when to_regprocedure('public.is_eligible(uuid)') is null then 'MISSING is_eligible'
         when pg_get_functiondef('public.is_eligible(uuid)'::regprocedure) like '%temporary_avatar_is_active%'
           then 'OK: is_eligible uses temporary avatar'
         else 'FAIL: is_eligible does not use temporary avatar'
       end as is_eligible_authority;

select case
         when to_regprocedure('public.can_read_content(uuid)') is null then 'MISSING can_read_content'
         else 'OK: read authority exists'
       end as read_authority;

select case
         when to_regprocedure('public.onboarding_get_state()') is null then 'MISSING onboarding_get_state'
         when pg_get_functiondef('public.onboarding_get_state()'::regprocedure) like '%temporaryAvatar%'
           then 'OK: onboarding_get_state additive fields'
         else 'FAIL: onboarding_get_state lacks temporaryAvatar'
       end as onboarding_contract;

\echo '== 4. Read policies that still depend on participation =='
select schemaname, tablename, policyname, cmd,
       coalesce(qual, '') as using_expression
  from pg_policies
 where schemaname = 'public'
   and cmd = 'SELECT'
   and coalesce(qual, '') ilike '%is_eligible%'
 order by tablename, policyname;
-- Expected: 0 rows. Any row here can block an expired user from reading.

\echo '== 5. Private-contact guard =='
select case
         when to_regclass('public.private_requests') is null then 'SKIP: private_requests absent'
         when exists (
           select 1 from pg_trigger
            where tgrelid = 'public.private_requests'::regclass
              and tgname = 'private_requests_real_photo_guard'
              and not tgisinternal
         ) then 'OK: private_requests_real_photo_guard present'
         else 'FAIL: private request trigger absent'
       end as private_guard;

\echo '== 6. Clock invariants (read-only) =='
\if :has_temp_table
  select count(*) as rows_total from public.profile_temporary_avatars;

  select count(*) as invalid_window
    from public.profile_temporary_avatars
   where started_at is not null
     and expires_at is distinct from started_at + interval '24 hours';

  select count(*) as expires_without_start
    from public.profile_temporary_avatars
   where started_at is null and expires_at is not null;

  select count(*) as started_before_profile_created
    from public.profile_temporary_avatars t
    join public.profiles p on p.id = t.profile_id
   where t.started_at is not null and t.started_at < p.created_at;

  select count(*) as variant_out_of_range
    from public.profile_temporary_avatars
   where variant < 1 or variant > 50;

  select count(*) as null_variant
    from public.profile_temporary_avatars
   where variant is null;

  select count(*) as duplicate_profiles
    from (select profile_id from public.profile_temporary_avatars
           group by profile_id having count(*) > 1) d;
\else
  select 'SKIP: clock invariants need profile_temporary_avatars' as result;
\endif

\echo '== 7. Client privileges on the ledger =='
select case
         when not exists (select 1 from pg_roles where rolname = 'anon') then 'SKIP: anon role absent'
         when to_regclass('public.profile_temporary_avatars') is null then 'SKIP: table absent'
         when has_table_privilege('anon', 'public.profile_temporary_avatars', 'SELECT') then 'FAIL: anon can SELECT'
         else 'OK: anon cannot SELECT'
       end as anon_access;

select case
         when not exists (select 1 from pg_roles where rolname = 'authenticated') then 'SKIP: authenticated role absent'
         when to_regclass('public.profile_temporary_avatars') is null then 'SKIP: table absent'
         when has_table_privilege('authenticated', 'public.profile_temporary_avatars', 'SELECT')
           or has_table_privilege('authenticated', 'public.profile_temporary_avatars', 'INSERT')
           or has_table_privilege('authenticated', 'public.profile_temporary_avatars', 'UPDATE')
           or has_table_privilege('authenticated', 'public.profile_temporary_avatars', 'DELETE')
           then 'FAIL: authenticated has table privileges'
         else 'OK: authenticated has no table privileges'
       end as authenticated_access;

\echo '== 8. Profile/photo prerequisites =='
select case when to_regclass('public.profile_photo_versions') is null then 'FAIL: profile_photo_versions absent'
            else 'OK: profile_photo_versions present' end as photo_table;
select case when to_regclass('public.onboarding_completions') is null then 'FAIL: onboarding_completions absent'
            else 'OK: onboarding_completions present' end as completion_table;
select case when to_regclass('public.onboarding_policy_receipts') is null then 'FAIL: onboarding_policy_receipts absent'
            else 'OK: onboarding_policy_receipts present' end as receipt_table;
select case when to_regclass('public.private_requests') is null then 'FAIL: private_requests absent'
            else 'OK: private_requests present' end as private_table;

\echo '== 9. Legacy isolation =='
select case
         when to_regclass('public.legacy_content') is null then 'SKIP: no legacy_content table'
         else 'OK: verifier performs no content writes'
       end as legacy_note;
