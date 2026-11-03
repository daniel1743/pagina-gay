-- =============================================================================
-- V2 · VENCIMIENTO DE SANCIÓN Y is_eligible() — PRUEBA LOCAL
-- Archivo: V2_IS_ELIGIBLE_SANCTION_EXPIRATION_LOCAL_TEST_R1.sql
-- Clasificación: TEST_FIXTURE · LOCAL_ONLY · NUNCA EN QA NI EN PRODUCTION
--
-- QUÉ DEMUESTRA
--   FASE 1 · el DEFECTO real: una sanción cuyo `ends_at` ya pasó sigue
--            restringiendo porque nadie materializó el vencimiento.
--   FASE 2 · el patch candidato se aplica tal cual (sin editarlo).
--   FASE 3 · el defecto desaparece sin cron y sin que una lectura escriba.
--   FASE 4 · los negativos: lo que NO debe dejar de restringir.
--   FASE 5 · el patch es STABLE y funciona dentro de una transacción de sólo
--            lectura — que es el argumento por el que se rechaza la opción A.
--
-- REQUIERE, aplicados antes (en este orden, por el runner):
--   1. V2_MODERATION_SUPERVISOR_STAFF_LOCAL_HARNESS_R2.sql
--   2. V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R2.sql
--   3. V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_RPC_R2.sql
--   4. V2_P0_ART05_ONBOARDING_R1.sql   (onboarding REAL: completions + is_eligible)
--
-- POR QUÉ NO TERMINA EN ROLLBACK
--   El patch candidato trae su propio `begin; … commit;` y contiene DDL que debe
--   persistir entre la medición previa y la posterior. El aislamiento lo da el
--   clúster desechable completo, que se destruye al terminar. No se ejecuta
--   nunca fuera de ese clúster.
--
-- DESPLAZAMIENTO DE RELOJ (único estado fabricado, declarado)
--   El defecto sólo existe cuando pasa el tiempo sin que nadie escriba. No hay
--   forma de avanzar `now()` dentro de la misma base, así que para FASE 1 y 3 se
--   desactiva el trigger de sincronización mientras se mueve la ventana al
--   pasado. Eso reproduce EXACTAMENTE el estado real del defecto: fila con
--   `state='active'`, `ends_at` vencido, fuente todavía activa y proyección
--   todavía `true`. Cualquier otra forma (insertar el estado final) esquivaría
--   justamente lo que se quiere medir.
-- =============================================================================
\set ON_ERROR_STOP on

-- ─────────────────────────────────────────────────────────────────────────────
-- 0 · MEDIDORES
-- ─────────────────────────────────────────────────────────────────────────────
create temp table qa_measure (
  phase text, label text, observed text
);
create temp table qa_results (
  n serial, label text, expectation text, observed text, ok boolean
);

create function pg_temp.m(p_phase text, p_label text, p_actor uuid, p_sql text)
returns text language plpgsql as $t$
declare v_txt text;
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_actor::text, ''), false);
  execute format('select (%s)::text', p_sql) into v_txt;
  insert into qa_measure values (p_phase, p_label, left(v_txt, 200));
  return v_txt;
end $t$;

create function pg_temp.okj(p_label text, p_actor uuid, p_sql text, p_expect text default null)
returns text language plpgsql as $t$
declare v_txt text;
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_actor::text, ''), false);
  execute format('select (%s)::text', p_sql) into v_txt;
  insert into qa_results (label, expectation, observed, ok)
  values (p_label, coalesce(p_expect, '(sin expectativa)'), left(v_txt, 240),
          p_expect is null or v_txt like '%' || p_expect || '%');
  return v_txt;
end $t$;

create function pg_temp.fails(p_label text, p_actor uuid, p_sql text, p_expect text)
returns void language plpgsql as $t$
declare v_obs text;
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_actor::text, ''), false);
  begin
    execute format('select (%s)::text', p_sql);
    v_obs := 'NO_ERROR';
  exception when others then
    v_obs := sqlstate || ' ' || sqlerrm;
  end;
  insert into qa_results (label, expectation, observed, ok)
  values (p_label, p_expect || '…', left(v_obs, 240), v_obs like '%' || p_expect || '%');
end $t$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 1 · ACTORES Y PERFILES ELEGIBLES DE VERDAD
--     La elegibilidad se produce llamando a las RPC reales de onboarding, no
--     escribiendo `is_eligible` a mano.
-- ─────────────────────────────────────────────────────────────────────────────
\set owner   '11111111-1111-1111-1111-111111111111'
\set sup     '33333333-3333-3333-3333-333333333333'
\set u_live  'c0000001-0000-0000-0000-000000000001'
\set u_exp   'c0000001-0000-0000-0000-000000000002'
\set u_ban   'c0000001-0000-0000-0000-000000000003'
\set u_leg   'c0000001-0000-0000-0000-000000000004'
\set u_prior 'c0000001-0000-0000-0000-000000000005'

insert into public.profiles (id, username, display_name, is_guest, access_restricted) values
  (:'owner',  'qa_owner',  'QA Owner',  false, false),
  (:'sup',    'qa_sup',    'QA Sup',    false, false),
  (:'u_live', 'qa_live',   'QA Live',   false, false),
  (:'u_exp',  'qa_exp',    'QA Exp',    false, false),
  (:'u_ban',  'qa_ban',    'QA Ban',    false, false),
  (:'u_leg',  'qa_legacy', 'QA Legacy', false, true),
  (:'u_prior','qa_prior',  'QA Prior',  false, true)
on conflict (id) do nothing;

insert into auth.users (id, email, email_confirmed_at) values
  (:'owner',  'qa_owner@local',  now()),
  (:'sup',    'qa_sup@local',    now()),
  (:'u_live', 'qa_live@local',   now()),
  (:'u_exp',  'qa_exp@local',    now()),
  (:'u_ban',  'qa_ban@local',    now()),
  (:'u_leg',  'qa_leg@local',    now()),
  (:'u_prior','qa_prior@local',  now())
on conflict (id) do nothing;

-- bootstrap del owner: no existe RPC que conceda owner (D-MOD-01=B)
insert into public.staff_memberships (subject_profile_id, role, granted_by, reason_code)
select :'owner'::uuid, 'owner', null, 'bootstrap_qa'
 where not exists (select 1 from public.staff_memberships where subject_profile_id = :'owner'::uuid);

select set_config('request.jwt.claim.sub', :'owner', false);
select public.staff_grant_membership(:'sup'::uuid, 'supervisor', 'seed');

-- Pipeline de foto: fuera del alcance de esta prueba. Se declara la fila
-- `ready` porque el onboarding la exige; no se está verificando ese paso.
insert into public.profile_photo_versions (profile_id, state) values
  (:'u_live','ready'), (:'u_exp','ready'), (:'u_ban','ready'),
  (:'u_leg','ready'), (:'u_prior','ready');

-- Onboarding real, por sus propias RPC.
select set_config('request.jwt.claim.sub', :'u_live', false);
select public.onboarding_accept_policy_age(public.current_policy_version(),
         public.current_age_rule_version(), true, 'mut-live-001');
select public.onboarding_complete(
  (select id from public.profile_photo_versions where profile_id = :'u_live' and state='ready' limit 1),
  'mut-live-002');

select set_config('request.jwt.claim.sub', :'u_exp', false);
select public.onboarding_accept_policy_age(public.current_policy_version(),
         public.current_age_rule_version(), true, 'mut-exp-001');
select public.onboarding_complete(
  (select id from public.profile_photo_versions where profile_id = :'u_exp' and state='ready' limit 1),
  'mut-exp-002');

select set_config('request.jwt.claim.sub', :'u_ban', false);
select public.onboarding_accept_policy_age(public.current_policy_version(),
         public.current_age_rule_version(), true, 'mut-ban-001');
select public.onboarding_complete(
  (select id from public.profile_photo_versions where profile_id = :'u_ban' and state='ready' limit 1),
  'mut-ban-002');

-- Punto de partida: los tres perfiles limpios son elegibles ANTES de que
-- exista ninguna sanción. Si esto no es `true`, el resto de la prueba no mide
-- nada.
select pg_temp.m('F0','elegible antes de cualquier sanción', :'u_live',
  format('public.is_eligible(%L::uuid)', :'u_live'));
select pg_temp.m('F0','elegible antes de cualquier sanción', :'u_exp',
  format('public.is_eligible(%L::uuid)', :'u_exp'));

-- ─────────────────────────────────────────────────────────────────────────────
-- 2 · EXPEDIENTES Y SANCIONES (por la RPC real)
-- ─────────────────────────────────────────────────────────────────────────────
select set_config('request.jwt.claim.sub', :'sup', false);
select (public.moderation_open_case('profile', :'u_live'::uuid, 'staff_observation', 'harassment')->>'case_id') as c_live \gset
select (public.moderation_open_case('profile', :'u_exp'::uuid,  'staff_observation', 'harassment')->>'case_id') as c_exp  \gset
select (public.moderation_open_case('profile', :'u_ban'::uuid,  'staff_observation', 'minor_safety')->>'case_id') as c_ban \gset
select (public.moderation_open_case('profile', :'u_prior'::uuid,'staff_observation', 'harassment')->>'case_id') as c_prior \gset

select set_config('request.jwt.claim.sub', :'sup', false);
select (public.moderation_apply_sanction(:'c_live'::uuid, :'u_live'::uuid, 'suspend', 'harassment', 10)->>'sanction_id') as s_live \gset
select (public.moderation_apply_sanction(:'c_exp'::uuid,  :'u_exp'::uuid,  'suspend', 'harassment', 10)->>'sanction_id') as s_exp  \gset
select (public.moderation_apply_sanction(:'c_ban'::uuid,  :'u_ban'::uuid,  'ban',     'minor_safety')->>'sanction_id') as s_ban  \gset
select (public.moderation_apply_sanction(:'c_prior'::uuid,:'u_prior'::uuid,'restrict','harassment', 5)->>'sanction_id') as s_prior \gset

-- los action_id hacen falta para revocar por la RPC real
select id as a_live  from public.moderation_actions where target_id = :'u_live'  order by created_at desc limit 1 \gset
select id as a_prior from public.moderation_actions where target_id = :'u_prior' order by created_at desc limit 1 \gset

-- ═════════════════════════════════════════════════════════════════════════════
-- FASE 1 · EL DEFECTO, MEDIDO ANTES DEL PATCH
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.m('F1','suspensión viva restringe', :'u_live',
  format('public.is_eligible(%L::uuid)', :'u_live'));
select pg_temp.m('F1','ban restringe', :'u_ban',
  format('public.is_eligible(%L::uuid)', :'u_ban'));
select pg_temp.m('F1','restricción heredada restringe', :'u_leg',
  format('public.is_eligible(%L::uuid)', :'u_leg'));

-- Paso del tiempo SIN escritura: se mueve la ventana al pasado con el trigger
-- de sincronización desactivado (ver cabecera).
alter table public.account_sanctions disable trigger account_sanctions_source_sync;
update public.account_sanctions
   set starts_at = now() - interval '3 days',
       ends_at   = now() - interval '1 hour'
 where id = :'s_exp';
alter table public.account_sanctions enable trigger account_sanctions_source_sync;

select pg_temp.m('F1','DEFECTO · sanción vencida por reloj', :'u_exp',
  format('public.is_eligible(%L::uuid)', :'u_exp'));
select pg_temp.m('F1','DEFECTO · proyección todavía true', :'u_exp',
  format('select access_restricted from public.profiles where id = %L::uuid', :'u_exp'));
select pg_temp.m('F1','DEFECTO · estado almacenado sigue active', :'u_exp',
  format('select state from public.account_sanctions where id = %L::uuid', :'s_exp'));
select pg_temp.m('F1','DEFECTO · fuente todavía activa', :'u_exp',
  format('select count(*) from public.access_restriction_sources where source_id = %L::uuid and active', :'s_exp'));

-- ═════════════════════════════════════════════════════════════════════════════
-- FASE 2 · EL PATCH CANDIDATO, TAL CUAL
-- ═════════════════════════════════════════════════════════════════════════════
\echo '··· aplicando V2_IS_ELIGIBLE_SANCTION_EXPIRATION_PATCH_CANDIDATE_R1.sql'
\i V2_IS_ELIGIBLE_SANCTION_EXPIRATION_PATCH_CANDIDATE_R1.sql

-- ═════════════════════════════════════════════════════════════════════════════
-- FASE 3 · EL MISMO ESTADO, AHORA SIN CRON Y SIN ESCRITURA
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.okj('C1 sanción vencida deja de restringir (sin cron)', :'u_exp',
  format('public.is_eligible(%L::uuid)', :'u_exp'), 'true');
select pg_temp.okj('C2 la sanción VIVA sigue restringiendo', :'u_live',
  format('public.is_eligible(%L::uuid)', :'u_live'), 'false');
select pg_temp.okj('C3 el ban sigue restringiendo', :'u_ban',
  format('public.is_eligible(%L::uuid)', :'u_ban'), 'false');
select pg_temp.okj('C4 la proyección converge sin tocar la fila vencida', :'owner',
  format($q$select (public.moderation_refresh_access(%L::uuid))::text$q$, :'u_exp'), 'false');
select pg_temp.okj('C5 y entonces la columna dice la verdad', :'owner',
  format('select access_restricted from public.profiles where id = %L::uuid', :'u_exp'), 'false');
select pg_temp.okj('C6 is_eligible y proyección coinciden', :'owner',
  format($q$select (public.is_eligible(%L::uuid) = (not (select access_restricted from public.profiles where id = %L::uuid)))::text$q$,
         :'u_exp', :'u_exp'), 'true');

-- ─────────────────────────────────────────────────────────────────────────────
-- 4 · UNA LECTURA NO ESCRIBE
-- ─────────────────────────────────────────────────────────────────────────────
select pg_temp.okj('C7 leer no materializa el estado almacenado', :'u_exp',
  format('select state from public.account_sanctions where id = %L::uuid', :'s_exp'), 'active');
select pg_temp.okj('C8 la materialización sigue disponible para mantenimiento', :'owner',
  format('select (public.moderation_expire_due_sanctions(%L::uuid))::text', :'u_exp'), '1');
select pg_temp.okj('C9 y entonces el estado almacenado converge', :'u_exp',
  format('select state from public.account_sanctions where id = %L::uuid', :'s_exp'), 'expired');

-- ═════════════════════════════════════════════════════════════════════════════
-- 5 · NEGATIVOS — lo que NO puede dejar de restringir
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.okj('N1 restricción sin procedencia de fuentes (heredada)', :'u_leg',
  format('public.is_eligible(%L::uuid)', :'u_leg'), 'false');
select pg_temp.okj('N2 perfil inexistente se lee restringido', :'owner',
  format('select (public.moderation_effective_restriction(gen_random_uuid()))::text', :'owner'), 'true');
select pg_temp.okj('N3 uuid nulo se lee restringido', :'owner',
  format('select (public.moderation_effective_restriction(null))::text', :'owner'), 'true');
select pg_temp.okj('N4 la restricción previa sobrevive a la sanción', :'u_prior',
  format('public.is_eligible(%L::uuid)', :'u_prior'), 'false');

-- N5 · revocar la sanción de un perfil que YA venía restringido no lo
--      rehabilita: la restricción heredada se conserva vía moderation_access_prior
select pg_temp.okj('N5 el perfil con restricción previa sigue restringido', :'owner',
  format($q$select (public.moderation_effective_restriction(%L::uuid))::text$q$, :'u_prior'), 'true');
select pg_temp.okj('N5b y sigue sin ser elegible', :'u_prior',
  format('public.is_eligible(%L::uuid)', :'u_prior'), 'false');

-- N6 · revocar la sanción de un perfil limpio SÍ lo rehabilita, por la RPC real
select set_config('request.jwt.claim.sub', :'owner', false);
select pg_temp.okj('N6 revocar devuelve la elegibilidad al perfil limpio', :'owner',
  format('public.moderation_revoke_action(%L::uuid,%L,%L)', :'a_live', 'qa_reversal', 'prueba local'),
  'reversed_action_id');
select pg_temp.okj('N6b tras revocar la fuente viva desaparece', :'owner',
  format('select count(*) from public.access_restriction_sources where profile_id = %L::uuid and active', :'u_live'),
  '0');
select pg_temp.okj('N6c y la persona vuelve a ser elegible', :'u_live',
  format('select (public.moderation_effective_restriction(%L::uuid))::text', :'u_live'), 'false');
select pg_temp.okj('N6d la proyección se ha movido con ella', :'owner',
  format('select access_restricted from public.profiles where id = %L::uuid', :'u_live'), 'false');

-- N7 · revocar la del perfil con restricción previa: la fuente se va, la
--      restricción heredada se queda
select pg_temp.okj('N7 revocar en el perfil restringido de origen', :'owner',
  format('public.moderation_revoke_action(%L::uuid,%L,%L)', :'a_prior', 'qa_reversal', 'prueba local'),
  'reversed_action_id');
select pg_temp.okj('N7b ninguna fuente viva', :'owner',
  format('select count(*) from public.access_restriction_sources where profile_id = %L::uuid and active', :'u_prior'),
  '0');
select pg_temp.okj('N7c la restricción heredada NO se levanta', :'owner',
  format('select (public.moderation_effective_restriction(%L::uuid))::text', :'u_prior'), 'true');
select pg_temp.okj('N7d y la proyección lo refleja', :'owner',
  format('select access_restricted from public.profiles where id = %L::uuid', :'u_prior'), 'true');

-- ═════════════════════════════════════════════════════════════════════════════
-- 6 · STABLE Y SÓLO LECTURA (el argumento contra la opción A)
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.okj('S1 is_eligible sigue siendo STABLE', :'owner',
  $q$select p.provolatile::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname='public' and p.proname='is_eligible' limit 1$q$, 's');
select pg_temp.okj('S2 el predicado es STABLE', :'owner',
  $q$select p.provolatile::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname='public' and p.proname='moderation_effective_restriction' limit 1$q$, 's');

begin transaction read only;
select pg_temp.okj('S3 funciona en una transacción de SÓLO LECTURA', :'u_exp',
  format('public.is_eligible(%L::uuid)', :'u_exp'), 'true');
commit;

select pg_temp.okj('S4 ninguna función del patch borrada', :'owner',
  $q$select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname='public' and p.proname in
        ('is_eligible','moderation_refresh_access','moderation_expire_due_sanctions',
         'moderation_effective_restriction','eligibility_access_restricted')$q$, '5');

-- ═════════════════════════════════════════════════════════════════════════════
-- RESULTADO
-- ═════════════════════════════════════════════════════════════════════════════
\echo ''
\echo '========== FASE 1 · MEDICIÓN DEL DEFECTO (pre-patch) =========='
select phase, label, observed from qa_measure order by 1, 2;

\echo ''
\echo '========== ASSERTIONS (post-patch) =========='
select count(*) as total,
       count(*) filter (where ok) as pass,
       count(*) filter (where not ok) as fail
  from qa_results;

\echo ''
select n, case when ok then 'PASS' else 'FAIL' end as verdict, label, observed
  from qa_results order by n;
