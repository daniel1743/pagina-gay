-- CHACTIVO V2 · R34 · MODERATION WRITE PREFLIGHT · READ ONLY
-- No DDL, DML, RPC execution or personal message content is read.

with checks(section, check_name, status, details) as (
  select 'objects', 'messages',
    case when to_regclass('public.messages') is not null then 'PASS' else 'FAIL' end,
    'message relation exists'
  union all
  select 'objects', 'message_moderation_locks',
    case when to_regclass('public.message_moderation_locks') is not null then 'PASS' else 'FAIL' end,
    'distributed lease relation exists'
  union all
  select 'rls', 'messages',
    case when to_regclass('public.messages') is not null
           and coalesce((select c.relrowsecurity from pg_class c where c.oid = to_regclass('public.messages')), false)
         then 'PASS' else 'FAIL' end,
    'messages RLS remains enabled'
  union all
  select 'rls', 'message_moderation_locks',
    case when to_regclass('public.message_moderation_locks') is not null
           and coalesce((select c.relrowsecurity from pg_class c where c.oid = to_regclass('public.message_moderation_locks')), false)
         then 'PASS' else 'FAIL' end,
    'lock table is not client-readable'
  union all
  select 'effective_grants', 'authenticated messages INSERT',
    case when has_table_privilege('authenticated', 'public.messages', 'INSERT') then 'FAIL' else 'PASS' end,
    'direct client writes must be revoked'
  union all
  select 'effective_grants', 'anon messages INSERT',
    case when has_table_privilege('anon', 'public.messages', 'INSERT') then 'FAIL' else 'PASS' end,
    'anon must not write messages'
  union all
  select 'effective_grants', 'authenticated messages SELECT',
    case when has_table_privilege('authenticated', 'public.messages', 'SELECT') then 'PASS' else 'FAIL' end,
    'chat reads remain available and are still RLS-bound'
  union all
  select 'rpc', 'moderated_message_insert service_role EXECUTE',
    case when to_regprocedure('public.moderated_message_insert(text,uuid,uuid,text,uuid,text,uuid)') is not null
           and has_function_privilege('service_role', 'public.moderated_message_insert(text,uuid,uuid,text,uuid,text,uuid)', 'EXECUTE') then 'PASS' else 'FAIL' end,
    'atomic lock validation and message insert function'
  union all
  select 'rpc', 'moderated_message_insert authenticated EXECUTE',
    case when to_regprocedure('public.moderated_message_insert(text,uuid,uuid,text,uuid,text,uuid)') is not null
           and has_function_privilege('authenticated', 'public.moderated_message_insert(text,uuid,uuid,text,uuid,text,uuid)', 'EXECUTE') then 'FAIL' else 'PASS' end,
    'clients cannot call the protected insert function'
  union all
  select 'rpc', 'moderation_lock_acquire authenticated EXECUTE',
    case when to_regprocedure('public.moderation_lock_acquire(text,uuid,integer)') is not null
           and has_function_privilege('authenticated', 'public.moderation_lock_acquire(text,uuid,integer)', 'EXECUTE') then 'FAIL' else 'PASS' end,
    'clients cannot acquire or forge the server lock'
  union all
  select 'rpc', 'moderation_lock_acquire service_role EXECUTE',
    case when to_regprocedure('public.moderation_lock_acquire(text,uuid,integer)') is not null
           and has_function_privilege('service_role', 'public.moderation_lock_acquire(text,uuid,integer)', 'EXECUTE') then 'PASS' else 'FAIL' end,
    'server route is the only lock caller'
  union all
  select 'rpc', 'moderation_lock_release authenticated EXECUTE',
    case when to_regprocedure('public.moderation_lock_release(text,uuid)') is not null
           and has_function_privilege('authenticated', 'public.moderation_lock_release(text,uuid)', 'EXECUTE') then 'FAIL' else 'PASS' end,
    'clients cannot release another request lock'
)
select section, check_name, status, details
from checks
order by section, check_name;
