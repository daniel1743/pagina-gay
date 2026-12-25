-- CHACTIVO V2 · R34 · PREFLIGHT SOLO LECTURA
-- Proyecto esperado: lbabocnkvdxjuddbaarn
-- Ejecutar completo en Supabase SQL Editor. No contiene DML ni DDL.
-- La consulta no lee correos, nombres, UUID ni contenido de usuarios.

with
expected_tables(table_name) as (
  values
    ('profiles'),
    ('onboarding_policy_receipts'),
    ('onboarding_completions'),
    ('legal_documents'),
    ('legal_acceptances')
),
expected_functions(label, signature) as (
  values
    ('onboarding_get_state', 'public.onboarding_get_state()'),
    ('onboarding_accept_policy_age', 'public.onboarding_accept_policy_age(text,text,boolean,text)'),
    ('onboarding_complete', 'public.onboarding_complete(uuid,text)'),
    ('is_eligible', 'public.is_eligible(uuid)'),
    ('legal_accept_document', 'public.legal_accept_document(text,text,text)'),
    ('legal_acceptance_state', 'public.legal_acceptance_state()')
),
checks(section, check_name, status, details) as (
  select
    'target',
    'database_session',
    'INFO',
    current_database() || ' · schema=' || current_schema() || ' · expected_project_ref=lbabocnkvdxjuddbaarn'

  union all

  select
    'tables',
    'public.' || e.table_name,
    case when to_regclass('public.' || e.table_name) is not null then 'PASS' else 'MISSING' end,
    case when to_regclass('public.' || e.table_name) is not null then 'relation exists' else 'relation absent' end
  from expected_tables e

  union all

  select
    'rls',
    'public.' || e.table_name,
    case
      when c.oid is null then 'NOT_AVAILABLE'
      when c.relrowsecurity then 'PASS'
      else 'FAIL'
    end,
    case
      when c.oid is null then 'relation absent'
      when c.relrowsecurity then 'row level security enabled'
      else 'row level security disabled'
    end
  from expected_tables e
  left join pg_class c on c.oid = to_regclass('public.' || e.table_name)

  union all

  select
    'functions',
    f.label,
    case when to_regprocedure(f.signature) is not null then 'PASS' else 'MISSING' end,
    coalesce(f.signature, 'signature unavailable')
  from expected_functions f

  union all

  select
    'function_grants',
    f.label || ' -> ' || r.role_name,
    case
      when to_regprocedure(f.signature) is null then 'NOT_AVAILABLE'
      when has_function_privilege(r.role_name, to_regprocedure(f.signature), 'EXECUTE') then 'PASS'
      else 'MISSING'
    end,
    f.signature
  from expected_functions f
  cross join (values ('authenticated'::name), ('service_role'::name), ('anon'::name)) r(role_name)

  union all

  select
    'table_grants',
    g.table_name || ' -> ' || g.grantee || ' / ' || g.privilege_type,
    'OBSERVED',
    'explicit information_schema grant'
  from information_schema.role_table_grants g
  where g.table_schema = 'public'
    and g.table_name in (select table_name from expected_tables)
    and g.grantee in ('anon', 'authenticated', 'service_role')

  union all

  select
    'write_safety',
    'legal_acceptances client writes',
    case
      when to_regclass('public.legal_acceptances') is null then 'NOT_AVAILABLE'
      when exists (
        select 1
        from information_schema.role_table_grants g
        where g.table_schema = 'public'
          and g.table_name = 'legal_acceptances'
          and g.grantee in ('anon', 'authenticated')
          and g.privilege_type in ('INSERT', 'UPDATE', 'DELETE')
      ) then 'FAIL'
      else 'PASS'
    end,
    'anon/authenticated must not write receipts directly'

  union all

  select
    'effective_grants',
    'onboarding_policy_receipts authenticated INSERT/UPDATE/DELETE',
    case
      when to_regclass('public.onboarding_policy_receipts') is null then 'NOT_AVAILABLE'
      when has_table_privilege('authenticated', 'public.onboarding_policy_receipts', 'INSERT')
        or has_table_privilege('authenticated', 'public.onboarding_policy_receipts', 'UPDATE')
        or has_table_privilege('authenticated', 'public.onboarding_policy_receipts', 'DELETE') then 'REVIEW'
      else 'PASS'
    end,
    'direct client writes should be absent; the existing onboarding RPC may remain privileged'

  union all

  select
    'policies',
    p.tablename || ' / ' || p.policyname,
    'OBSERVED',
    'cmd=' || p.cmd || ' · roles=' || array_to_string(p.roles, ',')
      || ' · using=' || coalesce(p.qual, '<none>')
      || ' · with_check=' || coalesce(p.with_check, '<none>')
  from pg_policies p
  where p.schemaname = 'public'
    and p.tablename in (select table_name from expected_tables)

  union all

  select
    'policy_safety',
    'legal_acceptances owner predicate',
    case
      when to_regclass('public.legal_acceptances') is null then 'NOT_AVAILABLE'
      when exists (
        select 1 from pg_policies p
        where p.schemaname = 'public'
          and p.tablename = 'legal_acceptances'
          and coalesce(p.qual, '') ilike '%auth.uid()%'
      ) then 'PASS'
      else 'FAIL'
    end,
    'at least one read policy must bind rows to auth.uid()'

  union all

  select
    'idempotency',
    'legal_acceptances unique user/document/version',
    case
      when to_regclass('public.legal_acceptances') is null then 'NOT_AVAILABLE'
      when exists (
        select 1
        from pg_constraint c
        where c.conrelid = to_regclass('public.legal_acceptances')
          and c.contype = 'u'
          and pg_get_constraintdef(c.oid) ilike '%user_id%'
          and pg_get_constraintdef(c.oid) ilike '%document_type%'
          and pg_get_constraintdef(c.oid) ilike '%document_version%'
      ) then 'PASS'
      else 'FAIL'
    end,
    'required for safe retry without duplicate receipts'

  union all

  select
    'rows_estimate',
    'public.' || e.table_name,
    case when s.relid is null then 'NOT_AVAILABLE' else 'INFO' end,
    case when s.relid is null then 'relation absent' else 'estimated_live_rows=' || s.n_live_tup::text end
  from expected_tables e
  left join pg_stat_user_tables s
    on s.schemaname = 'public' and s.relname = e.table_name

  union all

  select
    'receipt_versions',
    'onboarding_policy_receipts columns',
    case when to_regclass('public.onboarding_policy_receipts') is null then 'NOT_AVAILABLE' else 'INFO' end,
    coalesce(
      (select string_agg(column_name, ', ' order by ordinal_position)
       from information_schema.columns
       where table_schema = 'public'
         and table_name = 'onboarding_policy_receipts'
         and column_name in ('policy_version', 'age_rule_version', 'age_attestation', 'accepted_at', 'client_mutation_id')),
      'relation absent or expected columns unavailable'
    )
)
select section, check_name, status, details
from checks
order by section, check_name;
