-- CHACTIVO V2 · R34 · MODERATION WRITE POST-VERIFY · READ ONLY
-- Run only after an authorized migration. It does not insert test messages.

with checks(section, check_name, status, details) as (
  select 'rpc', 'acquire/release functions',
    case when to_regprocedure('public.moderation_lock_acquire(text,uuid,integer)') is not null
           and to_regprocedure('public.moderation_lock_release(text,uuid)') is not null
         then 'PASS' else 'FAIL' end,
    'server-only distributed lease API exists'
  union all
  select 'rpc', 'atomic moderated insert function',
    case when to_regprocedure('public.moderated_message_insert(text,uuid,uuid,text,uuid,text,uuid)') is not null
         then 'PASS' else 'FAIL' end,
    'lock ownership is checked in the same transaction as persistence'
  union all
  select 'effective_grants', 'authenticated direct INSERT',
    case when has_table_privilege('authenticated', 'public.messages', 'INSERT') then 'FAIL' else 'PASS' end,
    'client cannot bypass /api/rooms/send'
  union all
  select 'effective_grants', 'anon direct INSERT',
    case when has_table_privilege('anon', 'public.messages', 'INSERT') then 'FAIL' else 'PASS' end,
    'anon cannot write messages'
  union all
  select 'effective_grants', 'authenticated lock RPCs',
    case when (to_regprocedure('public.moderation_lock_acquire(text,uuid,integer)') is not null
               and has_function_privilege('authenticated', 'public.moderation_lock_acquire(text,uuid,integer)', 'EXECUTE'))
           or (to_regprocedure('public.moderation_lock_release(text,uuid)') is not null
               and has_function_privilege('authenticated', 'public.moderation_lock_release(text,uuid)', 'EXECUTE'))
         then 'FAIL' else 'PASS' end,
    'lock functions are not public RPCs'
  union all
  select 'effective_grants', 'authenticated moderated insert RPC',
    case when to_regprocedure('public.moderated_message_insert(text,uuid,uuid,text,uuid,text,uuid)') is not null
              and has_function_privilege('authenticated', 'public.moderated_message_insert(text,uuid,uuid,text,uuid,text,uuid)', 'EXECUTE')
         then 'FAIL' else 'PASS' end,
    'clients cannot call the protected insert RPC'
  union all
  select 'effective_grants', 'service_role moderated insert RPC',
    case when to_regprocedure('public.moderated_message_insert(text,uuid,uuid,text,uuid,text,uuid)') is not null
              and has_function_privilege('service_role', 'public.moderated_message_insert(text,uuid,uuid,text,uuid,text,uuid)', 'EXECUTE')
         then 'PASS' else 'FAIL' end,
    'server route can persist only after atomic lock validation'
  union all
  select 'effective_grants', 'service_role lock RPCs',
    case when to_regprocedure('public.moderation_lock_acquire(text,uuid,integer)') is not null
           and has_function_privilege('service_role', 'public.moderation_lock_acquire(text,uuid,integer)', 'EXECUTE')
           and to_regprocedure('public.moderation_lock_release(text,uuid)') is not null
           and has_function_privilege('service_role', 'public.moderation_lock_release(text,uuid)', 'EXECUTE')
         then 'PASS' else 'FAIL' end,
    'server can acquire and release leases'
  union all
  select 'locks', 'active leases',
    case when count(*) = 0 then 'PASS' else 'INFO' end,
    'active_lock_rows=' || count(*)::text || '; nonzero rows should expire or be investigated'
  from public.message_moderation_locks
)
select section, check_name, status, details
from checks
order by section, check_name;
