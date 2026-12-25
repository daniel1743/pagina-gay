\pset pager off
\pset format unaligned
\pset tuples_only on
begin read only;
do $guard$
begin
  if current_setting('transaction_read_only') <> 'on' then
    raise exception 'READ_ONLY_GUARD_FAILED';
  end if;
end
$guard$;
with targets(name) as (values
  ('notifications'),('profiles'),('conversations'),('conversation_members'),
  ('private_requests'),('private_messages'),('private_message_receipts'),
  ('room_presence'),('blocks'),('user_preferences'),('profile_private_settings'),
  ('rooms'),('media_objects'),('messages')
)
select jsonb_pretty(jsonb_build_object(
  'transaction_read_only', current_setting('transaction_read_only'),
  'indexes', (
    select jsonb_agg(jsonb_build_object('table', t.name, 'name', idx.indexname, 'definition', idx.indexdef) order by t.name, idx.indexname)
    from targets t
    join pg_indexes idx on idx.schemaname='public' and idx.tablename=t.name
  ),
  'policy_target_tables', (
    select jsonb_agg(jsonb_build_object(
      'table', c.relname,
      'rls', c.relrowsecurity, 'force_rls', c.relforcerowsecurity,
      'columns', (
        select jsonb_agg(jsonb_build_object('name', ic.column_name, 'type', ic.data_type, 'default', ic.column_default) order by ic.ordinal_position)
        from information_schema.columns ic
        where ic.table_schema='public' and ic.table_name=c.relname
      ),
      'policies', (
        select jsonb_agg(jsonb_build_object('name', pol.policyname, 'permissive', pol.permissive, 'roles', pol.roles, 'cmd', pol.cmd, 'qual', pol.qual, 'with_check', pol.with_check) order by pol.policyname)
        from pg_policies pol where pol.schemaname='public' and pol.tablename=c.relname
      ),
      'triggers', (
        select jsonb_agg(jsonb_build_object('name', tr.tgname, 'enabled', tr.tgenabled, 'function', fn.proname, 'definition', pg_get_triggerdef(tr.oid)) order by tr.tgname)
        from pg_trigger tr
        join pg_proc fn on fn.oid=tr.tgfoid
        where tr.tgrelid=c.oid and not tr.tgisinternal
      )
    ) order by c.relname)
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind='r'
      and c.relname in ('user_preferences','profile_private_settings','rooms','media_objects','messages')
  ),
  'security_functions', (
    select jsonb_agg(jsonb_build_object(
      'name', p.proname,
      'identity_arguments', pg_get_function_identity_arguments(p.oid),
      'owner', pg_get_userbyid(p.proowner),
      'security_definer', p.prosecdef,
      'volatility', p.provolatile,
      'config', p.proconfig,
      'acl', p.proacl::text,
      'effective_execute', jsonb_build_object(
        'anon', has_function_privilege('anon', p.oid, 'EXECUTE'),
        'authenticated', has_function_privilege('authenticated', p.oid, 'EXECUTE')
      ),
      'definition', pg_get_functiondef(p.oid)
    ) order by p.proname, pg_get_function_identity_arguments(p.oid))
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname in (
      'protect_profile_system_fields','set_updated_at','is_user_blocked',
      'can_send_private_request','allow_private_requests'
    )
  ),
  'block_consumers', (
    select jsonb_agg(jsonb_build_object(
      'kind', kind, 'schema', schema_name, 'name', object_name, 'excerpt', excerpt
    ) order by kind, schema_name, object_name)
    from (
      select 'function' as kind, n.nspname as schema_name, p.proname as object_name,
             substr(p.prosrc, 1, 4000) as excerpt
      from pg_proc p join pg_namespace n on n.oid=p.pronamespace
      where n.nspname='public' and p.prosrc ilike '%blocks%'
      union all
      select 'policy' as kind, schemaname, tablename || '.' || policyname,
             concat_ws(' | ', qual, with_check)
      from pg_policies
      where schemaname='public' and (qual ilike '%blocks%' or with_check ilike '%blocks%')
    ) s
  ),
  'policies_referencing_profile_visibility', (
    select jsonb_agg(jsonb_build_object('table', tablename, 'policy', policyname, 'cmd', cmd, 'qual', qual, 'check', with_check) order by tablename, policyname)
    from pg_policies
    where schemaname='public'
      and (qual ilike '%profile_visible%' or with_check ilike '%profile_visible%'
        or qual ilike '%allow_private%' or with_check ilike '%allow_private%'
        or qual ilike '%show_online%' or with_check ilike '%show_online%')
  )
));
commit;
