-- ============================================================================
-- V2_NORMS_RECORDABLE_QA_CLOSURE_R1 — VERIFICADOR READ-ONLY
-- Proyecto: lbabocnkvdxjuddbaarn (QA).
-- Sólo SELECT / catálogo. No crea, altera ni borra nada.
--
-- Uso: ejecutar ANTES y DESPUÉS de QA_NORMS_RECORDABLE_ONEPASTE.sql.
-- ANTES se espera: normsVersion = NULL, receiptTable = NULL,
--                  acceptRpc = false, normsRequirementKey = 0.
-- DESPUÉS se espera: normsVersion = versión aprobada, receiptTable presente,
--                  acceptRpc = true, normsRequirementKey = 1.
-- ============================================================================

-- 1. Versión vigente de Normas.
select
  'norms_version' as check,
  (select value->>'version' from public.platform_settings where key = 'norms') as value;

-- 2. Tabla de recibos y sus permisos.
select
  'norms_receipt_table' as check,
  to_regclass('public.onboarding_norms_receipts') is not null as exists,
  case when to_regclass('public.onboarding_norms_receipts') is null then null
       else has_table_privilege('authenticated', 'public.onboarding_norms_receipts', 'SELECT') end as authenticated_can_select,
  case when to_regclass('public.onboarding_norms_receipts') is null then null
       else has_table_privilege('authenticated', 'public.onboarding_norms_receipts', 'INSERT') end as authenticated_can_insert;

-- 3. RPCs.
select
  'norms_rpcs' as check,
  to_regprocedure('public.current_norms_version()') is not null as current_norms_version_exists,
  to_regprocedure('public.onboarding_accept_norms(text,text)') is not null as accept_norms_exists,
  case when to_regprocedure('public.onboarding_accept_norms(text,text)') is null then null
       else has_function_privilege('authenticated', 'public.onboarding_accept_norms(text,text)', 'EXECUTE') end as authenticated_can_execute;

-- 4. Claves de la proyección (testigo desechable, no lee datos personales).
select key, satisfied, required_version
  from public.onboarding_requirement_state('00000000-0000-4000-8000-000000000000'::uuid)
 order by key;

-- 5. Conteos de recibos (sólo agregado).
select
  'norms_receipts_count' as check,
  case
    when to_regclass('public.onboarding_norms_receipts') is null then null
    else (select count(*) from public.onboarding_norms_receipts)
  end as value;

-- 6. La política y la edad siguen intactas.
select
  'existing_versions' as check,
  (select value->>'version' from public.platform_settings where key = 'community_policy') as policy_version,
  (select value->>'version' from public.platform_settings where key = 'age_rule') as age_version;
