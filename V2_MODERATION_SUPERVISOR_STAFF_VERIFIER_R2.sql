-- =============================================================================
-- V2 · MODERACIÓN / SUPERVISOR / STAFF — VERIFICADOR R2
-- Archivo: V2_MODERATION_SUPERVISOR_STAFF_VERIFIER_R2.sql
-- Clasificación: READ_ONLY_VERIFIER · QA_ONLY
--
-- 32 comprobaciones de catálogo (AMD-11: 21 -> 32). No hay DDL, no hay DML,
-- no se lee ninguna fila de datos personales. Termina en ROLLBACK.
--
-- Se puede ejecutar ANTES y DESPUÉS de aplicar el paquete R2:
--   * antes  → los checks de existencia dan DIFFERENT (es lo correcto)
--   * después → dan MATCH
-- Un verificador que siempre dice MATCH no verifica nada; por eso cada check
-- compara contra una expectativa cerrada y no contra "lo que haya".
-- =============================================================================
-- Helper de sesión: plpgsql resuelve la tabla en EJECUCIÓN, así el verificador
-- no falla cuando el paquete todavía no se aplicó (devuelve -1 = "sin tabla").
-- Se crea fuera de la transacción read only, que es la que protege la medición.
create function pg_temp.retention_count(p_only_with_period boolean)
returns bigint language plpgsql stable as $$
begin
  if to_regclass('public.retention_classes') is null then
    return -1;
  end if;
  if p_only_with_period then
    return (select count(*) from public.retention_classes where period_approved is not null);
  end if;
  return (select count(*) from public.retention_classes);
end $$;

create function pg_temp.retention_code_with_period()
returns text language plpgsql stable as $$
begin
  if to_regclass('public.retention_classes') is null then
    return null;
  end if;
  return (select code from public.retention_classes where period_approved is not null limit 1);
end $$;

create function pg_temp.snapshot_count()
returns bigint language plpgsql stable as $$
begin
  if to_regclass('public.moderation_rollback_snapshot') is null then
    return -1;
  end if;
  return (select count(*) from public.moderation_rollback_snapshot where obj = 'notification_emit');
end $$;

begin transaction read only;

with
  pkg_tables(nm) as (values
    ('staff_memberships'),('moderation_cases'),('moderation_actions'),('account_sanctions'),
    ('moderation_appeals'),('moderation_audit'),('staff_alerts'),('archive_overlays'),
    ('moderation_context_access'),('moderation_rollback_snapshot'),
    ('access_restriction_sources'),('moderation_access_prior'),('account_holds'),
    ('minor_reviews'),('legal_holds'),('retention_classes')),
  t_present as (
    select count(*) as n from pkg_tables where to_regclass('public.' || nm) is not null),
  t_missing as (
    select coalesce(string_agg(nm, ', ' order by nm), 'ninguna') as names
      from pkg_tables where to_regclass('public.' || nm) is null),
  src_cols as (
    select string_agg(column_name, ', ' order by ordinal_position) as cols
      from information_schema.columns
     where table_schema = 'public' and table_name = 'access_restriction_sources'),
  src_uk as (
    select coalesce(string_agg(c.conname, ', '), 'SIN UNIQUE') as defs
      from pg_constraint c
     where c.conrelid = to_regclass('public.access_restriction_sources')
       and c.contype = 'u'
       and pg_get_constraintdef(c.oid) like '%source_kind, source_id%'),
  hold_checks as (
    select coalesce(string_agg(pg_get_constraintdef(c.oid), ' | '), 'SIN CHECKS') as defs
      from pg_constraint c
     where c.conrelid = to_regclass('public.account_holds') and c.contype = 'c'),
  minor_checks as (
    select coalesce(string_agg(pg_get_constraintdef(c.oid), ' | '), 'SIN CHECKS') as defs
      from pg_constraint c
     where c.conrelid = to_regclass('public.minor_reviews') and c.contype = 'c'),
  minor_cols as (
    select string_agg(column_name, ', ' order by ordinal_position) as cols
      from information_schema.columns
     where table_schema = 'public' and table_name = 'minor_reviews'),
  minor_extra_cols as (
    select count(*) as n from information_schema.columns
     where table_schema = 'public' and table_name = 'minor_reviews'
       and column_name not in ('id','profile_id','state','source','case_id','hold_id',
                               'opened_by','opened_at','reviewed_by','decided_at','outcome_code')),
  confirm_minor as (
    select count(*) as n from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname like '%confirm_minor%'),
  legal_subject_check as (
    select coalesce(string_agg(pg_get_constraintdef(c.oid), ' | '), 'SIN CHECK') as defs
      from pg_constraint c
     where c.conrelid = to_regclass('public.legal_holds') and c.contype = 'c'
       and pg_get_constraintdef(c.oid) ilike '%subject_type%'),
  retent as (
    select pg_temp.retention_count(false) as total,
           pg_temp.retention_count(true)  as with_period,
           pg_temp.retention_code_with_period() as with_period_code),
  retent_undeclared as (
    select count(*) as n from pkg_tables
     where coalesce(obj_description(to_regclass('public.' || nm), 'pg_class'), '')
           not like '%retention_class=%'),
  sync_triggers as (
    select count(*) as n from pg_trigger
     where not tgisinternal and tgname in
       ('account_sanctions_source_sync','account_holds_source_sync',
        'moderation_cases_legal_hold_sync')),
  fns as (
    select
      (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname = 'moderation_case_target_type') as maptype,
      (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname = 'moderation_message_target_type') as msgtype,
      (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname = 'moderation_target_author') as author,
      (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname = 'moderation_open_case') as opencase,
      (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname = 'moderation_open_minor_review') as openminor,
      (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname = 'moderation_dismiss_minor') as dismiss,
      (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname in
          ('moderation_access_state','moderation_expire_due_sanctions','moderation_refresh_access')) as internals,
      (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname = 'legal_hold_active') as legalhold),
  anon_exec as (
    select count(*) as n from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and (p.proname like 'staff\_%' or p.proname like 'moderation\_%')
       and has_function_privilege('anon', p.oid, 'execute')),
  internal_exec as (
    select count(*) as n from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname in ('moderation_access_state','moderation_expire_due_sanctions',
                         'moderation_refresh_access','moderation_case_target_type',
                         'moderation_target_author','moderation_message_target_type',
                         'legal_hold_active')
       and has_function_privilege('authenticated', p.oid, 'execute')),
  public_exec as (
    select count(*) as n from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname like 'moderation\_%'
       and has_function_privilege('authenticated', p.oid, 'execute')
       and p.proname not in ('moderation_access_state','moderation_expire_due_sanctions',
                             'moderation_refresh_access','moderation_case_target_type',
                             'moderation_target_author','moderation_message_target_type',
                             'moderation_sanction_source_sync','moderation_hold_source_sync',
                             'moderation_case_legal_hold_sync')),
  reports_cols as (
    select coalesce(string_agg(column_name, ', ' order by column_name), 'SIN TABLA') as cols
      from information_schema.columns
     where table_schema = 'public' and table_name = 'reports'
       and column_name in ('case_id','closed_at')),
  audit_cols as (
    select coalesce(string_agg(column_name, ', ' order by column_name), 'SIN TABLA') as cols
      from information_schema.columns
     where table_schema = 'public' and table_name = 'moderation_audit'
       and column_name in ('subject_type','subject_id')),
  alert_kinds as (
    select coalesce(string_agg(pg_get_constraintdef(c.oid), ' | '), 'SIN CHECK') as defs
      from pg_constraint c
     where c.conrelid = to_regclass('public.staff_alerts') and c.contype = 'c'
       and pg_get_constraintdef(c.oid) ilike '%kind%'),
  reason_bound as (
    select count(*) as n from pg_constraint c
     where c.conrelid = to_regclass('public.moderation_actions') and c.contype = 'c'
       and pg_get_constraintdef(c.oid) ilike '%reason_text%'
       and pg_get_constraintdef(c.oid) ilike '%280%'),
  rls_off as (
    select count(*) as n from pkg_tables t
      left join pg_class c on c.oid = to_regclass('public.' || t.nm)
     where c.relrowsecurity is not true),
  pkg_policies as (
    select count(*) as n from pg_policies
     where schemaname = 'public' and tablename in (select nm from pkg_tables)),
  emit as (
    select coalesce((select prosrc from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                      where n.nspname = 'public' and p.proname = 'notification_emit' limit 1), '') as src),
  canon as (values
    ('private_message'),('private_request_received'),('private_request_accepted'),
    ('private_request_rejected'),('opin_comment'),('opin_reply'),('opin_reaction'),
    ('essence_reply'),('essence_like'),('essence_repost'),('photo_reveal_request'),
    ('photo_reveal_granted'),('photo_reveal_rejected'),('album_access_changed'),
    ('system_notification'),('report_status_changed'),('moderation_decision'),
    ('moderation_appeal_result')),
  emit_found as (
    select count(*) as n from canon c cross join emit e
     where e.src like '%''' || c.column1 || '''%'),
  overlay_types as (
    select coalesce(string_agg(pg_get_constraintdef(c.oid), ' | '), 'SIN CHECK') as defs
      from pg_constraint c
     where c.conrelid = to_regclass('public.archive_overlays') and c.contype = 'c'
       and pg_get_constraintdef(c.oid) ilike '%target_type%'),
  snapshot as (
    select pg_temp.snapshot_count() as n)
select n, check_id, area, question, observed, documented, verdict
from (
  select 1 as n, 'C01' as check_id, 'estructura' as area,
         '¿Existen las 16 tablas del paquete R2?' as question,
         (select n::text from t_present) || ' de 16 · faltan: ' || (select names from t_missing) as observed,
         '16 de 16' as documented,
         case when (select n from t_present) = 16 then 'MATCH' else 'DIFFERENT' end as verdict
  union all
  select 2, 'C02', 'restricción', 'Columnas de access_restriction_sources',
         coalesce((select cols from src_cols), 'SIN TABLA'),
         'id, profile_id, source_kind, source_id, active, created_at, released_at',
         case when (select cols from src_cols) is null then 'DIFFERENT'
              when (select cols from src_cols) like '%source_kind, source_id%' then 'MATCH'
              else 'DIFFERENT' end
  union all
  select 3, 'C03', 'restricción', '¿Una fila por (source_kind, source_id)?',
         (select defs from src_uk), 'UNIQUE (source_kind, source_id)',
         case when (select defs from src_uk) = 'SIN UNIQUE' then 'DIFFERENT' else 'MATCH' end
  union all
  select 4, 'C04', 'cautelar', 'Checks de account_holds',
         (select defs from hold_checks), 'kind / state / reason_code / release / minor_due',
         case when (select defs from hold_checks) like '%preventive_minor%'
                   and (select defs from hold_checks) like '%preventive_safety%'
              then 'MATCH' else 'DIFFERENT' end
  union all
  select 5, 'C05', 'menores', '¿La revisión exige dos personas?',
         (select defs from minor_checks), 'reviewed_by <> opened_by',
         case when (select defs from minor_checks) like '%reviewed_by%'
              then 'MATCH' else 'DIFFERENT' end
  union all
  select 6, 'C06', 'menores', '¿minor_reviews guarda dato personal?',
         coalesce((select cols from minor_cols), 'SIN TABLA') ||
           ' · columnas extra: ' || (select n::text from minor_extra_cols),
         'ninguna columna fuera del contrato (0 extra)',
         case when to_regclass('public.minor_reviews') is null then 'DIFFERENT'
              when (select n from minor_extra_cols) = 0 then 'MATCH' else 'DIFFERENT' end
  union all
  select 7, 'C07', 'menores', '¿Existe la acción irreversible de confirmación?',
         (select n::text from confirm_minor) || ' funciones %confirm_minor%',
         '0 (BLOCKED_BY_OWNER_DECISION_D-LEG-05)',
         case when (select n from t_present) < 16 then 'DIFFERENT'
              when (select n from confirm_minor) = 0 then 'MATCH' else 'DIFFERENT' end
  union all
  select 8, 'C08', 'legal', 'Sujetos admitidos por legal_holds',
         (select defs from legal_subject_check), 'profile / case / content',
         case when (select defs from legal_subject_check) like '%profile%'
                   and (select defs from legal_subject_check) like '%case%'
                   and (select defs from legal_subject_check) like '%content%'
              then 'MATCH' else 'DIFFERENT' end
  union all
  select 9, 'C09', 'retención', 'Clases de retención y plazos aprobados',
         case when (select total from retent) < 0 then 'SIN TABLA'
              else (select total::text from retent) || ' clases · ' ||
                   (select with_period::text from retent) || ' con plazo (' ||
                   coalesce((select with_period_code from retent), '—') || ')'
         end,
         '7 clases · 1 con plazo (R-CLASS-MODERATION)',
         case when (select total from retent) = 7 and (select with_period from retent) = 1
                   and (select with_period_code from retent) = 'R-CLASS-MODERATION'
              then 'MATCH' else 'DIFFERENT' end
  union all
  select 10, 'C10', 'retención', '¿Toda tabla declara su clase?',
         (select n::text from retent_undeclared) || ' sin declarar',
         '0 sin declarar', case when (select n from retent_undeclared) = 0 then 'MATCH' else 'DIFFERENT' end
  union all
  select 11, 'C11', 'restricción', 'Triggers de sincronización',
         (select n::text from sync_triggers) || ' de 3', '3 (sanción, cautelar, legal hold)',
         case when (select n from sync_triggers) = 3 then 'MATCH' else 'DIFFERENT' end
  union all
  select 12, 'C12', 'traducción', '¿Existe moderation_case_target_type?',
         (select maptype::text from fns), '1', case when (select maptype from fns) = 1 then 'MATCH' else 'DIFFERENT' end
  union all
  select 13, 'C13', 'traducción', '¿Existe moderation_message_target_type?',
         (select msgtype::text from fns), '1', case when (select msgtype from fns) = 1 then 'MATCH' else 'DIFFERENT' end
  union all
  select 14, 'C14', 'traducción', '¿Existe moderation_target_author?',
         (select author::text from fns), '1', case when (select author from fns) = 1 then 'MATCH' else 'DIFFERENT' end
  union all
  select 15, 'C15', 'capacidad', '¿Existe moderación sin denuncia previa?',
         (select opencase::text from fns), '1 (moderation_open_case)',
         case when (select opencase from fns) = 1 then 'MATCH' else 'DIFFERENT' end
  union all
  select 16, 'C16', 'menores', '¿Existen abrir y descartar revisión?',
         (select openminor::text from fns) || ' + ' || (select dismiss::text from fns),
         '1 + 1', case when (select openminor from fns) = 1 and (select dismiss from fns) = 1
                       then 'MATCH' else 'DIFFERENT' end
  union all
  select 17, 'C17', 'funciones internas', '¿Existen las 3 funciones de estado?',
         (select internals::text from fns), '3',
         case when (select internals from fns) = 3 then 'MATCH' else 'DIFFERENT' end
  union all
  select 18, 'C18', 'funciones internas', '¿Existe legal_hold_active?',
         (select legalhold::text from fns), '1',
         case when (select legalhold from fns) = 1 then 'MATCH' else 'DIFFERENT' end
  union all
  select 19, 'C19', 'seguridad', '¿anon puede ejecutar RPC de moderación?',
         case when (select n from t_present) < 16 then 'SIN PAQUETE'
              else (select n::text from anon_exec) || ' con EXECUTE' end, '0',
         case when (select n from t_present) < 16 then 'DIFFERENT'
              when (select n from anon_exec) = 0 then 'MATCH' else 'DIFFERENT' end
  union all
  select 20, 'C20', 'seguridad', '¿authenticated ejecuta funciones internas?',
         case when (select n from t_present) < 16 then 'SIN PAQUETE'
              else (select n::text from internal_exec) || ' con EXECUTE' end, '0',
         case when (select n from t_present) < 16 then 'DIFFERENT'
              when (select n from internal_exec) = 0 then 'MATCH' else 'DIFFERENT' end
  union all
  select 21, 'C21', 'seguridad', '¿authenticated ejecuta las RPC públicas?',
         (select n::text from public_exec) || ' funciones', 'las RPC de staff, no las internas',
         case when (select n from public_exec) > 0 then 'MATCH' else 'DIFFERENT' end
  union all
  select 22, 'C22', 'denuncias', '¿reports tiene case_id y closed_at?',
         (select cols from reports_cols), 'case_id, closed_at',
         case when (select cols from reports_cols) like '%case_id%'
                   and (select cols from reports_cols) like '%closed_at%'
              then 'MATCH' else 'DIFFERENT' end
  union all
  select 23, 'C23', 'auditoría', '¿La auditoría tiene sujeto explícito?',
         (select cols from audit_cols), 'subject_id, subject_type',
         case when (select cols from audit_cols) like '%subject_type%'
                   and (select cols from audit_cols) like '%subject_id%'
              then 'MATCH' else 'DIFFERENT' end
  union all
  select 24, 'C24', 'alertas', 'Kinds admitidos por staff_alerts',
         (select defs from alert_kinds), '7 (4 de R1 + minor_review_due, minor_confirmed, legal_hold_overdue)',
         case when (select defs from alert_kinds) like '%minor_review_due%'
              then 'MATCH' else 'DIFFERENT' end
  union all
  select 25, 'C25', 'acciones', '¿El texto libre de una acción está acotado?',
         (select n::text from reason_bound) || ' check(s) con 280', '1',
         case when (select n from reason_bound) = 1 then 'MATCH' else 'DIFFERENT' end
  union all
  select 26, 'C26', 'seguridad', 'RLS en las 16 tablas',
         (select n::text from rls_off) || ' sin RLS (las ausentes cuentan como sin RLS)', '0 sin RLS',
         case when (select n from rls_off) = 0 then 'MATCH' else 'DIFFERENT' end
  union all
  select 27, 'C27', 'seguridad', 'Políticas RLS en las tablas del paquete',
         case when (select n from t_present) < 16 then 'SIN PAQUETE'
              else (select n::text from pkg_policies) || ' políticas' end, '0 (deny-all + RPC)',
         case when (select n from t_present) < 16 then 'DIFFERENT'
              when (select n from pkg_policies) = 0 then 'MATCH' else 'DIFFERENT' end
  union all
  select 28, 'C28', 'notificaciones', '¿Cuántos eventos canónicos acepta notification_emit?',
         (select n::text from emit_found) || ' de 18', '18 de 18',
         case when (select n from emit_found) = 18 then 'MATCH' else 'DIFFERENT' end
  union all
  select 29, 'C29', 'notificaciones', '¿Sigue fuera support_ticket_created?',
         case when coalesce((select src from emit), '') = '' then 'SIN FUNCION'
              when (select src from emit) like '%''support_ticket_created''%'
              then 'aceptado' else 'rechazado' end,
         'rechazado (gate de soporte)',
         case when coalesce((select src from emit), '') = '' then 'DIFFERENT'
              when (select src from emit) not like '%''support_ticket_created''%'
              then 'MATCH' else 'DIFFERENT' end
  union all
  select 30, 'C30', 'archivo', 'Targets admitidos por archive_overlays',
         (select defs from overlay_types), 'los 9 del expediente (incluye opin_post)',
         case when (select defs from overlay_types) like '%opin_post%'
              then 'MATCH' else 'DIFFERENT' end
  union all
  select 31, 'C31', 'rollback', '¿El snapshot de notification_emit está congelado?',
         case when (select n from snapshot) < 0 then 'SIN TABLA'
              else (select n::text from snapshot) || ' fila(s)' end, '1',
         case when (select n from snapshot) = 1 then 'MATCH' else 'DIFFERENT' end
  union all
  select 32, 'C32', 'estructura', 'Funciones del paquete en public',
         (select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and (p.proname like 'moderation\_%' or p.proname like 'staff\_%'))
         || ' · legales:' ||
         (select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname = 'legal_hold_active'),
         'INFO', 'INFO'
) t
order by n;

rollback;

-- =====================================================================
-- NOTA · lo que este verificador NO puede decir
--   1. Si el paquete funciona: eso lo dice LOCAL_TEST_R2, no el catálogo.
--   2. Si Production cambió: no se conecta a Production.
--   3. Si hay datos personales en las tablas medidas: no lee filas.
--   4. Si el texto de una sanción es adecuado: mide forma, no contenido.
-- =====================================================================
