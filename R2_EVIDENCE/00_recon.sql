\pset pager off
\pset format unaligned
\pset tuples_only on
select jsonb_pretty(jsonb_build_object(
  'database', current_database(),
  'user', current_user,
  'server_version', current_setting('server_version'),
  'transaction_read_only', current_setting('transaction_read_only'),
  'tables', (
    select jsonb_agg(jsonb_build_object('schema', n.nspname, 'name', c.relname, 'rls', c.relrowsecurity, 'force_rls', c.relforcerowsecurity) order by c.relname)
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind='r'
      and c.relname in ('notifications','notification_preferences','profiles','conversations','conversation_members','private_requests','private_messages','private_message_receipts','room_presence','blocks','users')
  ),
  'functions', (
    select jsonb_agg(jsonb_build_object('schema', n.nspname, 'name', p.proname, 'args', pg_get_function_identity_arguments(p.oid), 'secdef', p.prosecdef, 'owner', pg_get_userbyid(p.proowner)) order by p.proname, pg_get_function_identity_arguments(p.oid))
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname in ('is_conversation_member','get_or_create_direct_conversation','send_private_request','respond_private_request','send_private_message','mark_private_message_receipts')
  ),
  'policies_referencing_membership', (
    select jsonb_agg(jsonb_build_object('schema', schemaname, 'table', tablename, 'policy', policyname, 'cmd', cmd, 'roles', roles, 'qual', qual, 'check', with_check) order by schemaname, tablename, policyname)
    from pg_policies
    where (qual ilike '%is_conversation_member%' or with_check ilike '%is_conversation_member%')
  ),
  'realtime_publication', (
    select jsonb_agg(jsonb_build_object('schema', schemaname, 'table', tablename) order by schemaname, tablename)
    from pg_publication_tables where pubname='supabase_realtime'
  ),
  'notification_insert_grantees', (
    select jsonb_agg(jsonb_build_object('grantee', grantee, 'privilege', privilege_type, 'is_grantable', is_grantable) order by grantee)
    from information_schema.role_table_grants
    where table_schema='public' and table_name='notifications' and privilege_type='INSERT'
  )
));
