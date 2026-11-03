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

/* ---------- A. recipient provenance for respond_private_request ---------- */
select jsonb_pretty(jsonb_build_object(
  'packet', 'CHACTIVO_V2_R2_3_F1_RECIPIENT_PATHS',
  'transaction_read_only', current_setting('transaction_read_only'),

  'private_requests_foreign_keys', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'constraint', c.conname,
      'from_columns', (
        select jsonb_agg(a.attname order by k.ord)
        from unnest(c.conkey) with ordinality as k(attnum, ord)
        join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.attnum
      ),
      'to_table', format('%I.%I', fns.nspname, frel.relname),
      'to_columns', (
        select jsonb_agg(a.attname order by k.ord)
        from unnest(c.confkey) with ordinality as k(attnum, ord)
        join pg_attribute a on a.attrelid = c.confrelid and a.attnum = k.attnum
      ),
      'on_delete', c.confdeltype,
      'definition', pg_get_constraintdef(c.oid)
    ) order by 1), '[]'::jsonb)
    from pg_constraint c
    join pg_class rel on rel.oid = c.conrelid
    left join pg_class frel on frel.oid = c.confrelid
    left join pg_namespace fns on fns.oid = frel.relnamespace
    where c.contype = 'f' and c.conrelid = 'public.private_requests'::regclass
  ),

  'private_requests_write_surface', jsonb_build_object(
    'rls_enabled', (select relrowsecurity from pg_class where oid = 'public.private_requests'::regclass),
    'policies', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', pol.polname, 'command', pol.polcmd,
        'roles', (select coalesce(jsonb_agg(r.rolname), '[]'::jsonb)
                  from unnest(pol.polroles) as pr(oid) join pg_roles r on r.oid = pr.oid),
        'using', pg_get_expr(pol.polqual, pol.polrelid),
        'check', pg_get_expr(pol.polwithcheck, pol.polrelid)
      ) order by 1), '[]'::jsonb)
      from pg_policy pol where pol.polrelid = 'public.private_requests'::regclass
    ),
    'rpc_execute_grants', (
      select coalesce(jsonb_agg(jsonb_build_object('grantee', g.grantee, 'privilege', g.privilege_type) order by 1,2), '[]'::jsonb)
      from information_schema.routine_privileges g
      where g.routine_schema = 'public'
        and g.routine_name in ('send_private_request','respond_private_request','send_private_message')
    )
  ),

  /* ---------- B. can a profile disappear while the account survives? ---------- */
  'profiles_triggers', (
    select coalesce(jsonb_agg(jsonb_build_object(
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
      'function', format('%I.%I', pn.nspname, p.proname)
    ) order by 1), '[]'::jsonb)
    from pg_trigger t
    join pg_proc p on p.oid = t.tgfoid
    join pg_namespace pn on pn.oid = p.pronamespace
    where t.tgrelid = 'public.profiles'::regclass and not t.tgisinternal
  ),

  'functions_deleting_from_profiles', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'function', format('%I.%I', n.nspname, p.proname),
      'kind', p.prokind,
      'security_definer', p.prosecdef,
      'owner', pg_get_userbyid(p.proowner),
      'statement', m[1]
    ) order by 1), '[]'::jsonb)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    cross join lateral regexp_matches(
      p.prosrc,
      '(?is)(delete[[:space:]]+from[[:space:]]+(?:public\.)?profiles|truncate[[:space:]]+(?:table[[:space:]]+)?(?:public\.)?profiles).{0,120}',
      'g'
    ) as m
    where n.nspname not in ('pg_catalog','information_schema')
  ),

  'functions_deleting_from_auth_users', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'function', format('%I.%I', n.nspname, p.proname),
      'kind', p.prokind,
      'security_definer', p.prosecdef,
      'statement', m[1]
    ) order by 1), '[]'::jsonb)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    cross join lateral regexp_matches(
      p.prosrc,
      '(?is)(delete[[:space:]]+from[[:space:]]+auth\.users|truncate[[:space:]]+(?:table[[:space:]]+)?auth\.users).{0,120}',
      'g'
    ) as m
    where n.nspname not in ('pg_catalog','information_schema')
  ),

  'profiles_delete_policy_count', (
    select count(*) from pg_policy
    where polrelid = 'public.profiles'::regclass and polcmd in ('d','*')
  ),

  'counts_only_no_rows', true
));

/* ---------- C. aggregate coverage over the recipient paths ---------- */
select jsonb_pretty(jsonb_build_object(
  'recipient_coverage', jsonb_build_object(
    'private_requests_total', (select count(*) from public.private_requests),
    'private_requests_distinct_from_user_id', (select count(distinct r.from_user_id) from public.private_requests r),
    'private_requests_from_without_profile', (
      select count(distinct r.from_user_id) from public.private_requests r
      where not exists (select 1 from public.profiles p where p.id = r.from_user_id)
    ),
    'private_requests_from_without_auth_user', (
      select count(distinct r.from_user_id) from public.private_requests r
      where not exists (select 1 from auth.users a where a.id = r.from_user_id)
    ),
    'private_requests_to_without_profile', (
      select count(distinct r.to_user_id) from public.private_requests r
      where not exists (select 1 from public.profiles p where p.id = r.to_user_id)
    ),
    'conversations_total', (select count(*) from public.conversations),
    'conversation_members_active', (select count(*) from public.conversation_members cm where cm.left_at is null),
    'conversation_members_left', (select count(*) from public.conversation_members cm where cm.left_at is not null),
    'conversation_members_active_distinct_users', (
      select count(distinct cm.user_id) from public.conversation_members cm where cm.left_at is null
    ),
    'conversation_members_active_without_profile', (
      select count(distinct cm.user_id) from public.conversation_members cm
      where cm.left_at is null
        and not exists (select 1 from public.profiles p where p.id = cm.user_id)
    ),
    'conversation_members_user_id_fk_target', (
      select format('%I.%I(%I)', fns.nspname, frel.relname, a.attname)
      from pg_constraint c
      join pg_class frel on frel.oid = c.confrelid
      join pg_namespace fns on fns.oid = frel.relnamespace
      join pg_attribute a on a.attrelid = c.confrelid and a.attnum = c.confkey[1]
      where c.conname = 'conversation_members_user_id_fkey'
    ),
    'profiles_rows_without_auth_user', (
      select count(*) from public.profiles p
      where not exists (select 1 from auth.users a where a.id = p.id)
    ),
    'auth_users_without_profile', (
      select count(*) from auth.users a
      where not exists (select 1 from public.profiles p where p.id = a.id)
    ),
    'counts_only_no_rows', true
  ),
  'transaction_read_only', current_setting('transaction_read_only')
));
