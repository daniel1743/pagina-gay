\pset pager off
\pset format unaligned
\pset tuples_only on
begin read only;

select jsonb_pretty(jsonb_build_object(

  'capture', jsonb_build_object(
    'lane', 'CHACTIVO_V2_R2_PUBLIC_USERS_LEGACY_CONTAINMENT_PREFLIGHT',
    'database', current_database(),
    'user', current_user,
    'server_version', current_setting('server_version'),
    'transaction_read_only', current_setting('transaction_read_only'),
    'captured_at', now()
  ),

  'table', (
    select jsonb_build_object(
      'oid', c.oid,
      'schema', n.nspname,
      'name', c.relname,
      'kind', c.relkind,
      'owner', pg_get_userbyid(c.relowner),
      'rls_enabled', c.relrowsecurity,
      'force_rls', c.relforcerowsecurity,
      'reltuples_estimate', c.reltuples,
      'persistence', c.relpersistence,
      'tablespace', coalesce(ts.spcname, 'pg_default'),
      'comment', obj_description(c.oid, 'pg_class')
    )
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_tablespace ts on ts.oid = c.reltablespace
    where n.nspname = 'public' and c.relname = 'users'
  ),

  'columns', (
    select jsonb_agg(jsonb_build_object(
      'ordinal', a.attnum,
      'name', a.attname,
      'type', format_type(a.atttypid, a.atttypmod),
      'nullable', not a.attnotnull,
      'default', pg_get_expr(d.adbin, d.adrelid),
      'identity', a.attidentity,
      'generated', a.attgenerated,
      'collation', case when a.attcollation <> 0 then (select collname from pg_collation where oid = a.attcollation) else null end,
      'comment', col_description(a.attrelid, a.attnum)
    ) order by a.attnum)
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
    where n.nspname = 'public' and c.relname = 'users'
      and a.attnum > 0 and not a.attisdropped
  ),

  'indexes', (
    select jsonb_agg(jsonb_build_object(
      'name', ic.relname,
      'definition', pg_get_indexdef(i.indexrelid),
      'primary', i.indisprimary,
      'unique', i.indisunique,
      'valid', i.indisvalid,
      'ready', i.indisready
    ) order by ic.relname)
    from pg_index i
    join pg_class ic on ic.oid = i.indexrelid
    join pg_class tc on tc.oid = i.indrelid
    join pg_namespace n on n.oid = tc.relnamespace
    where n.nspname = 'public' and tc.relname = 'users'
  ),

  'constraints', (
    select jsonb_agg(jsonb_build_object(
      'name', con.conname,
      'type', con.contype,
      'definition', pg_get_constraintdef(con.oid),
      'validated', con.convalidated,
      'deferrable', con.condeferrable
    ) order by con.contype, con.conname)
    from pg_constraint con
    join pg_class c on c.oid = con.conrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'users'
  ),

  'foreign_keys_inbound', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname,
      'table', c.relname,
      'constraint', con.conname,
      'columns', (select jsonb_agg(att.attname order by u.ord)
                  from unnest(con.conkey) with ordinality u(attnum, ord)
                  join pg_attribute att on att.attrelid = con.conrelid and att.attnum = u.attnum),
      'referenced_columns', (select jsonb_agg(att.attname order by u.ord)
                  from unnest(con.confkey) with ordinality u(attnum, ord)
                  join pg_attribute att on att.attrelid = con.confrelid and att.attnum = u.attnum),
      'on_update', con.confupdtype,
      'on_delete', con.confdeltype,
      'match_type', con.confmatchtype,
      'deferrable', con.condeferrable,
      'validated', con.convalidated,
      'definition', pg_get_constraintdef(con.oid)
    ) order by n.nspname, c.relname, con.conname), '[]'::jsonb)
    from pg_constraint con
    join pg_class c on c.oid = con.conrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_class rc on rc.oid = con.confrelid
    join pg_namespace rn on rn.oid = rc.relnamespace
    where con.contype = 'f' and rn.nspname = 'public' and rc.relname = 'users'
  ),

  'foreign_keys_outbound', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'constraint', con.conname,
      'target_schema', rn.nspname,
      'target_table', rc.relname,
      'definition', pg_get_constraintdef(con.oid)
    ) order by con.conname), '[]'::jsonb)
    from pg_constraint con
    join pg_class c on c.oid = con.conrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_class rc on rc.oid = con.confrelid
    join pg_namespace rn on rn.oid = rc.relnamespace
    where con.contype = 'f' and n.nspname = 'public' and c.relname = 'users'
  ),

  'triggers', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'name', t.tgname,
      'enabled', t.tgenabled,
      'definition', pg_get_triggerdef(t.oid),
      'function', (select pn.nspname || '.' || p.proname from pg_proc p join pg_namespace pn on pn.oid = p.pronamespace where p.oid = t.tgfoid),
      'security_definer_function', (select p.prosecdef from pg_proc p where p.oid = t.tgfoid)
    ) order by t.tgname), '[]'::jsonb)
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'users' and not t.tgisinternal
  ),

  'table_privileges', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'grantee', coalesce(nullif(grantee, ''), 'PUBLIC'),
      'privilege', privilege_type,
      'grantable', is_grantable
    ) order by coalesce(nullif(grantee, ''), 'PUBLIC'), privilege_type), '[]'::jsonb)
    from information_schema.role_table_grants
    where table_schema = 'public' and table_name = 'users'
  ),

  'column_privileges', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'grantee', coalesce(nullif(grantee, ''), 'PUBLIC'),
      'column', column_name,
      'privilege', privilege_type,
      'grantable', is_grantable
    ) order by coalesce(nullif(grantee, ''), 'PUBLIC'), column_name, privilege_type), '[]'::jsonb)
    from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'users'
  ),

  'effective_privileges', (
    select jsonb_build_object(
      'PUBLIC', jsonb_build_object(
        'select', has_table_privilege('public', 'public.users', 'SELECT'),
        'insert', has_table_privilege('public', 'public.users', 'INSERT'),
        'update', has_table_privilege('public', 'public.users', 'UPDATE'),
        'delete', has_table_privilege('public', 'public.users', 'DELETE'),
        'truncate', has_table_privilege('public', 'public.users', 'TRUNCATE'),
        'references', has_table_privilege('public', 'public.users', 'REFERENCES')
      ),
      'anon', jsonb_build_object(
        'select', has_table_privilege('anon', 'public.users', 'SELECT'),
        'insert', has_table_privilege('anon', 'public.users', 'INSERT'),
        'update', has_table_privilege('anon', 'public.users', 'UPDATE'),
        'delete', has_table_privilege('anon', 'public.users', 'DELETE'),
        'truncate', has_table_privilege('anon', 'public.users', 'TRUNCATE'),
        'references', has_table_privilege('anon', 'public.users', 'REFERENCES')
      ),
      'authenticated', jsonb_build_object(
        'select', has_table_privilege('authenticated', 'public.users', 'SELECT'),
        'insert', has_table_privilege('authenticated', 'public.users', 'INSERT'),
        'update', has_table_privilege('authenticated', 'public.users', 'UPDATE'),
        'delete', has_table_privilege('authenticated', 'public.users', 'DELETE'),
        'truncate', has_table_privilege('authenticated', 'public.users', 'TRUNCATE'),
        'references', has_table_privilege('authenticated', 'public.users', 'REFERENCES')
      ),
      'service_role', jsonb_build_object(
        'select', has_table_privilege('service_role', 'public.users', 'SELECT'),
        'insert', has_table_privilege('service_role', 'public.users', 'INSERT'),
        'update', has_table_privilege('service_role', 'public.users', 'UPDATE'),
        'delete', has_table_privilege('service_role', 'public.users', 'DELETE'),
        'truncate', has_table_privilege('service_role', 'public.users', 'TRUNCATE'),
        'references', has_table_privilege('service_role', 'public.users', 'REFERENCES')
      ),
      'authenticator', jsonb_build_object(
        'select', has_table_privilege('authenticator', 'public.users', 'SELECT'),
        'insert', has_table_privilege('authenticator', 'public.users', 'INSERT'),
        'update', has_table_privilege('authenticator', 'public.users', 'UPDATE'),
        'delete', has_table_privilege('authenticator', 'public.users', 'DELETE')
      )
    )
  ),

  'policies', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'oid', p.oid,
      'name', p.polname,
      'command', p.polcmd,
      'permissive', p.polpermissive,
      'roles', (select jsonb_agg(coalesce(r.rolname, 'PUBLIC') order by coalesce(r.rolname, 'PUBLIC'))
                from unnest(p.polroles) pr
                left join pg_roles r on r.oid = pr),
      'using', pg_get_expr(p.polqual, p.polrelid),
      'with_check', pg_get_expr(p.polwithcheck, p.polrelid)
    ) order by p.polname), '[]'::jsonb)
    from pg_policy p
    join pg_class c on c.oid = p.polrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'users'
  ),

  'views_referencing', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname, 'name', c.relname, 'kind', c.relkind,
      'definition', pg_get_viewdef(c.oid)
    ) order by n.nspname, c.relname), '[]'::jsonb)
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('v', 'm')
      and n.nspname not in ('pg_catalog', 'information_schema')
      and pg_get_viewdef(c.oid) ilike '%public.users%'
  ),

  'functions_referencing', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname,
      'name', p.proname,
      'identity_args', pg_get_function_identity_arguments(p.oid),
      'kind', p.prokind,
      'security_definer', p.prosecdef,
      'owner', pg_get_userbyid(p.proowner),
      'language', l.lanname,
      'volatility', p.provolatile,
      'acl', p.proacl::text,
      'body_matches', jsonb_build_object(
        'select_from_users', p.prosrc ~* 'from[[:space:]]+public\.users',
        'insert_into_users', p.prosrc ~* 'insert[[:space:]]+into[[:space:]]+public\.users',
        'update_users', p.prosrc ~* 'update[[:space:]]+public\.users',
        'delete_from_users', p.prosrc ~* 'delete[[:space:]]+from[[:space:]]+public\.users',
        'references_public_users', p.prosrc ~* 'public\.users'
      )
    ) order by n.nspname, p.proname), '[]'::jsonb)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join pg_language l on l.oid = p.prolang
    where n.nspname not in ('pg_catalog', 'information_schema')
      and p.prosrc ~* 'public\.users'
  ),

  'policies_referencing_anywhere', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', schemaname, 'table', tablename, 'policy', policyname,
      'cmd', cmd, 'roles', roles, 'qual', qual, 'check', with_check
    ) order by schemaname, tablename, policyname), '[]'::jsonb)
    from pg_policies
    where (coalesce(qual, '') ilike '%public.users%' or coalesce(with_check, '') ilike '%public.users%')
  ),

  'publications', (
    select coalesce(jsonb_agg(jsonb_build_object('publication', pubname, 'schema', schemaname, 'table', tablename) order by pubname), '[]'::jsonb)
    from pg_publication_tables
    where schemaname = 'public' and tablename = 'users'
  ),

  'identity_model', (
    select jsonb_build_object(
      'public_users_rows', (select count(*) from public.users),
      'public_users_id_type', (select format_type(a.atttypid, a.atttypmod) from pg_attribute a where a.attrelid = 'public.users'::regclass and a.attname = 'id'),
      'columns_present', (select jsonb_agg(a.attname order by a.attnum) from pg_attribute a where a.attrelid = 'public.users'::regclass and a.attnum > 0 and not a.attisdropped),
      'email_field_present', exists (select 1 from pg_attribute a where a.attrelid = 'public.users'::regclass and a.attname = 'email' and a.attnum > 0 and not a.attisdropped),
      'email_not_null_rows', (select count(*) from public.users u where (to_jsonb(u) ->> 'email') is not null),
      'email_empty_string_rows', (select count(*) from public.users u where (to_jsonb(u) ->> 'email') = ''),
      'email_distinct_values', (select count(distinct lower(to_jsonb(u) ->> 'email')) from public.users u where (to_jsonb(u) ->> 'email') is not null and (to_jsonb(u) ->> 'email') <> ''),
      'email_duplicate_groups', (select count(*) from (select lower(to_jsonb(u) ->> 'email') e from public.users u where (to_jsonb(u) ->> 'email') is not null and (to_jsonb(u) ->> 'email') <> '' group by 1 having count(*) > 1) d),
      'auth_users_total', (select count(*) from auth.users),
      'ids_in_both', (select count(*) from public.users u join auth.users a on a.id::text = u.id::text),
      'public_users_ids_not_in_auth', (select count(*) from public.users u where not exists (select 1 from auth.users a where a.id::text = u.id::text)),
      'auth_ids_not_in_public_users', (select count(*) from auth.users a where not exists (select 1 from public.users u where u.id::text = a.id::text)),
      'public_users_id_distinct', (select count(distinct u.id::text) from public.users u),
      'public_users_email_matches_auth_email', (select count(*) from public.users u join auth.users a on a.id::text = u.id::text where (to_jsonb(u) ->> 'email') is not null and lower(to_jsonb(u) ->> 'email') = lower(a.email)),
      'public_users_email_differs_from_auth_email', (select count(*) from public.users u join auth.users a on a.id::text = u.id::text where (to_jsonb(u) ->> 'email') is not null and lower(to_jsonb(u) ->> 'email') <> lower(a.email)),
      'profiles_table_exists', to_regclass('public.profiles') is not null,
      'profiles_rows', (select count(*) from public.profiles),
      'profiles_distinct_user_refs', (select count(distinct coalesce(to_jsonb(p) ->> 'user_id', to_jsonb(p) ->> 'id')) from public.profiles p)
    )
  ),

  'referential_health', (
    select jsonb_build_object(
      'notifications_rows', (select count(*) from public.notifications),
      'notifications_user_id_null', (select count(*) from public.notifications n where (to_jsonb(n) ->> 'user_id') is null),
      'notifications_user_id_orphan', (select count(*) from public.notifications n where (to_jsonb(n) ->> 'user_id') is not null and not exists (select 1 from public.users u where u.id::text = (to_jsonb(n) ->> 'user_id'))),
      'messages_rows', (select count(*) from public.messages),
      'messages_user_id_null', (select count(*) from public.messages m where (to_jsonb(m) ->> 'user_id') is null),
      'messages_user_id_orphan', (select count(*) from public.messages m where (to_jsonb(m) ->> 'user_id') is not null and not exists (select 1 from public.users u where u.id::text = (to_jsonb(m) ->> 'user_id'))),
      'messages_auth_orphan', (select count(*) from public.messages m where (to_jsonb(m) ->> 'user_id') is not null and not exists (select 1 from auth.users a where a.id::text = (to_jsonb(m) ->> 'user_id'))),
      'notifications_auth_orphan', (select count(*) from public.notifications n where (to_jsonb(n) ->> 'user_id') is not null and not exists (select 1 from auth.users a where a.id::text = (to_jsonb(n) ->> 'user_id')))
    )
  )

));

commit;
