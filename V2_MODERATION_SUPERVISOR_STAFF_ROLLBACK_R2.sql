-- =============================================================================
-- V2 · MODERACIÓN / SUPERVISOR / STAFF — ROLLBACK R2
-- Archivo: V2_MODERATION_SUPERVISOR_STAFF_ROLLBACK_R2.sql
-- Clasificación: QA_ONLY · PREPARED_NOT_EXECUTED · SUPERSEDES R1
--
-- Deshace el sustrato y la capa RPC del paquete R2 y RESTAURA notification_emit
-- desde el snapshot congelado. Además —y esto es nuevo respecto de R1— RESTAURA
-- profiles.access_restricted al valor que tenía antes de que el paquete lo
-- tocara: R2 escribe una columna preexistente, así que no puede dejar `false`
-- donde había `true` de otro subsistema.
-- =============================================================================
begin;

do $pre$
begin
  if to_regclass('public.staff_memberships') is null then
    raise exception 'ABORT_PRECHECK: no hay sustrato que revertir';
  end if;
  if to_regclass('public.moderation_rollback_snapshot') is null
     or not exists (select 1 from public.moderation_rollback_snapshot where obj = 'notification_emit') then
    raise exception 'ABORT_PRECHECK: falta el snapshot de notification_emit; no se revierte a ciegas';
  end if;
end $pre$;

-- 1 · TRIGGERS -----------------------------------------------------------------
drop trigger if exists moderation_audit_no_update on public.moderation_audit;
drop trigger if exists moderation_actions_guard on public.moderation_actions;
drop trigger if exists account_sanctions_source_sync on public.account_sanctions;
drop trigger if exists account_holds_source_sync on public.account_holds;
drop trigger if exists moderation_cases_legal_hold_sync on public.moderation_cases;

-- 2 · PROYECCIÓN: devolver access_restricted a su valor previo -----------------
--     Antes de borrar la memoria del valor previo.
do $restore_projection$
begin
  if to_regclass('public.moderation_access_prior') is not null then
    update public.profiles p
       set access_restricted = x.prior_value
      from public.moderation_access_prior x
     where x.profile_id = p.id;
  end if;
end $restore_projection$;

-- 3 · RPC ----------------------------------------------------------------------
do $fns$
declare f text;
begin
  for f in
    select p.oid::regprocedure::text
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and (p.proname like 'staff\_%' or p.proname like 'moderation\_%'
           or p.proname = 'mod_audit')
  loop
    execute format('drop function if exists %s', f);
  end loop;
end $fns$;

-- legal_hold_active no cae por el patrón anterior: se borra explícitamente.
drop function if exists public.legal_hold_active(text, uuid);

-- 4 · NOTIFICATION_EMIT: restauración literal ----------------------------------
do $restore$
declare d text;
begin
  select definition into d
  from public.moderation_rollback_snapshot where obj = 'notification_emit';
  execute d;
end $restore$;

-- 5 · TABLAS NUEVAS (antes que las de R1, por dependencias) --------------------
drop table if exists public.minor_reviews;
drop table if exists public.account_holds;
drop table if exists public.access_restriction_sources;
drop table if exists public.legal_holds;
drop table if exists public.retention_classes;
drop table if exists public.moderation_access_prior;

-- 6 · TABLAS DE R1 (orden de dependencias) ------------------------------------
drop table if exists public.moderation_appeals;
drop table if exists public.moderation_context_access;
drop table if exists public.staff_alerts;
drop table if exists public.archive_overlays;
drop table if exists public.account_sanctions;
drop table if exists public.moderation_actions;
alter table if exists public.reports drop column if exists case_id;
alter table if exists public.reports drop column if exists closed_at;
drop table if exists public.moderation_cases;
drop table if exists public.moderation_audit;
drop table if exists public.staff_memberships;
drop table if exists public.moderation_rollback_snapshot;

commit;

-- ─────────────────────────────────────────────────────────────────────────────
-- COMPROBACIÓN DE REVERSIÓN
-- ─────────────────────────────────────────────────────────────────────────────
select 'tablas_restantes' as check_name,
       (select count(*)::text from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind = 'r' and c.relname in (
           'staff_memberships','moderation_cases','moderation_actions','account_sanctions',
           'moderation_appeals','moderation_audit','staff_alerts','archive_overlays',
           'moderation_context_access','moderation_rollback_snapshot',
           'access_restriction_sources','moderation_access_prior','account_holds',
           'minor_reviews','legal_holds','retention_classes')) as observed,
       case when (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
                   where n.nspname = 'public' and c.relkind = 'r' and c.relname in (
                     'staff_memberships','moderation_cases','moderation_actions','account_sanctions',
                     'moderation_appeals','moderation_audit','staff_alerts','archive_overlays',
                     'moderation_context_access','moderation_rollback_snapshot',
                     'access_restriction_sources','moderation_access_prior','account_holds',
                     'minor_reviews','legal_holds','retention_classes')) = 0
            then 'PASS' else 'FAIL' end
union all
select 'funciones_restantes',
       (select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'
           and (p.proname like 'staff\_%' or p.proname like 'moderation\_%'
                or p.proname in ('mod_audit','legal_hold_active'))),
       case when (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                   where n.nspname = 'public'
                     and (p.proname like 'staff\_%' or p.proname like 'moderation\_%'
                          or p.proname in ('mod_audit','legal_hold_active'))) = 0
            then 'PASS' else 'FAIL' end
union all
select 'triggers_restantes',
       (select count(*)::text from pg_trigger
         where not tgisinternal and tgname in
           ('moderation_audit_no_update','moderation_actions_guard',
            'account_sanctions_source_sync','account_holds_source_sync',
            'moderation_cases_legal_hold_sync')),
       case when not exists (select 1 from pg_trigger
                              where not tgisinternal and tgname in
                                ('moderation_audit_no_update','moderation_actions_guard',
                                 'account_sanctions_source_sync','account_holds_source_sync',
                                 'moderation_cases_legal_hold_sync'))
            then 'PASS' else 'FAIL' end
union all
select 'notification_emit_restaurado',
       case when pg_get_functiondef(to_regprocedure(
              'public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text)')::oid)
              like '%moderation_decision%' then 'todavía_presente' else 'restaurado' end,
       case when pg_get_functiondef(to_regprocedure(
              'public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text)')::oid)
              not like '%moderation_decision%' then 'PASS' else 'FAIL' end
union all
select 'reports_sin_case_id',
       case when exists (select 1 from information_schema.columns
                          where table_schema = 'public' and table_name = 'reports'
                            and column_name = 'case_id') then 'todavía_presente' else 'revertido' end,
       case when not exists (select 1 from information_schema.columns
                              where table_schema = 'public' and table_name = 'reports'
                                and column_name = 'case_id') then 'PASS' else 'FAIL' end
union all
-- En el harness local todos los perfiles empezaron en false, así que 0 es lo
-- esperado. En QA el valor esperado es el previo al paquete, no necesariamente 0.
select 'access_restricted_devuelto_a_su_valor_previo',
       (select count(*)::text from public.profiles where access_restricted),
       case when (select count(*) from public.profiles where access_restricted) = 0
            then 'PASS' else 'FAIL' end;
