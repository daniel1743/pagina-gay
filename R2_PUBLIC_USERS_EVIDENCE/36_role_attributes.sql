\pset pager off
\pset format unaligned
\pset tuples_only on
begin read only;
select jsonb_pretty(jsonb_agg(jsonb_build_object(
  'role', rolname, 'superuser', rolsuper, 'bypassrls', rolbypassrls, 'canlogin', rolcanlogin
) order by rolname))
from pg_roles
where rolname in ('anon','authenticated','service_role','postgres','authenticator','supabase_admin');
commit;
