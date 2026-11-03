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
  ('notifications'),('notification_preferences'),('profiles'),('conversations'),
  ('conversation_members'),('private_requests'),('private_messages'),
  ('private_message_receipts'),('room_presence'),('blocks'),('users')
),
tbl as (
  select t.name, c.oid, c.relowner, c.relrowsecurity, c.relforcerowsecurity,
         c.reltuples::bigint as est_rows, c.relacl,
         obj_description(c.oid,'pg_class') as comment
  from targets t join pg_class c on c.relname=t.name
  join pg_namespace n on n.oid=c.relnamespace and n.nspname='public' and c.relkind='r'
)
select jsonb_pretty(jsonb_build_object(
  'captured_at', now(),
  'database', current_database(),
  'session_user', session_user,
  'current_user', current_user,
  'server_version', current_setting('server_version'),
  'transaction_read_only', current_setting('transaction_read_only'),
  'roles', (
    select jsonb_agg(jsonb_build_object(
      'name', rolname, 'super', rolsuper, 'bypass_rls', rolbypassrls,
      'can_login', rolcanlogin, 'inherit', rolinherit
    ) order by rolname)
    from pg_roles
    where rolname in ('anon','authenticated','service_role','postgres','supabase_read_only_user','supabase_admin','authenticator')
  ),
  'publication', (
    select jsonb_build_object(
      'name', pubname, 'owner', pg_get_userbyid(pubowner),
      'insert', pubinsert, 'update', pubupdate, 'delete', pubdelete, 'truncate', pubtruncate,
      'tables', (
        select jsonb_agg(jsonb_build_object('schema', schemaname, 'table', tablename) order by schemaname, tablename)
        from pg_publication_tables pt where pt.pubname=p.pubname
      )
    )
    from pg_publication p where pubname='supabase_realtime'
  ),
  'tables', (
    select jsonb_agg(jsonb_build_object(
      'name', t.name,
      'oid', t.oid,
      'owner', pg_get_userbyid(t.relowner),
      'comment', t.comment,
      'rls_enabled', t.relrowsecurity,
      'rls_forced', t.relforcerowsecurity,
      'estimated_rows', t.est_rows,
      'table_acl', t.relacl::text,
      'columns', (
        select jsonb_agg(jsonb_build_object(
          'position', ic.ordinal_position,
          'name', ic.column_name,
          'data_type', ic.data_type,
          'udt_name', ic.udt_name,
          'nullable', ic.is_nullable,
          'default', ic.column_default,
          'identity', ic.is_identity,
          'generated', ic.is_generated,
          'max_length', ic.character_maximum_length
        ) order by ic.ordinal_position)
        from information_schema.columns ic
        where ic.table_schema='public' and ic.table_name=t.name
      ),
      'constraints', (
        select jsonb_agg(jsonb_build_object(
          'name', con.conname, 'type', con.contype,
          'definition', pg_get_constraintdef(con.oid),
          'is_local', con.conislocal, 'inherited', con.coninhcount
        ) order by con.contype, con.conname)
        from pg_constraint con where con.conrelid=t.oid
      ),
      'indexes', (
        select jsonb_agg(jsonb_build_object('name', idx.indexname, 'definition', idx.indexdef) order by idx.indexname)
        from pg_indexes idx where idx.schemaname='public' and idx.tablename=t.name
      ),
      'triggers', (
        select jsonb_agg(jsonb_build_object(
          'name', tr.tgname, 'enabled', tr.tgenabled,
          'definition', pg_get_triggerdef(tr.oid)
        ) order by tr.tgname)
        from pg_trigger tr where tr.tgrelid=t.oid and not tr.tgisinternal
      ),
      'policies', (
        select jsonb_agg(jsonb_build_object(
          'name', pol.policyname, 'permissive', pol.permissive,
          'roles', pol.roles, 'cmd', pol.cmd,
          'qual', pol.qual, 'with_check', pol.with_check
        ) order by pol.policyname)
        from pg_policies pol where pol.schemaname='public' and pol.tablename=t.name
      ),
      'grants', (
        select jsonb_agg(jsonb_build_object(
          'grantee', g.grantee, 'privilege', g.privilege_type, 'grantable', g.is_grantable
        ) order by g.grantee, g.privilege_type)
        from information_schema.role_table_grants g
        where g.table_schema='public' and g.table_name=t.name
      ),
      'column_grants', (
        select jsonb_agg(jsonb_build_object(
          'grantee', cg.grantee, 'column', cg.column_name,
          'privilege', cg.privilege_type, 'grantable', cg.is_grantable
        ) order by cg.grantee, cg.column_name, cg.privilege_type)
        from information_schema.column_privileges cg
        where cg.table_schema='public' and cg.table_name=t.name
      ),
      'effective_privileges', jsonb_build_object(
        'anon', jsonb_build_object(
          'SELECT', has_table_privilege('anon', format('public.%I',t.name), 'SELECT'),
          'INSERT', has_table_privilege('anon', format('public.%I',t.name), 'INSERT'),
          'UPDATE', has_table_privilege('anon', format('public.%I',t.name), 'UPDATE'),
          'DELETE', has_table_privilege('anon', format('public.%I',t.name), 'DELETE'),
          'TRUNCATE', has_table_privilege('anon', format('public.%I',t.name), 'TRUNCATE'),
          'REFERENCES', has_table_privilege('anon', format('public.%I',t.name), 'REFERENCES'),
          'TRIGGER', has_table_privilege('anon', format('public.%I',t.name), 'TRIGGER')
        ),
        'authenticated', jsonb_build_object(
          'SELECT', has_table_privilege('authenticated', format('public.%I',t.name), 'SELECT'),
          'INSERT', has_table_privilege('authenticated', format('public.%I',t.name), 'INSERT'),
          'UPDATE', has_table_privilege('authenticated', format('public.%I',t.name), 'UPDATE'),
          'DELETE', has_table_privilege('authenticated', format('public.%I',t.name), 'DELETE'),
          'TRUNCATE', has_table_privilege('authenticated', format('public.%I',t.name), 'TRUNCATE'),
          'REFERENCES', has_table_privilege('authenticated', format('public.%I',t.name), 'REFERENCES'),
          'TRIGGER', has_table_privilege('authenticated', format('public.%I',t.name), 'TRIGGER')
        ),
        'service_role', jsonb_build_object(
          'SELECT', has_table_privilege('service_role', format('public.%I',t.name), 'SELECT'),
          'INSERT', has_table_privilege('service_role', format('public.%I',t.name), 'INSERT'),
          'UPDATE', has_table_privilege('service_role', format('public.%I',t.name), 'UPDATE'),
          'DELETE', has_table_privilege('service_role', format('public.%I',t.name), 'DELETE'),
          'TRUNCATE', has_table_privilege('service_role', format('public.%I',t.name), 'TRUNCATE'),
          'REFERENCES', has_table_privilege('service_role', format('public.%I',t.name), 'REFERENCES'),
          'TRIGGER', has_table_privilege('service_role', format('public.%I',t.name), 'TRIGGER')
        )
      ),
      'in_realtime_publication', exists (
        select 1 from pg_publication_tables pt
        where pt.pubname='supabase_realtime' and pt.schemaname='public' and pt.tablename=t.name
      ),
      'foreign_keys_out', (
        select jsonb_agg(jsonb_build_object(
          'name', con.conname,
          'definition', pg_get_constraintdef(con.oid),
          'referenced_schema', rn.nspname, 'referenced_table', rc.relname
        ) order by con.conname)
        from pg_constraint con
        join pg_class rc on rc.oid=con.confrelid
        join pg_namespace rn on rn.oid=rc.relnamespace
        where con.conrelid=t.oid and con.contype='f'
      ),
      'foreign_keys_in', (
        select jsonb_agg(jsonb_build_object(
          'name', con.conname,
          'source_schema', sn.nspname, 'source_table', sc.relname,
          'definition', pg_get_constraintdef(con.oid)
        ) order by sn.nspname, sc.relname, con.conname)
        from pg_constraint con
        join pg_class sc on sc.oid=con.conrelid
        join pg_namespace sn on sn.oid=sc.relnamespace
        where con.confrelid=t.oid and con.contype='f'
      )
    ) order by t.name)
    from tbl t
  ),
  'functions', (
    select jsonb_agg(jsonb_build_object(
      'oid', p.oid,
      'schema', n.nspname,
      'name', p.proname,
      'identity_arguments', pg_get_function_identity_arguments(p.oid),
      'arguments', pg_get_function_arguments(p.oid),
      'result', pg_get_function_result(p.oid),
      'owner', pg_get_userbyid(p.proowner),
      'security_definer', p.prosecdef,
      'volatility', p.provolatile,
      'strict', p.proisstrict,
      'returns_set', p.proretset,
      'parallel', p.proparallel,
      'config', p.proconfig,
      'acl', p.proacl::text,
      'grants', (
        select jsonb_agg(jsonb_build_object(
          'grantee', coalesce(pg_get_userbyid(x.grantee),'PUBLIC'),
          'privilege', x.privilege_type, 'grantable', x.is_grantable
        ) order by coalesce(pg_get_userbyid(x.grantee),'PUBLIC'), x.privilege_type)
        from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) x
      ),
      'effective_execute', jsonb_build_object(
        'anon', has_function_privilege('anon', p.oid, 'EXECUTE'),
        'authenticated', has_function_privilege('authenticated', p.oid, 'EXECUTE'),
        'service_role', has_function_privilege('service_role', p.oid, 'EXECUTE')
      ),
      'definition', pg_get_functiondef(p.oid)
    ) order by p.proname, pg_get_function_identity_arguments(p.oid))
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname in (
      'is_conversation_member','get_or_create_direct_conversation','send_private_request',
      'respond_private_request','send_private_message','mark_private_message_receipts'
    )
  ),
  'functions_referencing_membership_helper', (
    select jsonb_agg(jsonb_build_object(
      'oid', p.oid, 'schema', n.nspname, 'name', p.proname,
      'identity_arguments', pg_get_function_identity_arguments(p.oid),
      'security_definer', p.prosecdef,
      'definition', pg_get_functiondef(p.oid)
    ) order by p.proname, pg_get_function_identity_arguments(p.oid))
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.prosrc ilike '%is_conversation_member%'
  ),
  'views_referencing_membership_helper', (
    select jsonb_agg(jsonb_build_object('schema', schemaname, 'name', viewname, 'definition', definition) order by schemaname, viewname)
    from pg_views
    where schemaname='public' and definition ilike '%is_conversation_member%'
  ),
  'notification_writers', (
    select jsonb_agg(jsonb_build_object(
      'oid', p.oid, 'name', p.proname,
      'identity_arguments', pg_get_function_identity_arguments(p.oid),
      'security_definer', p.prosecdef,
      'definition', pg_get_functiondef(p.oid)
    ) order by p.proname, pg_get_function_identity_arguments(p.oid))
    from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public'
      and (p.prosrc ilike '%insert into public.notifications%'
        or p.prosrc ilike '%insert into notifications%'
        or p.prosrc ilike '%update public.notifications%'
        or p.prosrc ilike '%delete from public.notifications%')
  ),
  'notification_triggers', (
    select jsonb_agg(jsonb_build_object(
      'table', c.relname, 'trigger', tr.tgname, 'enabled', tr.tgenabled,
      'function_schema', fn.nspname, 'function_name', f.proname,
      'definition', pg_get_triggerdef(tr.oid)
    ) order by c.relname, tr.tgname)
    from pg_trigger tr
    join pg_class c on c.oid=tr.tgrelid
    join pg_namespace n on n.oid=c.relnamespace and n.nspname='public'
    join pg_proc f on f.oid=tr.tgfoid
    join pg_namespace fn on fn.oid=f.pronamespace
    where not tr.tgisinternal and c.relname in ('notifications')
  ),
  'all_fk_to_identity_tables', (
    select jsonb_agg(jsonb_build_object(
      'source_schema', sn.nspname, 'source_table', sc.relname,
      'name', con.conname,
      'referenced_schema', rn.nspname, 'referenced_table', rc.relname,
      'referenced_columns', (
        select jsonb_agg(ra.attname order by k.ord)
        from unnest(con.confkey) with ordinality k(attnum, ord)
        join pg_attribute ra on ra.attrelid=con.confrelid and ra.attnum=k.attnum
      ),
      'definition', pg_get_constraintdef(con.oid)
    ) order by sn.nspname, sc.relname, con.conname)
    from pg_constraint con
    join pg_class sc on sc.oid=con.conrelid
    join pg_namespace sn on sn.oid=sc.relnamespace
    join pg_class rc on rc.oid=con.confrelid
    join pg_namespace rn on rn.oid=rc.relnamespace
    where con.contype='f'
      and ((rn.nspname='auth' and rc.relname='users') or (rn.nspname='public' and rc.relname in ('users','profiles')))
  ),
  'public_tables_rls_context', (
    select jsonb_agg(jsonb_build_object(
      'name', c.relname, 'rls', c.relrowsecurity, 'force_rls', c.relforcerowsecurity,
      'policy_count', (select count(*) from pg_policies pol where pol.schemaname='public' and pol.tablename=c.relname),
      'anon_insert', has_table_privilege('anon', format('public.%I',c.relname), 'INSERT'),
      'authenticated_insert', has_table_privilege('authenticated', format('public.%I',c.relname), 'INSERT')
    ) order by c.relname)
    from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind='r'
  ),
  'default_acl', (
    select jsonb_agg(jsonb_build_object(
      'role', pg_get_userbyid(d.defaclrole),
      'schema', n.nspname,
      'object_type', d.defaclobjtype,
      'acl', d.defaclacl::text
    ) order by pg_get_userbyid(d.defaclrole), n.nspname, d.defaclobjtype)
    from pg_default_acl d left join pg_namespace n on n.oid=d.defaclnamespace
  ),
  'schema_privileges', (
    select jsonb_agg(jsonb_build_object(
      'schema', nspname,
      'anon_usage', has_schema_privilege('anon', oid, 'USAGE'),
      'authenticated_usage', has_schema_privilege('authenticated', oid, 'USAGE'),
      'service_role_usage', has_schema_privilege('service_role', oid, 'USAGE')
    ) order by nspname)
    from pg_namespace where nspname in ('public','auth','storage','realtime')
  )
));
commit;
