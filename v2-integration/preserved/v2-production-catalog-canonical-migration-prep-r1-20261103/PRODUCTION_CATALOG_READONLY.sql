-- ============================================================================
-- PRODUCTION_CATALOG_READONLY.sql
-- Gate: V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1
-- Project: uvggszuvxdrdbaaedqyr (Production)
--
-- READ-ONLY CAPTURE. Run this file once in the Production SQL Editor.
-- Every statement is a SELECT over information_schema or pg_catalog.
-- No result is inferred by this package: until this file is executed and its
-- output is saved, policies and grants remain CATALOG_UNVERIFIED.
--
-- Required capture:
--   rooms, messages, profiles, product_rules,
--   onboarding_policy_receipts, profile_photo_versions, reports
--   RLS, policies, table/column grants for anon/authenticated/service_role,
--   functions is_eligible, person_card, app_get_rules, onboarding_get_state.
--
-- The result is evidence only. It does not authorize any change.
-- ============================================================================

-- 0. Project and role identity ------------------------------------------------
select '00_IDENTITY' as section,
       current_database() as database_name,
       current_user as current_role,
       current_setting('request.jwt.claim.ref', true) as jwt_ref,
       version() as server_version;

-- 1. Tables, owners and RLS flags ---------------------------------------------
select '01_TABLES_RLS' as section,
       n.nspname as schema_name,
       c.relname as table_name,
       pg_get_userbyid(c.relowner) as table_owner,
       c.relrowsecurity as rls_enabled,
       c.relforcerowsecurity as rls_forced
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public'
   and c.relname in (
     'rooms',
     'messages',
     'profiles',
     'product_rules',
     'onboarding_policy_receipts',
     'profile_photo_versions',
     'reports'
   )
 order by c.relname;

-- 2. Full column catalog -------------------------------------------------------
select '02_COLUMNS' as section,
       table_name,
       ordinal_position,
       column_name,
       data_type,
       udt_name,
       is_nullable,
       column_default,
       character_maximum_length,
       numeric_precision,
       numeric_scale
  from information_schema.columns
 where table_schema = 'public'
   and table_name in (
     'rooms',
     'messages',
     'profiles',
     'product_rules',
     'onboarding_policy_receipts',
     'profile_photo_versions',
     'reports'
   )
 order by table_name, ordinal_position;

-- 3. Policies -----------------------------------------------------------------
select '03_POLICIES' as section,
       schemaname,
       tablename,
       policyname,
       permissive,
       roles,
       cmd,
       qual,
       with_check
  from pg_policies
 where schemaname = 'public'
   and tablename in (
     'rooms',
     'messages',
     'profiles',
     'product_rules',
     'onboarding_policy_receipts',
     'profile_photo_versions',
     'reports'
   )
 order by tablename, policyname;

-- 4. Declared table grants ----------------------------------------------------
select '04_TABLE_GRANTS' as section,
       table_schema,
       table_name,
       grantor,
       grantee,
       privilege_type,
       is_grantable
  from information_schema.role_table_grants
 where table_schema = 'public'
   and table_name in (
     'rooms',
     'messages',
     'profiles',
     'product_rules',
     'onboarding_policy_receipts',
     'profile_photo_versions',
     'reports'
   )
 order by table_name, grantee, privilege_type;

-- 5. Effective table privileges for the three relevant roles ------------------
select '05_EFFECTIVE_TABLE_PRIVILEGES' as section,
       c.relname as table_name,
       r.role_name,
       has_table_privilege(r.role_name, c.oid, 'SELECT') as can_select,
       has_table_privilege(r.role_name, c.oid, 'INSERT') as can_insert,
       has_table_privilege(r.role_name, c.oid, 'UPDATE') as can_update,
       has_table_privilege(r.role_name, c.oid, 'DELETE') as can_delete
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
 cross join (values ('anon'), ('authenticated'), ('service_role')) as r(role_name)
 where n.nspname = 'public'
   and c.relname in (
     'rooms',
     'messages',
     'profiles',
     'product_rules',
     'onboarding_policy_receipts',
     'profile_photo_versions',
     'reports'
   )
 order by c.relname, r.role_name;

-- 6. Declared column grants ---------------------------------------------------
select '06_COLUMN_GRANTS' as section,
       table_schema,
       table_name,
       column_name,
       grantor,
       grantee,
       privilege_type,
       is_grantable
  from information_schema.column_privileges
 where table_schema = 'public'
   and table_name in (
     'rooms',
     'messages',
     'profiles',
     'product_rules',
     'onboarding_policy_receipts',
     'profile_photo_versions',
     'reports'
   )
 order by table_name, column_name, grantee, privilege_type;

-- 7. Declared grants on sensitive columns -------------------------------------
select '07_SENSITIVE_COLUMN_GRANTS' as section,
       table_schema,
       table_name,
       column_name,
       grantor,
       grantee,
       privilege_type,
       is_grantable
  from information_schema.column_privileges
 where table_schema = 'public'
   and table_name in ('profiles', 'messages', 'rooms')
   and column_name in (
     'email',
     'access_restricted',
     'age',
     'age_rule_version',
     'community_policy_accepted_at',
     'community_policy_version',
     'is_guest',
     'profile_visible',
     'username',
     'display_name',
     'legacy_source',
     'historical_author',
     'username_snapshot',
     'is_public',
     'is_active'
   )
 order by table_name, column_name, grantee, privilege_type;

-- 8. Required functions: definition metadata ---------------------------------
select '08_FUNCTIONS' as section,
       n.nspname as schema_name,
       p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as arguments,
       pg_get_function_result(p.oid) as result_type,
       pg_get_userbyid(p.proowner) as function_owner,
       p.prosecdef as security_definer,
       p.proconfig as function_config,
       p.provolatile as volatility,
       p.prokind as function_kind
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in (
     'is_eligible',
     'person_card',
     'app_get_rules',
     'onboarding_get_state'
   )
 order by p.proname, pg_get_function_identity_arguments(p.oid);

-- 9. Declared function grants -----------------------------------------------
select '09_FUNCTION_GRANTS' as section,
       routine_schema,
       routine_name,
       specific_name,
       grantor,
       grantee,
       privilege_type,
       is_grantable
  from information_schema.role_routine_grants
 where routine_schema = 'public'
   and routine_name in (
     'is_eligible',
     'person_card',
     'app_get_rules',
     'onboarding_get_state'
   )
 order by routine_name, grantee, privilege_type;

-- 10. Effective execute privileges for the three relevant roles --------------
select '10_EFFECTIVE_FUNCTION_PRIVILEGES' as section,
       p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as arguments,
       r.role_name,
       has_function_privilege(r.role_name, p.oid, 'EXECUTE') as can_execute
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 cross join (values ('anon'), ('authenticated'), ('service_role')) as r(role_name)
 where n.nspname = 'public'
   and p.proname in (
     'is_eligible',
     'person_card',
     'app_get_rules',
     'onboarding_get_state'
   )
 order by p.proname, pg_get_function_identity_arguments(p.oid), r.role_name;

-- 11. Constraints -------------------------------------------------------------
select '11_CONSTRAINTS' as section,
       c.relname as table_name,
       con.conname as constraint_name,
       case con.contype
         when 'p' then 'PRIMARY KEY'
         when 'f' then 'FOREIGN KEY'
         when 'u' then 'UNIQUE'
         when 'c' then 'CHECK'
         when 'x' then 'EXCLUDE'
         else con.contype::text
       end as constraint_kind,
       pg_get_constraintdef(con.oid) as definition,
       con.convalidated as validated
  from pg_constraint con
  join pg_class c on c.oid = con.conrelid
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public'
   and c.relname in (
     'rooms',
     'messages',
     'profiles',
     'product_rules',
     'onboarding_policy_receipts',
     'profile_photo_versions',
     'reports'
   )
 order by c.relname, constraint_kind, con.conname;

-- 12. Indexes -----------------------------------------------------------------
select '12_INDEXES' as section,
       schemaname,
       tablename,
       indexname,
       indexdef
  from pg_indexes
 where schemaname = 'public'
   and tablename in (
     'rooms',
     'messages',
     'profiles',
     'product_rules',
     'onboarding_policy_receipts',
     'profile_photo_versions',
     'reports'
   )
 order by tablename, indexname;

-- 13. Triggers ----------------------------------------------------------------
select '13_TRIGGERS' as section,
       c.relname as table_name,
       t.tgname as trigger_name,
       t.tgenabled as trigger_enabled,
       pg_get_triggerdef(t.oid) as trigger_definition,
       pg_get_userbyid(p.proowner) as trigger_function_owner
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
  join pg_proc p on p.oid = t.tgfoid
 where n.nspname = 'public'
   and c.relname in (
     'rooms',
     'messages',
     'profiles',
     'product_rules',
     'onboarding_policy_receipts',
     'profile_photo_versions',
     'reports'
   )
   and not t.tgisinternal
 order by c.relname, t.tgname;

-- 14. Data-state snapshot, limited to columns that already exist ------------
select '14_ROOMS_STATE' as section,
       count(*) as rooms_total,
       count(*) filter (where is_active) as rooms_active,
       count(*) filter (where id = 'principal') as principal_rows
  from public.rooms;

select '14_PRINCIPAL_ROW' as section,
       id,
       name,
       is_active
  from public.rooms
 where id = 'principal';

select '14_MESSAGES_STATE' as section,
       count(*) as messages_total,
       count(*) filter (where deleted_at is not null) as messages_deleted
  from public.messages;

select '14_PROFILES_STATE' as section,
       count(*) as profiles_total
  from public.profiles;

-- 15. Dependency-table presence ----------------------------------------------
select '15_DEPENDENCY_TABLES' as section,
       t.table_name,
       (c.oid is not null) as table_exists,
       c.relrowsecurity as rls_enabled
  from (values
    ('product_rules'),
    ('onboarding_policy_receipts'),
    ('profile_photo_versions'),
    ('reports')
  ) as t(table_name)
  left join (
    select c.oid, c.relname, c.relrowsecurity
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
  ) c on c.relname = t.table_name;

-- END OF READ-ONLY CAPTURE
