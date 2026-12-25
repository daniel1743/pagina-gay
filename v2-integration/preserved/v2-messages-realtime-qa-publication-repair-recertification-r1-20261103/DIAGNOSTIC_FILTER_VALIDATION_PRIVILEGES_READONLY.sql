-- ============================================================================
-- DIAGNOSTIC_FILTER_VALIDATION_PRIVILEGES_READONLY.sql
-- Gate:   V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1
-- Target: lbabocnkvdxjuddbaarn (QA ONLY)
--
-- READ-ONLY. No DDL, no DML, no temp tables, no side effects.
--
-- Purpose: after the messages publication repair, filtered postgres_changes
-- subscriptions are rejected with
--   ERROR P0001 (raise_exception) invalid column for filter <col>
-- for public.messages AND for public.notifications (a member before the
-- repair). This script only *observes* the privileges and replica identity
-- that Realtime's filter validation depends on. It changes nothing.
--
-- NOT required to close this gate. Provided for the next authorized gate.
-- ============================================================================

with roleinfo as (
  select r.rolname,
         r.rolcanlogin,
         r.rolbypassrls,
         r.rolsuper
    from pg_roles r
   where r.rolname in ('supabase_realtime_admin', 'supabase_admin',
                       'authenticated', 'anon', 'service_role')
), pub as (
  select p.* from pg_publication p where p.pubname = 'supabase_realtime'
), members as (
  select coalesce(jsonb_agg(jsonb_build_object('schema', schemaname, 'table', tablename)
                            order by schemaname, tablename), '[]'::jsonb) as members,
         count(*) as member_count
    from pg_publication_tables
   where pubname = 'supabase_realtime'
)
select jsonb_pretty(
  jsonb_build_object(
    'gate', 'V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1',
    'diagnostic', 'FILTER_VALIDATION_PRIVILEGES',
    'captured_at', now(),
    'database', current_database(),
    'database_user', current_user,
    'server_version', current_setting('server_version'),

    'publication_exists', exists (select 1 from pub),
    'publication_for_all_tables', (select puballtables from pub),
    'members', (select members from members),
    'member_count', (select member_count from members),

    'roles', (select jsonb_agg(jsonb_build_object(
                        'role', rolname,
                        'can_login', rolcanlogin,
                        'bypassrls', rolbypassrls,
                        'superuser', rolsuper))
                       order by rolname
                from roleinfo),

    'realtime_role_exists', exists (
      select 1 from pg_roles where rolname = 'supabase_realtime_admin'
    ),
    'realtime_role_public_schema_usage', has_schema_privilege(
      'supabase_realtime_admin', 'public', 'USAGE'
    ),

    'privileges', jsonb_build_object(
      'messages_select', has_table_privilege('supabase_realtime_admin', 'public.messages', 'SELECT'),
      'messages_any_column', has_any_column_privilege('supabase_realtime_admin', 'public.messages', 'SELECT'),
      'notifications_select', has_table_privilege('supabase_realtime_admin', 'public.notifications', 'SELECT'),
      'rooms_select', has_table_privilege('supabase_realtime_admin', 'public.rooms', 'SELECT'),
      'messages_select_authenticated', has_table_privilege('authenticated', 'public.messages', 'SELECT'),
      'messages_select_anon', has_table_privilege('anon', 'public.messages', 'SELECT')
    ),

    'replica_identity', jsonb_build_object(
      'messages', (select case c.relreplident
                            when 'd' then 'DEFAULT' when 'n' then 'NOTHING'
                            when 'f' then 'FULL' when 'i' then 'INDEX'
                            else c.relreplident::text end
                     from pg_class c join pg_namespace n on n.oid = c.relnamespace
                    where n.nspname = 'public' and c.relname = 'messages'),
      'notifications', (select case c.relreplident
                            when 'd' then 'DEFAULT' when 'n' then 'NOTHING'
                            when 'f' then 'FULL' when 'i' then 'INDEX'
                            else c.relreplident::text end
                     from pg_class c join pg_namespace n on n.oid = c.relnamespace
                    where n.nspname = 'public' and c.relname = 'notifications')
    ),

    'explicit_role_table_grants', coalesce((
      select jsonb_agg(jsonb_build_object(
               'table', table_schema || '.' || table_name,
               'privilege', privilege_type,
               'grantable', is_grantable)
             order by table_name, privilege_type)
        from information_schema.role_table_grants
       where grantee = 'supabase_realtime_admin'
         and table_schema = 'public'
         and table_name in ('messages', 'notifications', 'rooms')
    ), '[]'::jsonb),

    'principal500_rows', (
      select count(*) from public.messages
       where import_batch = 'principal500-qa-retry-r1-20261103-1210'
    ),
    'messages_total', (select count(*) from public.messages),
    'messages_in_principal', (select count(*) from public.messages where room_id = 'principal'),
    'messages_replies', (select count(*) from public.messages where reply_to_id is not null),
    'duplicate_legacy_message_ids', (
      select count(*) from (
        select legacy_message_id from public.messages
         where legacy_message_id is not null
         group by legacy_message_id having count(*) > 1
      ) d
    )
  )
) as diagnostic_state;
