-- ============================================================================
-- M02_VERIFIER.sql
-- Read-only verification AFTER a separately authorized M02 application.
--
-- SELECT statements only. No message, profile or room is changed.
-- ============================================================================

-- 1. Provenance columns.
select 'M02_COLUMNS' as check_name,
       column_name,
       data_type,
       is_nullable,
       column_default
  from information_schema.columns
 where table_schema = 'public'
   and table_name = 'messages'
   and column_name in ('legacy_source', 'historical_author')
 order by column_name;

-- 2. Legacy username shape. This is captured, not changed.
select 'M02_USERNAME_COLUMN' as check_name,
       column_name,
       data_type,
       is_nullable,
       column_default
  from information_schema.columns
 where table_schema = 'public'
   and table_name = 'messages'
   and column_name = 'username';

-- 3. Population trigger.
select 'M02_TRIGGER' as check_name,
       t.tgname,
       t.tgenabled,
       pg_get_triggerdef(t.oid) as trigger_definition
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public'
   and c.relname = 'messages'
   and t.tgname = 'm02_messages_fill_username';

-- 4. Population function.
select 'M02_FUNCTION' as check_name,
       n.nspname,
       p.proname,
       pg_get_function_identity_arguments(p.oid) as arguments,
       pg_get_userbyid(p.proowner) as function_owner,
       p.prosecdef as security_definer,
       p.proconfig as function_config,
       p.provolatile as volatility
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname = 'm02_messages_fill_username';

-- 5. Data state. Expected at the promotion snapshot: 0 messages.
select 'M02_DATA' as check_name,
       count(*) as messages_total,
       count(*) filter (where legacy_source is not null) as with_legacy_source,
       count(*) filter (where historical_author is not null) as with_historical_author,
       count(*) filter (where username is null) as with_null_username
  from public.messages;

-- 6. Username compatibility verdict.
--    V2 omits username. It is compatible when the column is absent, is
--    nullable, has a default, or the fill trigger exists with a security
--    definer function and a fixed search_path.
select 'M02_USERNAME_COMPAT' as check_name,
       case
         when not exists (
           select 1
             from information_schema.columns
            where table_schema = 'public'
              and table_name = 'messages'
              and column_name = 'username'
         ) then 'PASS'
         when exists (
           select 1
             from information_schema.columns
            where table_schema = 'public'
              and table_name = 'messages'
              and column_name = 'username'
              and (is_nullable = 'YES' or column_default is not null)
         ) then 'PASS'
         when exists (
           select 1
             from pg_trigger t
             join pg_class c on c.oid = t.tgrelid
             join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public'
              and c.relname = 'messages'
              and t.tgname = 'm02_messages_fill_username'
              and t.tgenabled <> 'D'
         )
         and exists (
           select 1
             from pg_proc p
             join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public'
              and p.proname = 'm02_messages_fill_username'
              and p.prosecdef
              and p.proconfig is not null
              and exists (
                select 1
                  from unnest(p.proconfig) as cfg
                 where cfg like 'search_path=%'
              )
         ) then 'PASS'
         else 'FAIL'
       end as username_compat;

-- 7. Single verdict.
select 'M02_VERDICT' as check_name,
       case
         when exists (
           select 1
             from information_schema.columns
            where table_schema = 'public'
              and table_name = 'messages'
              and column_name = 'legacy_source'
              and data_type = 'text'
         )
         and exists (
           select 1
             from information_schema.columns
            where table_schema = 'public'
              and table_name = 'messages'
              and column_name = 'historical_author'
              and data_type = 'jsonb'
         )
         and (
           not exists (
             select 1
               from information_schema.columns
              where table_schema = 'public'
                and table_name = 'messages'
                and column_name = 'username'
           )
           or exists (
             select 1
               from information_schema.columns
              where table_schema = 'public'
                and table_name = 'messages'
                and column_name = 'username'
                and (is_nullable = 'YES' or column_default is not null)
           )
           or (
             exists (
               select 1
                 from pg_trigger t
                 join pg_class c on c.oid = t.tgrelid
                 join pg_namespace n on n.oid = c.relnamespace
                where n.nspname = 'public'
                  and c.relname = 'messages'
                  and t.tgname = 'm02_messages_fill_username'
                  and t.tgenabled <> 'D'
             )
             and exists (
               select 1
                 from pg_proc p
                 join pg_namespace n on n.oid = p.pronamespace
                where n.nspname = 'public'
                  and p.proname = 'm02_messages_fill_username'
                  and p.prosecdef
                  and p.proconfig is not null
             )
           )
         )
         then 'PASS'
         else 'FAIL'
       end as m02_verdict;
