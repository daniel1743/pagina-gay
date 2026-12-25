-- CHACTIVO V2 · R34 · VERIFICACIÓN POST-MIGRACIÓN SOLO LECTURA
-- Ejecutar sólo después de aplicar la migración con autorización expresa.
-- No crea recibos ni prueba con cuentas: valida catálogo, permisos y seguridad.

with checks(section, check_name, status, details) as (
  select 'objects', 'legal_documents',
    case when to_regclass('public.legal_documents') is not null then 'PASS' else 'FAIL' end,
    'relation existence'
  union all
  select 'objects', 'legal_acceptances',
    case when to_regclass('public.legal_acceptances') is not null then 'PASS' else 'FAIL' end,
    'relation existence'
  union all
  select 'objects', 'legal_accept_document',
    case when to_regprocedure('public.legal_accept_document(text,text,text)') is not null then 'PASS' else 'FAIL' end,
    'RPC existence'
  union all
  select 'objects', 'legal_acceptance_state',
    case when to_regprocedure('public.legal_acceptance_state()') is not null then 'PASS' else 'FAIL' end,
    'RPC existence'
  union all
  select 'rls', t.table_name,
    case when c.relrowsecurity then 'PASS' else 'FAIL' end,
    'RLS enabled'
  from (values ('legal_documents'), ('legal_acceptances')) t(table_name)
  join pg_class c on c.oid = to_regclass('public.' || t.table_name)
  union all
  select 'effective_grants', 'legal_acceptances authenticated INSERT/UPDATE/DELETE',
    case when has_table_privilege('authenticated', 'public.legal_acceptances', 'INSERT')
           or has_table_privilege('authenticated', 'public.legal_acceptances', 'UPDATE')
           or has_table_privilege('authenticated', 'public.legal_acceptances', 'DELETE')
         then 'FAIL' else 'PASS' end,
    'authenticated must not write the table directly'
  union all
  select 'effective_grants', 'legal_acceptances anon INSERT/UPDATE/DELETE',
    case when has_table_privilege('anon', 'public.legal_acceptances', 'INSERT')
           or has_table_privilege('anon', 'public.legal_acceptances', 'UPDATE')
           or has_table_privilege('anon', 'public.legal_acceptances', 'DELETE')
         then 'FAIL' else 'PASS' end,
    'anon must not write receipts'
  union all
  select 'effective_grants', 'legal_acceptances authenticated SELECT',
    case when has_table_privilege('authenticated', 'public.legal_acceptances', 'SELECT') then 'PASS' else 'FAIL' end,
    'read is still limited by RLS'
  union all
  select 'effective_grants', 'legal_accept_document authenticated EXECUTE',
    case when has_function_privilege('authenticated', 'public.legal_accept_document(text,text,text)', 'EXECUTE') then 'PASS' else 'FAIL' end,
    'write path is the authenticated RPC only'
  union all
  select 'effective_grants', 'legal_accept_document anon EXECUTE',
    case when has_function_privilege('anon', 'public.legal_accept_document(text,text,text)', 'EXECUTE') then 'FAIL' else 'PASS' end,
    'anon must not execute the write RPC'
  union all
  select 'policies', 'legal_acceptances owner predicate',
    case when exists (
      select 1 from pg_policies p
      where p.schemaname = 'public'
        and p.tablename = 'legal_acceptances'
        and p.cmd = 'SELECT'
        and coalesce(p.qual, '') ilike '%auth.uid()%'
    ) then 'PASS' else 'FAIL' end,
    'SELECT policy must bind rows to auth.uid()'
  union all
  select 'policies', 'legal_documents policy',
    case when exists (
      select 1 from pg_policies p
      where p.schemaname = 'public'
        and p.tablename = 'legal_documents'
        and p.cmd = 'SELECT'
        and 'authenticated' = any(p.roles)
    ) then 'PASS' else 'FAIL' end,
    'document metadata readable only by authenticated users'
  union all
  select 'idempotency', 'unique receipt key',
    case when exists (
      select 1 from pg_constraint c
      where c.conrelid = to_regclass('public.legal_acceptances')
        and c.contype = 'u'
        and pg_get_constraintdef(c.oid) ilike '%user_id%'
        and pg_get_constraintdef(c.oid) ilike '%document_type%'
        and pg_get_constraintdef(c.oid) ilike '%document_version%'
    ) then 'PASS' else 'FAIL' end,
    'retry-safe user/document/version uniqueness'
  union all
  select 'activation_gate', 'legal document versions',
    case when count(*) = 3 and count(*) filter (where current_version is null) = 3 then 'PASS' else 'REVIEW' end,
    'three required rows remain without a version until legal approval'
  from public.legal_documents
  union all
  select 'data_preservation', 'historical onboarding receipts',
    'INFO',
    'exact_rows=' || count(*)::text || '; this migration must not update or delete this table'
  from public.onboarding_policy_receipts
  union all
  select 'data_preservation', 'new legal acceptances',
    'INFO',
    'exact_rows=' || count(*)::text || '; expected 0 until approved versions and real user consent'
  from public.legal_acceptances
)
select section, check_name, status, details
from checks
order by section, check_name;
