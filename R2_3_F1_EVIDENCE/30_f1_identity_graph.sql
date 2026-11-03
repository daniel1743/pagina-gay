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
  'packet', 'CHACTIVO_V2_R2_3_POST_R2_2_IDENTITY_BRIDGE_VERIFICATION',
  'transaction_read_only', current_setting('transaction_read_only'),
  'counts_only_no_rows', true,

  /* ---------- 1. the two FK targets, resolved from the catalog ---------- */
  'foreign_keys', (
    select jsonb_agg(jsonb_build_object(
      'constraint', c.conname,
      'from_table', format('%I.%I', ns.nspname, rel.relname),
      'from_columns', (
        select jsonb_agg(a.attname order by k.ord)
        from unnest(c.conkey) with ordinality as k(attnum, ord)
        join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum
      ),
      'to_table', case when c.confrelid <> 0
        then format('%I.%I', fns.nspname, frel.relname) else null end,
      'to_columns', case when c.confrelid <> 0 then (
        select jsonb_agg(a.attname order by k.ord)
        from unnest(c.confkey) with ordinality as k(attnum, ord)
        join pg_attribute a on a.attrelid = c.confrelid and a.attnum = k.attnum
      ) else null end,
      'on_delete', c.confdeltype,
      'on_update', c.confupdtype,
      'validated', c.convalidated,
      'deferrable', c.condeferrable,
      'definition', pg_get_constraintdef(c.oid)
    ) order by 1)
    from pg_constraint c
    join pg_class rel on rel.oid = c.conrelid
    join pg_namespace ns on ns.oid = rel.relnamespace
    left join pg_class frel on frel.oid = c.confrelid
    left join pg_namespace fns on fns.oid = frel.relnamespace
    where c.contype = 'f'
      and c.conrelid in (
        'public.conversation_members'::regclass,
        'public.profiles'::regclass,
        'public.notifications'::regclass,
        'public.messages'::regclass
      )
  ),

  /* ---------- 2. uniqueness of profiles(id): can it be an FK target? ---------- */
  'profiles_id_uniqueness', (
    select jsonb_agg(jsonb_build_object(
      'index', i.relname,
      'unique', idx.indisunique,
      'primary', idx.indisprimary,
      'columns', (
        select jsonb_agg(a.attname order by k.ord)
        from unnest(idx.indkey::int2[]) with ordinality as k(attnum, ord)
        join pg_attribute a on a.attrelid = idx.indrelid and a.attnum = k.attnum
        where k.attnum > 0
      )
    ))
    from pg_index idx
    join pg_class i on i.oid = idx.indexrelid
    where idx.indrelid = 'public.profiles'::regclass
      and idx.indisunique
  ),

  /* ---------- 3. column shapes (type/nullability), no values ---------- */
  'columns', (
    select jsonb_agg(jsonb_build_object(
      'table', format('%I.%I', n.nspname, cl.relname),
      'column', a.attname,
      'type', format_type(a.atttypid, a.atttypmod),
      'not_null', a.attnotnull,
      'default', pg_get_expr(d.adbin, d.adrelid)
    ) order by 1, 2)
    from pg_attribute a
    join pg_class cl on cl.oid = a.attrelid
    join pg_namespace n on n.oid = cl.relnamespace
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
    where (cl.oid, a.attname) in (
      ('public.profiles'::regclass, 'id'),
      ('public.conversation_members'::regclass, 'user_id'),
      ('public.notifications'::regclass, 'user_id')
    )
      and a.attnum > 0 and not a.attisdropped
  ),

  /* ---------- 4. who creates profiles: triggers on auth.users ---------- */
  'auth_users_triggers', (
    select jsonb_agg(jsonb_build_object(
      'trigger', t.tgname,
      'enabled', t.tgenabled,
      'timing', case
        when (t.tgtype & 2) = 2 then 'BEFORE'
        when (t.tgtype & 64) = 64 then 'INSTEAD OF'
        else 'AFTER' end,
      'events', concat_ws('|',
        case when (t.tgtype & 4) = 4 then 'INSERT' end,
        case when (t.tgtype & 16) = 16 then 'UPDATE' end,
        case when (t.tgtype & 8) = 8 then 'DELETE' end),
      'for_each_row', (t.tgtype & 1) = 1,
      'function', format('%I.%I', pn.nspname, p.proname),
      'security_definer', p.prosecdef,
      'function_config', p.proconfig,
      'function_definition', pg_get_functiondef(p.oid)
    ))
    from pg_trigger t
    join pg_proc p on p.oid = t.tgfoid
    join pg_namespace pn on pn.oid = p.pronamespace
    where t.tgrelid = 'auth.users'::regclass
      and not t.tgisinternal
  ),

  /* ---------- 5. can a profile disappear while the account survives? ---------- */
  'profiles_write_surface', jsonb_build_object(
    'rls_enabled', (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
    'rls_forced', (select relforcerowsecurity from pg_class where oid = 'public.profiles'::regclass),
    'policies', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', pol.polname,
        'command', pol.polcmd,
        'roles', (
          select coalesce(jsonb_agg(r.rolname), '[]'::jsonb)
          from unnest(pol.polroles) as pr(oid)
          join pg_roles r on r.oid = pr.oid
        ),
        'using', pg_get_expr(pol.polqual, pol.polrelid),
        'check', pg_get_expr(pol.polwithcheck, pol.polrelid)
      )), '[]'::jsonb)
      from pg_policy pol where pol.polrelid = 'public.profiles'::regclass
    ),
    'role_table_grants', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'grantee', g.grantee, 'privilege', g.privilege_type, 'grantable', g.is_grantable
      ) order by 1, 2), '[]'::jsonb)
      from information_schema.role_table_grants g
      where g.table_schema = 'public' and g.table_name = 'profiles'
    ),
    'role_column_grants', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'grantee', g.grantee, 'privilege', g.privilege_type,
        'column', g.column_name, 'grantable', g.is_grantable
      ) order by 1, 2, 3), '[]'::jsonb)
      from information_schema.role_column_grants g
      where g.table_schema = 'public' and g.table_name = 'profiles'
    ),
    'effective_has_delete', jsonb_build_object(
      'anon', has_table_privilege('anon', 'public.profiles', 'DELETE'),
      'authenticated', has_table_privilege('authenticated', 'public.profiles', 'DELETE'),
      'service_role', has_table_privilege('service_role', 'public.profiles', 'DELETE')
    )
  ),

  /* ---------- 6. trusted producers: definition + the notification insert ---------- */
  'producers', (
    select jsonb_agg(jsonb_build_object(
      'function', format('%I.%I', n.nspname, p.proname),
      'exists', true,
      'security_definer', p.prosecdef,
      'config', p.proconfig,
      'notification_inserts', (
        select coalesce(jsonb_agg(m[1]), '[]'::jsonb)
        from regexp_matches(
          pg_get_functiondef(p.oid),
          '(?is)insert\s+into\s+(?:public\.)?notifications.{0,255}',
          'g'
        ) as m
      ),
      'definition', pg_get_functiondef(p.oid)
    ) order by 1)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'send_private_request',
        'respond_private_request',
        'send_private_message'
      )
  ),
  'producers_missing', (
    select coalesce(jsonb_agg(want.name), '[]'::jsonb)
    from (values ('send_private_request'), ('respond_private_request'), ('send_private_message')) as want(name)
    where not exists (
      select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = want.name
    )
  )
));
select jsonb_pretty(jsonb_build_object(
  'coverage', jsonb_build_object(
    'auth_users', (select count(*) from auth.users),
    'profiles', (select count(*) from public.profiles),
    'public_users', (select count(*) from public.users),
    'notifications', (select count(*) from public.notifications),
    'conversation_members', (select count(*) from public.conversation_members),
    'conversations', (select count(*) from public.conversations),
    'auth_users_missing_from_profiles', (
      select count(*) from auth.users a
      where not exists (select 1 from public.profiles p where p.id = a.id)
    ),
    'profiles_missing_from_auth', (
      select count(*) from public.profiles p
      where not exists (select 1 from auth.users a where a.id = p.id)
    ),
    'conversation_members_distinct_users', (
      select count(distinct cm.user_id) from public.conversation_members cm
    ),
    'conversation_members_users_without_profile', (
      select count(distinct cm.user_id) from public.conversation_members cm
      where not exists (select 1 from public.profiles p where p.id = cm.user_id)
    ),
    'conversation_members_users_without_auth_user', (
      select count(distinct cm.user_id) from public.conversation_members cm
      where not exists (select 1 from auth.users a where a.id = cm.user_id)
    ),
    'conversation_members_null_user_id', (
      select count(*) from public.conversation_members cm where cm.user_id is null
    ),
    'notifications_distinct_user_ids', (
      select count(distinct n.user_id) from public.notifications n
    ),
    'notifications_users_without_profile', (
      select count(distinct n.user_id) from public.notifications n
      where not exists (select 1 from public.profiles p where p.id = n.user_id)
    ),
    'notifications_users_without_auth_user', (
      select count(distinct n.user_id) from public.notifications n
      where not exists (select 1 from auth.users a where a.id = n.user_id)
    ),
    'conversation_members_departed', (
      select count(*) from public.conversation_members cm
      where to_jsonb(cm) ? 'left_at' and (to_jsonb(cm)->>'left_at') is not null
    ),
    'counts_only_no_rows', true
  ),
  'transaction_read_only', current_setting('transaction_read_only')
));
