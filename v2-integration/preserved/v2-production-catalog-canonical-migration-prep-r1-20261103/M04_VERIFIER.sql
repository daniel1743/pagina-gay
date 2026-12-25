-- ============================================================================
-- M04_VERIFIER.sql
-- Read-only verification AFTER a separately authorized M04 application.
--
-- SELECT statements only. No profile data is changed.
-- ============================================================================

-- 1. Column shape.
select 'M04_COLUMN' as check_name,
       column_name,
       data_type,
       is_nullable,
       column_default
  from information_schema.columns
 where table_schema = 'public'
   and table_name = 'profiles'
   and column_name = 'access_restricted';

-- 2. Effective privileges on the sensitive column.
select 'M04_PRIVILEGES' as check_name,
       r.role_name,
       has_column_privilege(r.role_name, 'public.profiles', 'access_restricted', 'SELECT') as can_select,
       has_column_privilege(r.role_name, 'public.profiles', 'access_restricted', 'INSERT') as can_insert,
       has_column_privilege(r.role_name, 'public.profiles', 'access_restricted', 'UPDATE') as can_update,
       has_column_privilege(r.role_name, 'public.profiles', 'access_restricted', 'REFERENCES') as can_reference
  from (values ('anon'), ('authenticated'), ('service_role')) as r(role_name);

-- 3. Data state. Expected at application: all four existing profiles false.
--    Later moderation may legitimately set true; this value is informational.
select 'M04_DATA' as check_name,
       count(*) as profiles_total,
       count(*) filter (where access_restricted) as profiles_restricted,
       count(*) filter (where access_restricted is null) as profiles_null_restricted
  from public.profiles;

-- 4. Single verdict.
select 'M04_VERDICT' as check_name,
       case
         when exists (
           select 1
             from information_schema.columns
            where table_schema = 'public'
              and table_name = 'profiles'
              and column_name = 'access_restricted'
              and data_type = 'boolean'
              and is_nullable = 'NO'
              and column_default ilike '%false%'
         )
         and not has_column_privilege('anon', 'public.profiles', 'access_restricted', 'SELECT')
         and not has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'SELECT')
         and not has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'UPDATE')
         and (select count(*) from public.profiles where access_restricted is null) = 0
         then 'PASS'
         else 'FAIL'
       end as m04_verdict;
