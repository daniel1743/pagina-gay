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
select jsonb_pretty(jsonb_build_object(
  'transaction_read_only', current_setting('transaction_read_only'),
  'notification_preferences_exists', to_regclass('public.notification_preferences') is not null,
  'notification_like_relations', (
    select jsonb_agg(jsonb_build_object(
      'schema', n.nspname, 'name', c.relname, 'relkind', c.relkind,
      'rls', c.relrowsecurity, 'force_rls', c.relforcerowsecurity,
      'owner', pg_get_userbyid(c.relowner),
      'acl', c.relacl::text
    ) order by n.nspname, c.relname)
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname like 'notification%'
  ),
  'notification_like_columns', (
    select jsonb_agg(jsonb_build_object(
      'table', table_name, 'position', ordinal_position, 'name', column_name,
      'type', data_type, 'nullable', is_nullable, 'default', column_default
    ) order by table_name, ordinal_position)
    from information_schema.columns
    where table_schema='public' and table_name like 'notification%'
  ),
  'notification_like_policies', (
    select jsonb_agg(jsonb_build_object(
      'table', tablename, 'name', policyname, 'permissive', permissive,
      'roles', roles, 'cmd', cmd, 'qual', qual, 'with_check', with_check
    ) order by tablename, policyname)
    from pg_policies where schemaname='public' and tablename like 'notification%'
  ),
  'notification_like_grants', (
    select jsonb_agg(jsonb_build_object(
      'table', table_name, 'grantee', grantee, 'privilege', privilege_type, 'grantable', is_grantable
    ) order by table_name, grantee, privilege_type)
    from information_schema.role_table_grants
    where table_schema='public' and table_name like 'notification%'
  )
));
commit;
