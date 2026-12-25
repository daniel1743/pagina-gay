-- ============================================================================
-- QA_MESSAGES_REALTIME_PUBLICATION_VERIFIER_READONLY.sql
-- Gate:   V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1
-- Target: lbabocnkvdxjuddbaarn (QA ONLY)
--
-- READ-ONLY. No DDL, no DML, no temp tables, no side effects.
-- Returns a single JSON row to copy into EXECUTION_RECEIPT.md / POST_PUBLICATION_STATE.md.
-- Run before and after the repair.
-- ============================================================================

with pub as (
  select p.*
    from pg_publication p
   where p.pubname = 'supabase_realtime'
), members as (
  select coalesce(
           jsonb_agg(
             jsonb_build_object('schema', schemaname, 'table', tablename)
             order by schemaname, tablename
           ),
           '[]'::jsonb
         ) as members,
         count(*) as member_count
    from pg_publication_tables
   where pubname = 'supabase_realtime'
)
select jsonb_pretty(
  jsonb_build_object(
    'gate', 'V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1',
    'captured_at', now(),
    'database', current_database(),
    'database_user', current_user,
    'server_version', current_setting('server_version'),

    'publication_exists', exists (select 1 from pub),
    'publication_for_all_tables', (select puballtables from pub),
    'publication_flags', (
      select jsonb_build_object(
               'pubname', pubname,
               'pubowner', pubowner::regrole::text,
               'puballtables', puballtables,
               'pubinsert', pubinsert,
               'pubupdate', pubupdate,
               'pubdelete', pubdelete,
               'pubtruncate', pubtruncate)
        from pub
    ),

    'messages_table_exists', exists (
      select 1
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public'
         and c.relname = 'messages'
         and c.relkind in ('r', 'p')
    ),
    'messages_relkind', (
      select c.relkind::text
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relname = 'messages'
    ),
    'messages_is_member', exists (
      select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'messages'
    ),
    'notifications_is_member', exists (
      select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'notifications'
    ),
    'members', (select members from members),
    'member_count', (select member_count from members),

    'messages_has_primary_key', exists (
      select 1
        from pg_index i
        join pg_class c on c.oid = i.indrelid
        join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relname = 'messages' and i.indisprimary
    ),
    'messages_replica_identity', (
      select case c.relreplident
               when 'd' then 'DEFAULT'
               when 'n' then 'NOTHING'
               when 'f' then 'FULL'
               when 'i' then 'INDEX'
               else c.relreplident::text
             end
        from pg_class c
        join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relname = 'messages'
    ),

    'principal500_rows', (
      select count(*) from public.messages
       where import_batch = 'principal500-qa-retry-r1-20261103-1210'
    ),
    'messages_total', (select count(*) from public.messages),
    'messages_in_principal', (
      select count(*) from public.messages where room_id = 'principal'
    ),
    'messages_replies', (
      select count(*) from public.messages where reply_to_id is not null
    ),
    'duplicate_legacy_message_ids', (
      select count(*)
        from (
          select legacy_message_id
            from public.messages
           where legacy_message_id is not null
           group by legacy_message_id
          having count(*) > 1
        ) d
    ),
    'principal_room_active_public', (
      select bool_and(is_active and is_public)
        from public.rooms
       where id = 'principal'
    )
  )
) as verifier_state;
