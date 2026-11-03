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
  'packet', 'CHACTIVO_V2_R2_3_F1_PROFILE_GUARD_TRIGGERS',
  'transaction_read_only', current_setting('transaction_read_only'),
  'profiles_trigger_functions', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'function', format('%I.%I', n.nspname, p.proname),
      'security_definer', p.prosecdef,
      'config', p.proconfig,
      'definition', pg_get_functiondef(p.oid),
      'raises_exception', (p.prosrc ~* 'raise[[:space:]]+exception'),
      'has_exception_block', (p.prosrc ~* 'exception[[:space:]]+when')
    ) order by 1), '[]'::jsonb)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('protect_profile_system_fields','set_updated_at','handle_new_user_profile')
  ),
  'private_requests_effective_privileges', jsonb_build_object(
    'anon', jsonb_build_object(
      'insert', has_table_privilege('anon','public.private_requests','INSERT'),
      'update', has_table_privilege('anon','public.private_requests','UPDATE'),
      'delete', has_table_privilege('anon','public.private_requests','DELETE')),
    'authenticated', jsonb_build_object(
      'insert', has_table_privilege('authenticated','public.private_requests','INSERT'),
      'update', has_table_privilege('authenticated','public.private_requests','UPDATE'),
      'delete', has_table_privilege('authenticated','public.private_requests','DELETE')),
    'service_role', jsonb_build_object(
      'insert', has_table_privilege('service_role','public.private_requests','INSERT'),
      'delete', has_table_privilege('service_role','public.private_requests','DELETE'))
  ),
  'profiles_effective_privileges', jsonb_build_object(
    'anon', jsonb_build_object(
      'insert', has_table_privilege('anon','public.profiles','INSERT'),
      'update', has_table_privilege('anon','public.profiles','UPDATE'),
      'delete', has_table_privilege('anon','public.profiles','DELETE')),
    'authenticated', jsonb_build_object(
      'insert', has_table_privilege('authenticated','public.profiles','INSERT'),
      'update', has_table_privilege('authenticated','public.profiles','UPDATE'),
      'delete', has_table_privilege('authenticated','public.profiles','DELETE')),
    'service_role', jsonb_build_object(
      'insert', has_table_privilege('service_role','public.profiles','INSERT'),
      'delete', has_table_privilege('service_role','public.profiles','DELETE')),
    'rls_bypass_roles', (
      select coalesce(jsonb_agg(r.rolname order by r.rolname), '[]'::jsonb)
      from pg_roles r
      where r.rolbypassrls
    )
  ),
  'counts_only_no_rows', true
));
