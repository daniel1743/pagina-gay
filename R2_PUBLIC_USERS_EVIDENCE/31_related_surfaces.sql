\pset pager off
\pset format unaligned
\pset tuples_only on
begin read only;

select jsonb_pretty(jsonb_build_object(

  'capture', jsonb_build_object('at', now(), 'read_only', current_setting('transaction_read_only')),

  'related_tables', (
    select jsonb_object_agg(t.relname, jsonb_build_object(
      'oid', t.oid,
      'owner', pg_get_userbyid(t.relowner),
      'rls_enabled', t.relrowsecurity,
      'force_rls', t.relforcerowsecurity,
      'columns', (
        select jsonb_agg(jsonb_build_object(
          'name', a.attname,
          'type', format_type(a.atttypid, a.atttypmod),
          'nullable', not a.attnotnull,
          'default', pg_get_expr(d.adbin, d.adrelid)
        ) order by a.attnum)
        from pg_attribute a
        left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
        where a.attrelid = t.oid and a.attnum > 0 and not a.attisdropped
      ),
      'policies', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'name', p.polname, 'command', p.polcmd, 'permissive', p.polpermissive,
          'roles', (select jsonb_agg(coalesce(r.rolname, 'PUBLIC')) from unnest(p.polroles) pr left join pg_roles r on r.oid = pr),
          'using', pg_get_expr(p.polqual, p.polrelid),
          'with_check', pg_get_expr(p.polwithcheck, p.polrelid)
        ) order by p.polname), '[]'::jsonb)
        from pg_policy p where p.polrelid = t.oid
      ),
      'grantees_all_privileges', (
        select coalesce(jsonb_agg(distinct coalesce(nullif(grantee, ''), 'PUBLIC')), '[]'::jsonb)
        from information_schema.role_table_grants
        where table_schema = 'public' and table_name = t.relname and privilege_type = 'INSERT'
      ),
      'row_count', null
    ))
    from pg_class t
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relkind = 'r'
      and t.relname in ('messages', 'notifications', 'profiles')
  ),

  'counts', jsonb_build_object(
    'messages', (select count(*) from public.messages),
    'messages_with_user_id', (select count(*) from public.messages m where (to_jsonb(m) ->> 'user_id') is not null),
    'messages_with_author_id', (select count(*) from public.messages m where (to_jsonb(m) ->> 'author_id') is not null),
    'notifications', (select count(*) from public.notifications),
    'profiles', (select count(*) from public.profiles),
    'users', (select count(*) from public.users)
  ),

  'auth_triggers', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'name', t.tgname,
      'table', t.tgrelid::regclass::text,
      'definition', pg_get_triggerdef(t.oid),
      'function', (select pn.nspname || '.' || p.proname from pg_proc p join pg_namespace pn on pn.oid = p.pronamespace where p.oid = t.tgfoid),
      'security_definer', (select p.prosecdef from pg_proc p where p.oid = t.tgfoid)
    ) order by t.tgrelid::regclass::text, t.tgname), '[]'::jsonb)
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where not t.tgisinternal
      and (n.nspname = 'auth' or (n.nspname = 'public' and c.relname in ('messages', 'notifications', 'profiles')))
  ),

  'functions_touching_users_any_form', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname,
      'name', p.proname,
      'identity_args', pg_get_function_identity_arguments(p.oid),
      'security_definer', p.prosecdef,
      'owner', pg_get_userbyid(p.proowner),
      'language', l.lanname,
      'acl', p.proacl::text,
      'pattern_matches', jsonb_build_object(
        'from_users', p.prosrc ~* '\mfrom\s+public\.users\M',
        'into_users', p.prosrc ~* '\minsert\s+into\s+(public\.)?users\M',
        'update_users', p.prosrc ~* '\mupdate\s+(public\.)?users\M',
        'delete_users', p.prosrc ~* '\mdelete\s+from\s+(public\.)?users\M',
        'mentions_users_table', p.prosrc ~* '\m(public\.)?users\M'
      )
    ) order by n.nspname, p.proname), '[]'::jsonb)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join pg_language l on l.oid = p.prolang
    where n.nspname in ('public', 'auth', 'storage')
      and p.prosrc ~* '\m(public\.)?users\M'
      and p.proname not in ('users')
  ),

  'r2_1_notifications_poststate', (
    select jsonb_build_object(
      'client_insert_capable_roles', (
        select coalesce(jsonb_agg(distinct coalesce(nullif(grantee, ''), 'PUBLIC')), '[]'::jsonb)
        from information_schema.role_table_grants
        where table_schema = 'public' and table_name = 'notifications' and privilege_type = 'INSERT'
      ),
      'insert_policies', (
        select coalesce(jsonb_agg(jsonb_build_object('name', policyname, 'cmd', cmd, 'roles', roles, 'check', with_check)), '[]'::jsonb)
        from pg_policies where schemaname = 'public' and tablename = 'notifications' and cmd in ('INSERT', 'ALL')
      )
    )
  ),

  'identity_canonical_evidence', (
    select jsonb_build_object(
      'profiles_fk_to_auth', (
        select coalesce(jsonb_agg(jsonb_build_object('constraint', con.conname, 'definition', pg_get_constraintdef(con.oid))), '[]'::jsonb)
        from pg_constraint con
        join pg_class c on c.oid = con.confrelid
        join pg_namespace n on n.oid = c.relnamespace
        where con.contype = 'f' and n.nspname = 'auth' and c.relname = 'users'
          and con.conrelid = 'public.profiles'::regclass
      ),
      'profiles_fk_outbound_all', (
        select coalesce(jsonb_agg(jsonb_build_object('constraint', con.conname, 'target', con.confrelid::regclass::text, 'definition', pg_get_constraintdef(con.oid))), '[]'::jsonb)
        from pg_constraint con
        where con.contype = 'f' and con.conrelid = 'public.profiles'::regclass
      ),
      'users_fk_outbound_all', (
        select coalesce(jsonb_agg(jsonb_build_object('constraint', con.conname, 'target', con.confrelid::regclass::text, 'definition', pg_get_constraintdef(con.oid))), '[]'::jsonb)
        from pg_constraint con
        where con.contype = 'f' and con.conrelid = 'public.users'::regclass
      ),
      'messages_user_id_nullable', (
        select not a.attnotnull from pg_attribute a
        where a.attrelid = 'public.messages'::regclass and a.attname = 'user_id' and a.attnum > 0 and not a.attisdropped
      ),
      'messages_user_id_type', (
        select format_type(a.atttypid, a.atttypmod) from pg_attribute a
        where a.attrelid = 'public.messages'::regclass and a.attname = 'user_id' and a.attnum > 0 and not a.attisdropped
      )
    )
  )

));

commit;
