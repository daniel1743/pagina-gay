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
  'packet', 'CHACTIVO_V2_R2_3_F1_PROFILE_WRITER_AUTHORITY',
  'transaction_read_only', current_setting('transaction_read_only'),
  'profile_creation_trigger_authority', (
    select jsonb_build_object(
      'function', format('%I.%I', n.nspname, p.proname),
      'owner', pg_get_userbyid(p.proowner),
      'owner_bypasses_rls', (select r.rolbypassrls from pg_roles r where r.rolname = pg_get_userbyid(p.proowner)),
      'owner_can_insert_profiles', has_table_privilege(pg_get_userbyid(p.proowner), 'public.profiles', 'INSERT'),
      'owner_can_select_profiles', has_table_privilege(pg_get_userbyid(p.proowner), 'public.profiles', 'SELECT'),
      'security_definer', p.prosecdef,
      'config', p.proconfig,
      'has_exception_block', (p.prosrc ~* 'exception[[:space:]]+when'),
      'swallows_errors', (p.prosrc ~* 'exception[[:space:]]+when' and p.prosrc ~* 'on[[:space:]]+conflict')
    )
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'handle_new_user_profile'
  ),
  'auth_users_profile_triggers', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'trigger', t.tgname,
      'enabled', t.tgenabled,
      'enabled_for_origin', (t.tgenabled in ('O','A')),
      'timing_is_after', (t.tgtype & 2) = 0,
      'event_insert', (t.tgtype & 4) = 4,
      'row_level', (t.tgtype & 1) = 1,
      'function', format('%I.%I', pn.nspname, p.proname)
    ) order by 1), '[]'::jsonb)
    from pg_trigger t
    join pg_proc p on p.oid = t.tgfoid
    join pg_namespace pn on pn.oid = p.pronamespace
    where t.tgrelid = 'auth.users'::regclass and not t.tgisinternal
  ),
  'profile_writers_in_catalog', (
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
      '(?is)(insert[[:space:]]+into[[:space:]]+(?:public\.)?profiles|delete[[:space:]]+from[[:space:]]+(?:public\.)?profiles|update[[:space:]]+(?:public\.)?profiles[[:space:]]+set).{0,100}',
      'g'
    ) as m
    where n.nspname not in ('pg_catalog','information_schema')
      and p.proname <> 'handle_new_user_profile'
  ),
  'counts_only_no_rows', true
));
