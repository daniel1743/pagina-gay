-- ============================================================================
-- M01_VERIFIER.sql
-- Read-only verification AFTER a separately authorized M01 application.
--
-- This file contains SELECT statements only. It does not create, change or
-- delete anything. Run it in the same Production SQL Editor and save the
-- output with the M01 evidence.
-- ============================================================================

-- 1. Column shape.
select 'M01_COLUMN' as check_name,
       column_name,
       data_type,
       is_nullable,
       column_default,
       character_maximum_length
  from information_schema.columns
 where table_schema = 'public'
   and table_name = 'rooms'
   and column_name = 'is_public';

-- 2. Full room inventory after M01.
select 'M01_ROOMS' as check_name,
       id,
       name,
       is_active,
       is_public
  from public.rooms
 order by id;

-- 3. Counts.
select 'M01_COUNTS' as check_name,
       count(*) as rooms_total,
       count(*) filter (where is_active) as rooms_active,
       count(*) filter (where id <> 'principal') as non_principal_total,
       count(*) filter (where id <> 'principal' and is_active) as non_principal_active,
       count(*) filter (where is_public) as rooms_public,
       count(*) filter (where is_public and is_active) as active_public,
       count(*) filter (where id <> 'principal' and is_public) as non_principal_public,
       count(*) filter (where is_public is null) as null_public
  from public.rooms;

-- 4. Principal row.
select 'M01_PRINCIPAL' as check_name,
       id,
       name,
       is_active,
       is_public
  from public.rooms
 where id = 'principal';

-- 5. Single verdict. Expected at the promotion snapshot:
--    rooms_total=10, non_principal_active=9, active_public=1,
--    non_principal_public=0, null_public=0, principal public=true.
select 'M01_VERDICT' as check_name,
       case
         when exists (
           select 1
             from information_schema.columns
            where table_schema = 'public'
              and table_name = 'rooms'
              and column_name = 'is_public'
              and data_type = 'boolean'
              and is_nullable = 'NO'
              and column_default ilike '%false%'
         )
         and (select count(*) from public.rooms) = 10
         and (select count(*) from public.rooms where is_active) = 10
         and (select count(*) from public.rooms where id <> 'principal' and is_active) = 9
         and (select count(*) from public.rooms where is_public and is_active) = 1
         and (select count(*) from public.rooms where id <> 'principal' and is_public) = 0
         and (select count(*) from public.rooms where is_public is null) = 0
         and (select is_public from public.rooms where id = 'principal') is true
         and (select is_active from public.rooms where id = 'principal') is true
         then 'PASS'
         else 'FAIL'
       end as m01_verdict;

-- 6. Dependency note. Any policy or view that already references the new
--    column must be reviewed before M01_ROLLBACK.sql is considered.
select 'M01_DEPENDENCIES' as check_name,
       d.classid::regclass as dependent_class,
       d.objid,
       d.deptype
  from pg_depend d
  join pg_attribute a
    on a.attrelid = d.refobjid
   and a.attnum = d.refobjsubid
 where d.refclassid = 'pg_class'::regclass
   and d.refobjid = 'public.rooms'::regclass
   and a.attname = 'is_public'
   and d.classid <> 'pg_attrdef'::regclass
 order by d.classid::regclass::text, d.objid;
