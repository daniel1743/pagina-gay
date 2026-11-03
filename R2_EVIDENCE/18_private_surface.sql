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
  'private_surface_functions', (
    select jsonb_agg(jsonb_build_object(
      'name', p.proname,
      'identity_arguments', pg_get_function_identity_arguments(p.oid),
      'owner', pg_get_userbyid(p.proowner),
      'security_definer', p.prosecdef,
      'volatility', p.provolatile,
      'config', p.proconfig,
      'acl', p.proacl::text,
      'effective_execute', jsonb_build_object(
        'anon', has_function_privilege('anon', p.oid, 'EXECUTE'),
        'authenticated', has_function_privilege('authenticated', p.oid, 'EXECUTE')
      ),
      'definition', pg_get_functiondef(p.oid)
    ) order by p.proname, pg_get_function_identity_arguments(p.oid))
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and (p.proname ilike '%private%'
        or p.proname ilike '%conversation%'
        or p.proname ilike '%block%'
        or p.proname ilike '%presence%'
        or p.proname ilike '%notification%'
        or p.proname ilike '%profile%')
  ),
  'security_definer_functions', (
    select jsonb_agg(jsonb_build_object(
      'name', p.proname,
      'identity_arguments', pg_get_function_identity_arguments(p.oid),
      'effective_execute', jsonb_build_object(
        'anon', has_function_privilege('anon', p.oid, 'EXECUTE'),
        'authenticated', has_function_privilege('authenticated', p.oid, 'EXECUTE')
      ),
      'touches', (
        select jsonb_agg(x) from (
          select 'notifications' as x where p.prosrc ilike '%public.notifications%'
          union all select 'users' where p.prosrc ilike '%public.users%'
          union all select 'profiles' where p.prosrc ilike '%public.profiles%'
          union all select 'blocks' where p.prosrc ilike '%public.blocks%'
          union all select 'conversations' where p.prosrc ilike '%public.conversations%'
          union all select 'conversation_members' where p.prosrc ilike '%public.conversation_members%'
          union all select 'private_requests' where p.prosrc ilike '%public.private_requests%'
          union all select 'private_messages' where p.prosrc ilike '%public.private_messages%'
          union all select 'room_presence' where p.prosrc ilike '%public.room_presence%'
        ) t
      )
    ) order by p.proname, pg_get_function_identity_arguments(p.oid))
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef
  )
));
commit;
