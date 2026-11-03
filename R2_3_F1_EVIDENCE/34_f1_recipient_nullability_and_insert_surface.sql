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
  'packet', 'CHACTIVO_V2_R2_3_F1_RECIPIENT_NULLABILITY_AND_INSERT_SURFACE',
  'transaction_read_only', current_setting('transaction_read_only'),
  'recipient_columns', (
    select jsonb_agg(jsonb_build_object(
      'table', format('%I.%I', n.nspname, cl.relname),
      'column', a.attname,
      'type', format_type(a.atttypid, a.atttypmod),
      'not_null', a.attnotnull
    ) order by 1,2)
    from pg_attribute a
    join pg_class cl on cl.oid = a.attrelid
    join pg_namespace n on n.oid = cl.relnamespace
    where (cl.oid, a.attname) in (
      ('public.private_requests'::regclass, 'from_user_id'),
      ('public.private_requests'::regclass, 'to_user_id'),
      ('public.conversation_members'::regclass, 'user_id'),
      ('public.conversation_members'::regclass, 'left_at'),
      ('public.notifications'::regclass, 'user_id'),
      ('public.notifications'::regclass, 'actor_id')
    ) and a.attnum > 0 and not a.attisdropped
  ),
  'notifications_client_insert_surface', jsonb_build_object(
    'rls_enabled', (select relrowsecurity from pg_class where oid = 'public.notifications'::regclass),
    'insert_policies', (
      select coalesce(jsonb_agg(pol.polname order by pol.polname), '[]'::jsonb)
      from pg_policy pol
      where pol.polrelid = 'public.notifications'::regclass and pol.polcmd in ('a','*')
    ),
    'policy_commands', (
      select coalesce(jsonb_agg(jsonb_build_object('name', pol.polname, 'command', pol.polcmd) order by 1), '[]'::jsonb)
      from pg_policy pol where pol.polrelid = 'public.notifications'::regclass
    ),
    'effective_insert', jsonb_build_object(
      'anon', has_table_privilege('anon','public.notifications','INSERT'),
      'authenticated', has_table_privilege('authenticated','public.notifications','INSERT'),
      'service_role', has_table_privilege('service_role','public.notifications','INSERT')
    )
  ),
  'counts_only_no_rows', true
));
