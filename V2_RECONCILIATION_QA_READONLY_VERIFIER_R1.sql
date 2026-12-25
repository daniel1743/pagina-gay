-- =====================================================================
-- V2_RECONCILIATION_QA_READONLY_VERIFIER_R1.sql
-- Clase: READ_ONLY_VERIFIER
-- Proyecto: lbabocnkvdxjuddbaarn  (QA)
-- Acompaña: V2_BACKEND_LEGAL_MODERATION_RECONCILIATION_PREFLIGHT_R1.md
-- =====================================================================
--
-- Para qué: cerrar los puntos que en el informe quedaron UNVERIFIED por no
--   haber canal SQL desde esta máquina. Todo lo que aquí se mide es catálogo
--   (tablas, columnas, constraints, firmas, políticas, RLS). No hay DDL, no
--   hay DML, no se lee ninguna fila de datos personales.
--
-- Cómo se lee: observed vs documented vs verdict.
--   MATCH      el sustrato coincide con lo documentado
--   DIFFERENT  NO coincide → es un hallazgo, anotarlo
--   INFO       informativo, no hay expectativa cerrada
--
-- Se ejecuta en QA, con un usuario de sólo lectura o en el SQL Editor
-- (que ejecuta como postgres). Termina en ROLLBACK.
-- =====================================================================

begin transaction read only;

with
  -- tablas del paquete de moderación R1
  mod_tables(name) as (values
    ('moderation_cases'), ('moderation_actions'), ('account_sanctions'),
    ('moderation_appeals'), ('moderation_audit'), ('moderation_context_access'),
    ('archive_overlays'), ('staff_alerts'), ('staff_memberships'),
    ('moderation_rollback_snapshot')),
  mod_present as (
    select count(*) as n,
           string_agg(name, ', ' order by name) filter (where to_regclass('public.' || name) is null) as missing
      from mod_tables
     where to_regclass('public.' || name) is not null
  ),
  mod_missing as (
    select count(*) as n,
           string_agg(name, ', ' order by name) as names
      from mod_tables
     where to_regclass('public.' || name) is null
  ),
  receipt_cols as (
    select string_agg(column_name, ', ' order by ordinal_position) as cols
      from information_schema.columns
     where table_schema='public' and table_name='onboarding_policy_receipts'
  ),
  receipt_uk as (
    select string_agg(c.conname || ' → ' || pg_get_constraintdef(c.oid), ' | ') as defs
      from pg_constraint c
     where c.conrelid = to_regclass('public.onboarding_policy_receipts')
       and c.contype in ('p','u')
  ),
  reports_check as (
    select string_agg(c.conname || ' → ' || pg_get_constraintdef(c.oid), ' | ') as defs
      from pg_constraint c
     where c.conrelid = to_regclass('public.reports') and c.contype='c'
       and pg_get_constraintdef(c.oid) ilike '%target_type%'
  ),
  reveal_state_check as (
    select string_agg(pg_get_constraintdef(c.oid), ' | ') as defs
      from pg_constraint c
     where c.conrelid = to_regclass('public.photo_reveal_requests') and c.contype='c'
       and pg_get_constraintdef(c.oid) ilike '%state%'
  ),
  versions_state_check as (
    select string_agg(pg_get_constraintdef(c.oid), ' | ') as defs
      from pg_constraint c
     where c.conrelid = to_regclass('public.profile_photo_versions') and c.contype='c'
       and pg_get_constraintdef(c.oid) ilike '%state%'
  ),
  rls as (
    select string_agg(relname || '=' || case when relrowsecurity then 'on' else 'OFF' end, ', ' order by relname) as defs
      from pg_class c join pg_namespace n on n.oid=c.relnamespace
     where n.nspname='public'
       and c.relname in ('reports','profiles','onboarding_policy_receipts',
                         'photo_reveal_requests','photo_reveal_events','profile_photo_versions')
  ),
  storage_pol as (
    select string_agg(policyname || '(' || cmd || ')', ', ' order by policyname) as defs
      from pg_policies
     where schemaname='storage' and tablename='objects'
  ),
  pub_pol as (
    select string_agg(tablename || '.' || policyname, ', ' order by tablename, policyname) as defs
      from pg_policies
     where schemaname='public'
       and tablename in ('reports','onboarding_policy_receipts','photo_reveal_requests','profile_photo_versions')
  ),
  fns as (
    select
      (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
        where n.nspname='public') as public_fns,
      (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
        where n.nspname='public' and p.proname ~ '^(moderation|staff|archive)_') as mod_fns,
      (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
        where n.nspname='public' and p.proname in
          ('safety_report','is_eligible','onboarding_accept_policy_age',
           'photo_begin_upload','photo_activate','photo_set_derivative','photo_fail','photo_cancel')) as core_fns,
      (select string_agg(p.proname, ', ' order by p.proname)
         from pg_proc p join pg_namespace n on n.oid=p.pronamespace
        where n.nspname='public'
          and p.proname in ('safety_report','is_eligible','onboarding_accept_policy_age',
                            'photo_begin_upload','photo_activate','photo_set_derivative',
                            'photo_fail','photo_cancel')) as core_names
  ),
  -- taxonomía canónica de 21 eventos; se busca cada uno LITERALMENTE en el
  -- cuerpo de notification_emit ('evento'). Robusto a cómo esté escrito el array.
  canon(event) as (values
    ('private_message'), ('private_request_received'), ('private_request_accepted'),
    ('private_request_rejected'), ('opin_comment'), ('opin_reply'), ('opin_reaction'),
    ('essence_reply'), ('essence_like'), ('essence_repost'),
    ('photo_reveal_request'), ('photo_reveal_granted'), ('photo_reveal_rejected'),
    ('album_access_changed'), ('system_notification'),
    ('report_status_changed'), ('moderation_decision'), ('moderation_appeal_result'),
    ('support_ticket_created'), ('support_ticket_updated'), ('support_ticket_closed')),
  emit as (
    select coalesce((select p.prosrc from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                      where n.nspname='public' and p.proname='notification_emit' limit 1), '') as src,
           exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                    where n.nspname='public' and p.proname='notification_emit') as present
  ),
  canon_state as (
    select
      count(*) filter (where e.src like '%''' || c.event || '''%') as found,
      string_agg(c.event, ', ' order by c.event) filter (where e.src not like '%''' || c.event || '''%') as missing
    from canon c cross join emit e
  ),
  notif as (
    select
      case when (select present from emit) then (select found::text from canon_state) || ' de 21'
           else 'SIN FUNCION' end as found_txt,
      coalesce((select missing from canon_state), 'ninguno') as missing,
      case when (select present from emit) then 'FUNCION PRESENTE' else 'SIN FUNCION' end as presence
  ),
  storage_buckets as (
    select
      coalesce((select string_agg(column_name, ', ' order by ordinal_position)
                  from information_schema.columns
                 where table_schema='storage' and table_name='buckets'), 'SIN storage.buckets') as cols
  ),
  profiles_cols as (
    select string_agg(column_name, ', ' order by ordinal_position) as cols
      from information_schema.columns
     where table_schema='public' and table_name='profiles'
       and column_name in ('access_restricted','age','avatar_url','show_age')
  )
select n, check_id, area, question, observed, documented, verdict
from (
  -- C01
  select 1 as n, 'C01' as check_id, 'moderación' as area,
         '¿Existen las 10 tablas del paquete R1?' as question,
         (select n::text from mod_present) || ' de 10 · faltan: ' ||
           coalesce((select names from mod_missing), 'ninguna') as observed,
         '0 de 10 (PREFLIGHT_R1: no aplicado)' as documented,
         case when (select n from mod_present) = 0 then 'MATCH' else 'DIFFERENT' end as verdict
  union all
  -- C02
  select 2, 'C02', 'moderación', '¿Cuántas RPC moderation_/staff_/archive_?',
         (select mod_fns::text from fns), '0 (PREFLIGHT_R1)', 'INFO'
  union all
  -- C03
  select 3, 'C03', 'moderación', '¿Total de funciones en public?',
         (select public_fns::text from fns), '53 (inventario PREFLIGHT_R1)', 'INFO'
  union all
  -- C04
  select 4, 'C04', 'denuncias', 'CHECK de reports.target_type',
         coalesce((select defs from reports_check), 'SIN CHECK / SIN TABLA'),
         'profile / opin / comment / message', 'INFO'
  union all
  -- C05
  select 5, 'C05', 'legal', 'Columnas de onboarding_policy_receipts',
         coalesce((select cols from receipt_cols), 'SIN TABLA'),
         'user_id, policy_version, age_rule_version, age_attestation, accepted_at, client_mutation_id',
         case when (select cols from receipt_cols) is null then 'DIFFERENT'
              when (select cols from receipt_cols) like '%acceptance_source%' then 'DIFFERENT'
              else 'MATCH' end
  union all
  -- C06
  select 6, 'C06', 'legal', 'PK/UNIQUE de onboarding_policy_receipts',
         coalesce((select defs from receipt_uk), 'SIN TABLA'),
         'PRIMARY KEY (user_id) — una fila por usuario, sin historial', 'INFO'
  union all
  -- C07
  select 7, 'C07', 'legal', '¿Existe acceptance_source en cualquier tabla?',
         coalesce((select string_agg(table_name||'.'||column_name, ', ')
                     from information_schema.columns
                    where table_schema='public' and column_name='acceptance_source'), 'NO EXISTE'),
         'NO EXISTE (R-02 abierto)', 'INFO'
  union all
  -- C08
  select 8, 'C08', 'legal', '¿Existe document_type en cualquier tabla de recibos?',
         coalesce((select string_agg(table_name||'.'||column_name, ', ')
                     from information_schema.columns
                    where table_schema='public' and column_name in ('document_type','document_version')), 'NO EXISTE'),
         'NO EXISTE (R-01/R-02 abiertos)', 'INFO'
  union all
  -- C09
  select 9, 'C09', 'baja', '¿Existe algún rastro de baja de cuenta?',
         coalesce((select string_agg(table_name, ', ')
                     from information_schema.tables
                    where table_schema='public'
                      and (table_name like '%deletion%' or table_name like '%deleted%')), 'NINGUNO'),
         'NINGUNO (ACCOUNT_DELETION_BACKEND = MISSING)',
         case when exists (select 1 from information_schema.tables
                            where table_schema='public'
                              and (table_name like '%deletion%' or table_name like '%deleted%'))
              then 'DIFFERENT' else 'MATCH' end
  union all
  -- C10
  select 10, 'C10', 'foto', 'CHECK de estado en photo_reveal_requests',
         coalesce((select defs from reveal_state_check), 'SIN CHECK / SIN TABLA'),
         'pending / granted / rejected / revoked / invalidated / expired', 'INFO'
  union all
  -- C11
  select 11, 'C11', 'foto', 'CHECK de estado en profile_photo_versions',
         coalesce((select defs from versions_state_check), 'SIN CHECK / SIN TABLA'),
         'pending_upload / processing / ready / failed / retired', 'INFO'
  union all
  -- C12
  select 12, 'C12', 'foto', '¿Existe una función que borre objetos de Storage?',
         coalesce((select string_agg(p.proname, ', ')
                     from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                    where n.nspname='public'
                      and coalesce(p.prosrc,'') ~* '(storage\.(delete|remove)|remove_object)'), 'NINGUNA'),
         'NINGUNA (PHOTO_PHYSICAL_DELETION = MISSING)',
         case when exists (select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                            where n.nspname='public'
                              and coalesce(p.prosrc,'') ~* '(storage\.(delete|remove)|remove_object)')
              then 'DIFFERENT' else 'MATCH' end
  union all
  -- C13
  select 13, 'C13', 'foto', 'Políticas de Storage sobre storage.objects',
         coalesce((select defs from storage_pol), 'NINGUNA / SIN storage'),
         'original: INSERT+DELETE del dueño; blurred: NINGUNA', 'INFO'
  union all
  -- C14
  select 14, 'C14', 'foto', 'Columnas de storage.buckets',
         (select cols from storage_buckets), 'id, name, public, file_size_limit, allowed_mime_types', 'INFO'
  union all
  -- C15
  select 15, 'C15', 'seguridad', 'RLS en tablas del dominio legal/foto',
         coalesce((select defs from rls), 'NINGUNA'),
         'todas con RLS on y sin políticas (deny-all + RPC)', 'INFO'
  union all
  -- C16
  select 16, 'C16', 'seguridad', 'Políticas RLS en public (dominio medido)',
         coalesce((select defs from pub_pol), 'NINGUNA'),
         'deny-all: 0 políticas', 'INFO'
  union all
  -- C17
  select 17, 'C17', 'sesión', 'Columnas de identidad en profiles',
         coalesce((select cols from profiles_cols), 'SIN TABLA'),
         'access_restricted, age, show_age, avatar_url', 'INFO'
  union all
  -- C18
  select 18, 'C18', 'funciones', '¿Existen las 8 funciones núcleo?',
         coalesce((select core_names from fns), 'NINGUNA') || ' (' || (select core_fns::text from fns) || '/8)',
         '8/8 en QA', 'INFO'
  union all
  -- C19
  select 19, 'C19', 'notificaciones', '¿Cuántos de los 21 eventos canónicos acepta notification_emit?',
         (select found_txt from notif), '18 de 21 con el paquete R1 aplicado; 15 sin él', 'INFO'
  union all
  -- C20
  select 20, 'C20', 'notificaciones', '¿Qué eventos canónicos faltan?',
         (select missing from notif), 'los 3 support_ticket_* (gate de soporte)', 'INFO'
  union all
  -- C21
  select 21, 'C21', 'notificaciones', '¿Existe la función notification_emit?',
         (select presence from notif), 'PRESENTE', 'INFO'
) t
order by n;

rollback;

-- =====================================================================
-- NOTA · lo que este verificador NO puede decir
--
-- 1. Si el paquete de moderación "funciona": sus tablas no existen todavía.
-- 2. Si Production se ha tocado: no se conecta a Production.
-- 3. Si el texto de las políticas es correcto: sólo mide su forma.
-- 4. Si hay datos personales en las tablas medidas: no lee filas.
-- =====================================================================
