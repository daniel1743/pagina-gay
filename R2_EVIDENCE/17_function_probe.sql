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
  'create_system_notification', (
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
    ) order by pg_get_function_identity_arguments(p.oid))
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'create_system_notification'
  ),
  'functions_named_notification', (
    select jsonb_agg(jsonb_build_object(
      'name', p.proname,
      'identity_arguments', pg_get_function_identity_arguments(p.oid),
      'security_definer', p.prosecdef,
      'effective_execute', jsonb_build_object(
        'anon', has_function_privilege('anon', p.oid, 'EXECUTE'),
        'authenticated', has_function_privilege('authenticated', p.oid, 'EXECUTE')
      )
    ) order by p.proname)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname ilike '%notification%'
  ),
  'public_functions_writing_r2_tables', (
    select jsonb_agg(jsonb_build_object(
      'name', p.proname,
      'identity_arguments', pg_get_function_identity_arguments(p.oid),
      'security_definer', p.prosecdef,
      'touches', (
        select jsonb_agg(x) from (
          select 'notifications' as x where p.prosrc ilike '%public.notifications%'
          union all select 'private_messages' where p.prosrc ilike '%public.private_messages%'
          union all select 'private_requests' where p.prosrc ilike '%public.private_requests%'
          union all select 'conversations' where p.prosrc ilike '%public.conversations%'
          union all select 'conversation_members' where p.prosrc ilike '%public.conversation_members%'
          union all select 'profiles' where p.prosrc ilike '%public.profiles%'
          union all select 'room_presence' where p.prosrc ilike '%public.room_presence%'
          union all select 'blocks' where p.prosrc ilike '%public.blocks%'
          union all select 'public.users' where p.prosrc ilike '%public.users%'
        ) t
      ),
      'effective_execute', jsonb_build_object(
        'anon', has_function_privilege('anon', p.oid, 'EXECUTE'),
        'authenticated', has_function_privilege('authenticated', p.oid, 'EXECUTE')
      )
    ) order by p.proname)
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and (p.prosrc ilike '%public.notifications%'
        or p.prosrc ilike '%public.private_messages%'
        or p.prosrc ilike '%public.private_requests%'
        or p.prosrc ilike '%public.conversations%'
        or p.prosrc ilike '%public.conversation_members%'
        or p.prosrc ilike '%public.room_presence%'
        or p.prosrc ilike '%public.blocks%'
        or p.prosrc ilike '%public.users%')
  ),
  'views_writing_or_reading_r2_tables', (
    select jsonb_agg(jsonb_build_object('schema', schemaname, 'name', viewname, 'definition', definition) order by schemaname, viewname)
    from pg_views
    where definition ilike '%public.notifications%'
       or definition ilike '%public.private_messages%'
       or definition ilike '%public.private_requests%'
       or definition ilike '%public.room_presence%'
       or definition ilike '%public.users%'
  ),
  'messages_rows', (select count(*) from public.messages),
  'messages_user_id_not_in_public_users', (
    select count(*) from public.messages m
    where m.user_id is not null
      and not exists (select 1 from public.users u where u.id = m.user_id)
  ),
  'messages_user_id_not_in_auth_users', (
    select count(*) from public.messages m
    where m.user_id is not null
      and not exists (select 1 from auth.users a where a.id = m.user_id)
  )
));
commit;
