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
select jsonb_pretty(jsonb_agg(jsonb_build_object(
  'name', p.proname,
  'identity_arguments', pg_get_function_identity_arguments(p.oid),
  'md5_definition', md5(pg_get_functiondef(p.oid)),
  'owner', pg_get_userbyid(p.proowner),
  'acl', p.proacl::text,
  'security_definer', p.prosecdef,
  'config', p.proconfig,
  'volatility', p.provolatile
) order by p.proname, pg_get_function_identity_arguments(p.oid)))
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname in (
  'is_conversation_member','get_or_create_direct_conversation','send_private_request',
  'respond_private_request','send_private_message','mark_private_message_receipts',
  'protect_profile_system_fields'
);
commit;
