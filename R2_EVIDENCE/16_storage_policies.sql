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
  'storage_objects', jsonb_build_object(
    'rls', (select relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='storage' and c.relname='objects'),
    'force_rls', (select relforcerowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='storage' and c.relname='objects'),
    'policies', (
      select jsonb_agg(jsonb_build_object('name', policyname, 'permissive', permissive, 'roles', roles, 'cmd', cmd, 'qual', qual, 'with_check', with_check) order by policyname)
      from pg_policies where schemaname='storage' and tablename='objects'
    ),
    'grants', (
      select jsonb_agg(jsonb_build_object('grantee', grantee, 'privilege', privilege_type, 'grantable', is_grantable) order by grantee, privilege_type)
      from information_schema.role_table_grants where table_schema='storage' and table_name='objects'
    )
  ),
  'storage_buckets', (
    select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'public', public, 'file_size_limit', file_size_limit, 'allowed_mime_types', allowed_mime_types) order by id)
    from storage.buckets
  ),
  'storage_bucket_policies', (
    select jsonb_agg(jsonb_build_object('name', policyname, 'permissive', permissive, 'roles', roles, 'cmd', cmd, 'qual', qual, 'with_check', with_check) order by policyname)
    from pg_policies where schemaname='storage' and tablename='buckets'
  ),
  'storage_policy_membership_calls', (
    select jsonb_agg(jsonb_build_object('name', policyname, 'cmd', cmd, 'qual', qual, 'with_check', with_check) order by policyname)
    from pg_policies
    where schemaname='storage' and tablename='objects'
      and (qual ilike '%is_conversation_member%' or with_check ilike '%is_conversation_member%')
  )
));
commit;
