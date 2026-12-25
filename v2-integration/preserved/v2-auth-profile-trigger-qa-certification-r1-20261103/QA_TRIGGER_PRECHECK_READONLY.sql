-- ============================================================================
-- QA_TRIGGER_PRECHECK_READONLY.sql
-- Gate:   V2_AUTH_PROFILE_TRIGGER_QA_CERTIFICATION_R1
-- Target: lbabocnkvdxjuddbaarn (QA ONLY)
--
-- READ-ONLY. No DDL, no DML, no temp tables, no side effects.
-- Run in the QA SQL Editor (Owner) and return the single JSON row.
--
-- Verifies the canonical profile-creation trigger on auth.users, its function,
-- enabled state, the profiles defaults relevant to the contract, the identity
-- FK, and baseline counts. Does NOT create or modify anything.
-- ============================================================================

with trig as (
  select t.tgname,
         t.tgenabled,
         t.tgisinternal,
         pg_get_triggerdef(t.oid) as definition,
         n.nspname as function_schema,
         p.proname as function_name
    from pg_trigger t
    join pg_class c   on c.oid = t.tgrelid
    join pg_namespace cn on cn.oid = c.relnamespace
    join pg_proc p    on p.oid = t.tgfoid
    join pg_namespace n on n.oid = p.pronamespace
   where cn.nspname = 'auth'
     and c.relname = 'users'
     and not t.tgisinternal
), fn as (
  select n.nspname,
         p.proname,
         p.prosecdef,
         p.proconfig,
         pg_get_functiondef(p.oid) as definition
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname = 'handle_new_user_profile'
)
select jsonb_pretty(
  jsonb_build_object(
    'gate', 'V2_AUTH_PROFILE_TRIGGER_QA_CERTIFICATION_R1',
    'captured_at', now(),
    'database', current_database(),
    'database_user', current_user,
    'server_version', current_setting('server_version'),

    'auth_users_triggers', coalesce((
      select jsonb_agg(jsonb_build_object(
               'name', tgname,
               'enabled_code', tgenabled,
               'enabled', (tgenabled = 'O'),
               'internal', tgisinternal,
               'function', function_schema || '.' || function_name,
               'definition', definition)
             order by tgname)
        from trig
    ), '[]'::jsonb),

    'trigger_exists', exists (
      select 1 from trig where tgname = 'on_auth_user_created_profile'
    ),
    'trigger_enabled', coalesce((
      select (tgenabled = 'O') from trig
       where tgname = 'on_auth_user_created_profile'
    ), false),
    'trigger_enabled_code', (
      select tgenabled from trig
       where tgname = 'on_auth_user_created_profile'
    ),
    'trigger_function', (
      select function_schema || '.' || function_name from trig
       where tgname = 'on_auth_user_created_profile'
    ),
    'trigger_definition', (
      select definition from trig
       where tgname = 'on_auth_user_created_profile'
    ),

    'function_exists', exists (select 1 from fn),
    'function_security_definer', (select prosecdef from fn),
    'function_config', (select to_jsonb(proconfig) from fn),
    'function_definition', (select definition from fn),

    'profiles_columns', coalesce((
      select jsonb_agg(jsonb_build_object(
               'column', column_name,
               'type', data_type,
               'nullable', is_nullable,
               'default', column_default)
             order by ordinal_position)
        from information_schema.columns
       where table_schema = 'public'
         and table_name = 'profiles'
    ), '[]'::jsonb),

    'profiles_identity_fk', (
      select jsonb_build_object(
               'name', con.conname,
               'definition', pg_get_constraintdef(con.oid),
               'validated', con.convalidated,
               'delete_action', con.confdeltype)
        from pg_constraint con
       where con.conname = 'profiles_id_fkey'
         and con.conrelid = 'public.profiles'::regclass
    ),

    'counts', jsonb_build_object(
      'profiles', (select count(*) from public.profiles),
      'auth_users', (select count(*) from auth.users)
    )
  )
) as trigger_precheck;
