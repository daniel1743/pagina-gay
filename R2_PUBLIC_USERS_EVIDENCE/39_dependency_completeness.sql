\pset pager off
\pset format unaligned
\pset tuples_only on
begin read only;
select jsonb_pretty(jsonb_build_object(
  'captured_at', now(),
  'pg_depend_on_users', (
    select coalesce(jsonb_agg(distinct jsonb_build_object(
      'class', d.classid::regclass::text, 'objid', d.objid, 'obj', pg_describe_object(d.classid, d.objid, d.objsubid)
    )), '[]'::jsonb)
    from pg_depend d
    where d.refclassid = 'pg_class'::regclass and d.refobjid = 'public.users'::regclass
  ),
  'views_any_reference', (
    select coalesce(jsonb_agg(jsonb_build_object('schema', n.nspname, 'name', c.relname, 'kind', c.relkind)), '[]'::jsonb)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('v','m') and n.nspname not in ('pg_catalog','information_schema')
      and pg_get_viewdef(c.oid) ~* '\musers\M'
  ),
  'functions_any_users_word', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname, 'name', p.proname, 'args', pg_get_function_identity_arguments(p.oid),
      'secdef', p.prosecdef,
      'unqualified_users', p.prosrc ~* '\musers\M',
      'users_dml', p.prosrc ~* '\m(insert\s+into|update|delete\s+from|from)\s+(public\.)?users\M'
    )), '[]'::jsonb)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public','auth','storage') and p.prosrc ~* '\musers\M'
  ),
  'policies_any_users_word', (
    select coalesce(jsonb_agg(jsonb_build_object('schema',schemaname,'table',tablename,'policy',policyname)), '[]'::jsonb)
    from pg_policies
    where coalesce(qual,'') ~* '\musers\M' or coalesce(with_check,'') ~* '\musers\M'
  ),
  'triggers_any_users_word', (
    select coalesce(jsonb_agg(jsonb_build_object('table', c.oid::regclass::text, 'trigger', t.tgname, 'def', pg_get_triggerdef(t.oid))), '[]'::jsonb)
    from pg_trigger t join pg_class c on c.oid = t.tgrelid
    where not t.tgisinternal and pg_get_triggerdef(t.oid) ~* '\musers\M'
  ),
  'realtime', (
    select coalesce(jsonb_agg(jsonb_build_object('publication',pubname,'table',tablename)), '[]'::jsonb)
    from pg_publication_tables where tablename = 'users'
  ),
  'schema_grants', (
    select coalesce(jsonb_agg(jsonb_build_object('grantee',grantee,'privilege',privilege_type)), '[]'::jsonb)
    from information_schema.role_usage_grants where object_schema='public'
  )
));
commit;
