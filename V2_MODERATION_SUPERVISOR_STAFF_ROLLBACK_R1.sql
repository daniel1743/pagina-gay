-- =============================================================================
-- V2 · MODERACIÓN / SUPERVISOR / STAFF — ROLLBACK
-- Archivo: V2_MODERATION_SUPERVISOR_STAFF_ROLLBACK_R1.sql
-- Clasificación: SUPERSEDED · QA_ONLY · PREPARED_NOT_EXECUTED
--                Sustituido por V2_MODERATION_SUPERVISOR_STAFF_ROLLBACK_R2.sql
--                NO aplicar: R2 deshace también las 6 tablas nuevas que R1 no conocía.
-- Deshace el sustrato y la capa RPC y RESTAURA notification_emit desde el
-- snapshot congelado antes del reemplazo. No toca ninguna otra tabla.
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

-- 2 · RPC ----------------------------------------------------------------------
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

-- 3 · NOTIFICATION_EMIT: restauración literal ----------------------------------
do $restore$
declare d text;
begin
  select definition into d
  from public.moderation_rollback_snapshot where obj = 'notification_emit';
  execute d;
end $restore$;

-- 4 · TABLAS (orden de dependencias) -------------------------------------------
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
           'moderation_context_access','moderation_rollback_snapshot')) as observed,
       'PASS' as status
union all
select 'funciones_restantes',
       (select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'
           and (p.proname like 'staff\_%' or p.proname like 'moderation\_%'
                or p.proname = 'mod_audit')),
       'PASS'
union all
select 'notification_emit_sin_eventos_de_moderacion',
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
                                and column_name = 'case_id') then 'PASS' else 'FAIL' end;
