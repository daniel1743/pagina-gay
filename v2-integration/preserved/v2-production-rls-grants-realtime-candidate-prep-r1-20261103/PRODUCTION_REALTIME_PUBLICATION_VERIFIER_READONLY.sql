-- ============================================================================
-- CHACTIVO V2 — PRODUCTION REALTIME PUBLICATION VERIFIER (READ-ONLY)
-- GATE: V2_PRODUCTION_RLS_GRANTS_REALTIME_CANDIDATE_PREP_R1
-- STEP: P05 POST_VERIFIER
-- MODE: READ_ONLY — NO ALTER PUBLICATION, NO DDL, NO WRITES
--
-- Contrato exacto: publication | schema | table | expected | actual | pass
-- PASS/FAIL sólo para `messages`. Las tablas diferidas se reportan como INFO
-- (`pass = true`) porque el candidato no las toca; si ya eran miembros, el
-- dato queda visible para revisión, pero no se atribuye al candidato.
-- ============================================================================

with
pub as (
  select
    exists (select 1 from pg_publication where pubname = 'supabase_realtime') as publication_present,
    coalesce((select puballtables from pg_publication where pubname = 'supabase_realtime'), false) as publication_for_all
),
member as (
  select tablename
    from pg_publication_tables
   where pubname = 'supabase_realtime'
     and schemaname = 'public'
),
prereq as (
  select
    to_regclass('public.messages') is not null as messages_present,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname = 'public' and c.relname = 'messages'), false) as messages_rls,
    exists (select 1 from pg_policies
             where schemaname = 'public' and tablename = 'messages'
               and policyname = 'messages_select_public' and cmd = 'r'
               and 'authenticated' = any (roles)) as messages_select_policy,
    case when to_regclass('public.messages') is not null
      then has_table_privilege('authenticated','public.messages','SELECT') else false end as messages_auth_select,
    case when to_regclass('public.messages') is not null
      then has_table_privilege('anon','public.messages','SELECT') else false end as messages_anon_select,
    coalesce((select c.relreplident::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname = 'public' and c.relname = 'messages'), 'missing') as messages_replica_identity
),
expected as (
  select * from (values
    ('messages', true, 'REQUIRED_MVP'),
    ('message_reactions', false, 'DEFERRED_RLS_NOT_CERTIFIED'),
    ('blocks', false, 'DEFERRED_NOT_MVP_CHAT'),
    ('notifications', false, 'DEFERRED_OUT_OF_MVP'),
    ('room_presence', false, 'DEFERRED_PRESENCE_POLLING'),
    ('private_messages', false, 'DEFERRED_PRIVATE_CHAT'),
    ('private_message_receipts', false, 'DEFERRED_PRIVATE_CHAT'),
    ('conversations', false, 'DEFERRED_PRIVATE_CHAT'),
    ('private_typing', false, 'DEFERRED_PRIVATE_CHAT')
  ) as e(tablename, required, classification)
)
select
  'supabase_realtime' as publication,
  'public'            as schema,
  e.tablename         as "table",
  case when e.required then 'true' else 'NOT_ADDED_BY_CANDIDATE' end as expected,
  case when m.tablename is not null then 'member' else 'not_member' end as actual,
  case
    when e.required then (m.tablename is not null)
    else true
  end as pass
from expected e
left join member m on m.tablename = e.tablename
union all
select 'supabase_realtime', 'public', '__publication_exists__', 'true',
       p.publication_present::text, p.publication_present
from pub p
union all
select 'supabase_realtime', 'public', '__publication_not_for_all_tables__', 'false',
       p.publication_for_all::text, p.publication_for_all = false
from pub p
union all
select 'supabase_realtime', 'public', '__messages_present__', 'true',
       r.messages_present::text, r.messages_present
from prereq r
union all
select 'supabase_realtime', 'public', '__messages_rls_enabled__', 'true',
       r.messages_rls::text, r.messages_rls
from prereq r
union all
select 'supabase_realtime', 'public', '__messages_select_policy__', 'true',
       r.messages_select_policy::text, r.messages_select_policy
from prereq r
union all
select 'supabase_realtime', 'public', '__messages_auth_select_grant__', 'true',
       r.messages_auth_select::text, r.messages_auth_select
from prereq r
union all
select 'supabase_realtime', 'public', '__messages_anon_select_revoked__', 'false',
       r.messages_anon_select::text, r.messages_anon_select = false
from prereq r
union all
select 'supabase_realtime', 'public', '__messages_replica_identity_info__', 'INFO',
       r.messages_replica_identity, true
from prereq r
order by
  case when "table" = 'messages' then 0 else 1 end,
  "table";
