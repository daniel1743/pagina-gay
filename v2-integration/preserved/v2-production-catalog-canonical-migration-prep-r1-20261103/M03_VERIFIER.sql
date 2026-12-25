-- ============================================================================
-- M03_VERIFIER.sql
-- Read-only verification AFTER a separately authorized M03 application.
--
-- SELECT statements only. No profile data is changed or exposed.
-- ============================================================================

-- 1. Column shape.
select 'M03_COLUMN' as check_name,
       column_name,
       data_type,
       is_nullable,
       column_default,
       character_maximum_length
  from information_schema.columns
 where table_schema = 'public'
   and table_name = 'profiles'
   and column_name = 'email';

-- 2. Effective privileges on the sensitive column.
select 'M03_PRIVILEGES' as check_name,
       r.role_name,
       has_column_privilege(r.role_name, 'public.profiles', 'email', 'SELECT') as can_select,
       has_column_privilege(r.role_name, 'public.profiles', 'email', 'INSERT') as can_insert,
       has_column_privilege(r.role_name, 'public.profiles', 'email', 'UPDATE') as can_update,
       has_column_privilege(r.role_name, 'public.profiles', 'email', 'REFERENCES') as can_reference
  from (values ('anon'), ('authenticated'), ('service_role')) as r(role_name);

-- 3. Data state. This is informational at this gate: the column is new and no
--    backfill is performed. The auth trigger may populate it later.
select 'M03_DATA' as check_name,
       count(*) as profiles_total,
       count(*) filter (where email is not null) as profiles_with_email
  from public.profiles;

-- 4. Single verdict. Authenticated read/write must remain false; anon must
--    remain false. service_role administrative access is expected.
select 'M03_VERDICT' as check_name,
       case
         when exists (
           select 1
             from information_schema.columns
            where table_schema = 'public'
              and table_name = 'profiles'
              and column_name = 'email'
              and data_type = 'text'
              and is_nullable = 'YES'
         )
         and not has_column_privilege('anon', 'public.profiles', 'email', 'SELECT')
         and not has_column_privilege('authenticated', 'public.profiles', 'email', 'SELECT')
         and not has_column_privilege('authenticated', 'public.profiles', 'email', 'UPDATE')
         then 'PASS'
         else 'FAIL'
       end as m03_verdict;
