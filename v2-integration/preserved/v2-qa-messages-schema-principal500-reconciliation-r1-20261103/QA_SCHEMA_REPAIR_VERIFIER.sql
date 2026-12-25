-- ============================================================================
-- V2_QA_MESSAGES_SCHEMA_PRINCIPAL500_RECONCILIATION_R1
-- QA_SCHEMA_REPAIR_VERIFIER (READ-ONLY)
--
-- Ejecutar DESPUÉS de QA_SCHEMA_REPAIR_CANDIDATE.sql, en QA.
-- No muta nada. Devuelve una tabla PASS/FAIL/INFO.
-- ============================================================================

with checks as (
  select 1 as ord, 'messages_client_id_column' as name,
    case when exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'messages'
        and column_name = 'client_id' and data_type = 'text' and is_nullable = 'YES'
    ) then 'PASS' else 'FAIL' end as status,
    coalesce((
      select data_type || ', nullable=' || is_nullable
      from information_schema.columns
      where table_schema = 'public' and table_name = 'messages' and column_name = 'client_id'
    ), 'missing') as detail

  union all
  select 2, 'messages_edited_at_column',
    case when exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'messages'
        and column_name = 'edited_at' and data_type = 'timestamp with time zone' and is_nullable = 'YES'
    ) then 'PASS' else 'FAIL' end,
    coalesce((
      select data_type || ', nullable=' || is_nullable
      from information_schema.columns
      where table_schema = 'public' and table_name = 'messages' and column_name = 'edited_at'
    ), 'missing')

  union all
  select 3, 'messages_is_historical_absent',
    case when not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'messages' and column_name = 'is_historical'
    ) then 'PASS' else 'FAIL' end,
    case when exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'messages' and column_name = 'is_historical'
    ) then 'UNEXPECTED_COLUMN_PRESENT' else 'absent_as_required' end

  union all
  select 4, 'messages_client_id_check',
    case when exists (
      select 1 from pg_constraint
      where conrelid = 'public.messages'::regclass
        and conname = 'messages_client_id_check'
        and contype = 'c'
        and convalidated
        and pg_get_constraintdef(oid) ilike '%char_length(client_id)%'
    ) then 'PASS' else 'FAIL' end,
    coalesce((
      select pg_get_constraintdef(oid)
      from pg_constraint
      where conrelid = 'public.messages'::regclass and conname = 'messages_client_id_check'
    ), 'missing')

  union all
  select 5, 'messages_room_author_client_uidx',
    case when exists (
      select 1
      from pg_index i
      join pg_class c on c.oid = i.indexrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public'
        and c.relname = 'messages_room_author_client_uidx'
        and i.indisunique
        and i.indpred is not null
    ) then 'PASS' else 'FAIL' end,
    coalesce((
      select pg_get_indexdef(i.indexrelid)
      from pg_index i
      join pg_class c on c.oid = i.indexrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'messages_room_author_client_uidx'
    ), 'missing')

  union all
  select 6, 'foundation_messages_columns',
    case when (
      select count(*) from information_schema.columns
      where table_schema = 'public' and table_name = 'messages'
        and column_name in ('legacy_source','legacy_message_id','historical_author','reply_to_id')
    ) = 4 then 'PASS' else 'FAIL' end,
    'expected 4/4 legacy columns'

  union all
  select 7, 'foundation_opin_columns',
    case when (
      select count(*) from information_schema.columns
      where table_schema = 'public' and table_name = 'opin_posts'
        and column_name in ('legacy_source','legacy_post_id','is_historical','expires_at')
    ) = 4 then 'PASS' else 'FAIL' end,
    'expected 4/4 opin columns'

  union all
  select 8, 'qa_marker_onboarding_completions',
    case when to_regclass('public.onboarding_completions') is not null then 'PASS' else 'FAIL' end,
    'QA marker'

  union all
  select 9, 'production_marker_auth_identity_links_absent',
    case when to_regclass('public.auth_identity_links') is null then 'PASS' else 'FAIL' end,
    'must be absent on QA'

  union all
  select 10, 'messages_total', 'INFO',
    (select count(*)::text from public.messages)

  union all
  select 11, 'messages_principal_total', 'INFO',
    (select count(*)::text from public.messages where room_id = 'principal')

  union all
  select 12, 'profiles_total', 'INFO',
    (select count(*)::text from public.profiles)

  union all
  select 13, 'opin_posts_total', 'INFO',
    (select count(*)::text from public.opin_posts)

  union all
  select 14, 'opin_comments_total', 'INFO',
    (select count(*)::text from public.opin_comments)

  union all
  select 15, 'client_id_non_null', 'INFO',
    (select count(*)::text from public.messages where client_id is not null)

  union all
  select 16, 'edited_at_non_null', 'INFO',
    (select count(*)::text from public.messages where edited_at is not null)

  union all
  select 17, 'duplicate_client_keys',
    case when (
      select count(*) from (
        select 1 from public.messages
        where author_id is not null and client_id is not null
        group by room_id, author_id, client_id
        having count(*) > 1
      ) d
    ) = 0 then 'PASS' else 'FAIL' end,
    'expected 0'
)
select ord as "#", name, status, detail
from checks
order by ord;
