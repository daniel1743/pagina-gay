-- =============================================================================
-- V2 · MODERACIÓN / SUPERVISOR / STAFF — FIXTURE DE PRUEBA LOCAL R2
-- Archivo: V2_MODERATION_SUPERVISOR_STAFF_LOCAL_TEST_R2.sql
-- Clasificación: TEST_FIXTURE · LOCAL_ONLY · PREPARED_NOT_EXECUTED
--
-- Se ejecuta SÓLO contra el clúster desechable local. Termina en ROLLBACK.
-- Requiere, en este orden:
--   1. V2_MODERATION_SUPERVISOR_STAFF_LOCAL_HARNESS_R2.sql
--   2. V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R2.sql
--   3. V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_RPC_R2.sql
--
-- REGLA DEL GATE: nada de estados finales insertados a mano para esquivar las
-- RPC. Todo lo que se mide se produce llamando al sistema:
--   * las denuncias entran por el escritor REAL `safety_report`
--   * las sanciones entran por `moderation_apply_sanction`
--   * las medidas cautelares por `moderation_open_minor_review`
--   * los expedientes por `moderation_open_case_from_report` / `moderation_open_case`
-- Los únicos INSERT directos son los que el sistema no puede producir por sí
-- mismo (bootstrap del owner) o los que se declaran explícitamente como
-- desplazamiento de reloj (avanzar `ends_at` para probar el vencimiento).
-- =============================================================================
\set ON_ERROR_STOP on

begin;

create temp table qa_results (
  n serial, label text, expectation text, observed text, ok boolean
);

create temp table qa_ids (k text primary key, v uuid);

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
-- 0 · ACTORES
-- ─────────────────────────────────────────────────────────────────────────────
\set owner   '11111111-1111-1111-1111-111111111111'
\set admin   '22222222-2222-2222-2222-222222222222'
\set sup     '33333333-3333-3333-3333-333333333333'
\set modr    '44444444-4444-4444-4444-444444444444'
\set supp    '55555555-5555-5555-5555-555555555555'
\set author  '66666666-6666-6666-6666-666666666666'
\set other   '77777777-7777-7777-7777-777777777777'
\set rep     '88888888-8888-8888-8888-888888888888'
\set minor   '99999999-9999-9999-9999-999999999999'
\set banned  'aaaaaaaa-1111-1111-1111-111111111111'
\set minor2  'bbbbbbbb-1111-1111-1111-111111111111'

insert into public.profiles (id, username) values
  (:'owner','qa_owner'), (:'admin','qa_admin'), (:'sup','qa_sup'), (:'modr','qa_mod'),
  (:'supp','qa_support'), (:'author','qa_author'), (:'other','qa_other'),
  (:'rep','qa_reporter'), (:'minor','qa_minor'), (:'banned','qa_banned'),
  (:'minor2','qa_minor2');

-- bootstrap del owner: no existe RPC que conceda owner (D-MOD-01=B)
insert into public.staff_memberships (subject_profile_id, role, granted_by, reason_code)
values (:'owner', 'owner', null, 'bootstrap_qa');

select pg_temp.okj('A0a owner concede admin', :'owner',
  format('public.staff_grant_membership(%L::uuid,%L,%L)', :'admin','admin','seed'), '"role": "admin"');
select pg_temp.okj('A0b owner concede supervisor', :'owner',
  format('public.staff_grant_membership(%L::uuid,%L,%L)', :'sup','supervisor','seed'));
select pg_temp.okj('A0c owner concede moderator', :'owner',
  format('public.staff_grant_membership(%L::uuid,%L,%L)', :'modr','moderator','seed'));
select pg_temp.okj('A0d owner concede support', :'owner',
  format('public.staff_grant_membership(%L::uuid,%L,%L)', :'supp','support','seed'));

-- contenido real con autoría, para resolver el autor del target
insert into public.opin_posts (id, author_profile_id, body) values
  ('c0000000-0000-0000-0000-000000000001', :'author', 'opin del autor');
insert into public.opin_comments (id, post_id, author_profile_id, body) values
  ('c0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001',
   :'author', 'comentario del autor');
insert into public.private_messages (id, conversation_id, sender_profile_id, body) values
  ('c0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000001',
   :'author', 'mensaje del autor');

-- ═════════════════════════════════════════════════════════════════════════════
-- 1 · SAFETY.REPORT -> CASO (AMD-01)
--     Las denuncias entran por el escritor REAL, con su vocabulario real.
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.okj('A1 safety_report(profile) escritor real', :'rep',
  format('public.safety_report(%L,%L::uuid,%L,%L,%L)', 'profile', :'author', 'harassment',
         'fixture perfil', 'mut-profile-001'), '"status": "received"');

select pg_temp.okj('A2 safety_report(opin) escritor real', :'rep',
  format('public.safety_report(%L,%L::uuid,%L,%L,%L)', 'opin',
         'c0000000-0000-0000-0000-000000000001', 'hate', 'fixture opin', 'mut-opin-001'));

select pg_temp.okj('A3 safety_report(comment) escritor real', :'rep',
  format('public.safety_report(%L,%L::uuid,%L,%L,%L)', 'comment',
         'c0000000-0000-0000-0000-000000000002', 'spam', 'fixture comentario', 'mut-comment-001'));

select pg_temp.okj('A4 safety_report(message) escritor real', :'rep',
  format('public.safety_report(%L,%L::uuid,%L,%L,%L)', 'message',
         'c0000000-0000-0000-0000-000000000003', 'harassment', 'fixture mensaje', 'mut-message-001'));

select set_config('request.jwt.claim.sub', :'rep', false);
select id as r_profile from public.reports where client_mutation_id = 'mut-profile-001' \gset
select id as r_opin    from public.reports where client_mutation_id = 'mut-opin-001'    \gset
select id as r_comment from public.reports where client_mutation_id = 'mut-comment-001' \gset
select id as r_message from public.reports where client_mutation_id = 'mut-message-001' \gset

-- A5..A8 · la traducción al vocabulario del caso
select pg_temp.okj('A5 caso desde denuncia profile -> profile', :'modr',
  format('public.moderation_open_case_from_report(%L::uuid)', :'r_profile'),
  '"target_type": "profile"');
select pg_temp.okj('A6 caso desde denuncia opin -> opin_post', :'modr',
  format('public.moderation_open_case_from_report(%L::uuid)', :'r_opin'),
  '"target_type": "opin_post"');
select pg_temp.okj('A7 caso desde denuncia comment -> opin_comment', :'modr',
  format('public.moderation_open_case_from_report(%L::uuid)', :'r_comment'),
  '"target_type": "opin_comment"');
select pg_temp.okj('A8 caso desde denuncia message -> private_message', :'modr',
  format('public.moderation_open_case_from_report(%L::uuid)', :'r_message'),
  '"target_type": "private_message"');

-- A9 · ninguna violación del CHECK de target_type (el defecto original: 23514)
select pg_temp.okj('A9 0 casos con target_type fuera del CHECK', :'owner',
  $q$select count(*) from public.moderation_cases
      where target_type not in ('opin_post','opin_comment','historical_post','historical_comment',
                                'essence','essence_reply','profile','public_message','private_message')$q$,
  '0');

-- A10 · las 4 denuncias quedaron vinculadas
select pg_temp.okj('A10 0 denuncias sin caso', :'owner',
  'select count(*) from public.reports where case_id is null', '0');

select set_config('request.jwt.claim.sub', :'modr', false);
select case_id as c_profile from public.reports where id = :'r_profile' \gset
select case_id as c_opin    from public.reports where id = :'r_opin'    \gset
select case_id as c_comment from public.reports where id = :'r_comment' \gset
select case_id as c_message from public.reports where id = :'r_message' \gset

-- A11 · el autor se resuelve del objeto cuando el escritor no lo trae
select pg_temp.okj('A11a autor resuelto en caso de opin', :'owner',
  format('select target_author_profile_id from public.moderation_cases where id = %L::uuid', :'c_opin'),
  :'author');
select pg_temp.okj('A11b autor resuelto en caso de comentario', :'owner',
  format('select target_author_profile_id from public.moderation_cases where id = %L::uuid', :'c_comment'),
  :'author');
select pg_temp.okj('A11c autor resuelto en caso de mensaje', :'owner',
  format('select target_author_profile_id from public.moderation_cases where id = %L::uuid', :'c_message'),
  :'author');

-- A12 · reabrir la misma denuncia no duplica expediente
select pg_temp.fails('A12 reabrir denuncia ya vinculada', :'modr',
  format('public.moderation_open_case_from_report(%L::uuid)', :'r_profile'), 'REPORT_ALREADY_LINKED');

-- A13 · idempotencia del escritor real: mismo clientMutationId, misma fila
select pg_temp.okj('A13 safety_report idempotente (misma fila)', :'rep',
  format('public.safety_report(%L,%L::uuid,%L,%L,%L)', 'profile', :'author', 'harassment',
         'reintento', 'mut-profile-001'), '"id"');
select pg_temp.okj('A13b 1 sola fila para ese clientMutationId', :'owner',
  $q$select count(*) from public.reports where client_mutation_id = 'mut-profile-001'$q$, '1');

-- A14 · apertura SIN denuncia (AMD-10): indicio observado por staff
select pg_temp.okj('A14 abrir caso sin denuncia', :'modr',
  format('public.moderation_open_case(%L,%L::uuid,%L,%L)',
         'profile', :'other', 'staff_observation', 'harassment'),
  '"author_resolved": true');
select id as c_other from public.moderation_cases
 where target_id = :'other' and target_type = 'profile' \gset

-- A15 · un target_type inventado no entra
select pg_temp.fails('A15 target_type inventado', :'modr',
  format('public.moderation_open_case(%L,%L::uuid,%L,%L)',
         'historical_post_x', :'other', 'staff_observation', 'x'), 'TARGET_TYPE_INVALID');
select pg_temp.fails('A15b origen no permitido', :'modr',
  format('public.moderation_open_case(%L,%L::uuid,%L,%L)',
         'profile', :'other', 'user_report', 'x'), 'CASE_SOURCE_INVALID');

-- ═════════════════════════════════════════════════════════════════════════════
-- 2 · LA SANCIÓN TIENE EFECTO (AMD-02)
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.okj('B1 moderator restringe 7d (efecto real)', :'modr',
  format('public.moderation_apply_sanction(%L::uuid,%L::uuid,%L,%L,%s)',
         :'c_profile', :'author', 'restrict', 'harassment', '7'),
  '"access_restricted": true');
select pg_temp.okj('B2 is_eligible deja de ser true', :'owner',
  format('public.is_eligible(%L::uuid)', :'author'), 'false');
select pg_temp.okj('B3 estado canónico coherente', :'owner',
  format('select (public.moderation_access_state(%L::uuid))::text', :'author'),
  '"restricted": true');
select pg_temp.okj('B3b proyección == derivación', :'owner',
  format($q$select ((public.moderation_access_state(%L::uuid))->>'restricted')
                = ((public.moderation_access_state(%L::uuid))->>'projection')$q$, :'author', :'author'),
  'true');

select pg_temp.fails('B4 moderator no puede superar 7d', :'modr',
  format('public.moderation_apply_sanction(%L::uuid,%L::uuid,%L,%L,%s)',
         :'c_profile', :'author', 'restrict', 'harassment', '10'), 'SANCTION_LIMIT_EXCEEDED');
select pg_temp.fails('B5 moderator no puede suspender', :'modr',
  format('public.moderation_apply_sanction(%L::uuid,%L::uuid,%L,%L,%s)',
         :'c_other', :'other', 'suspend', 'harassment', '5'), 'FORBIDDEN');
select pg_temp.fails('B5b supervisor no puede suspender 40d', :'sup',
  format('public.moderation_apply_sanction(%L::uuid,%L::uuid,%L,%L,%s)',
         :'c_other', :'other', 'suspend', 'harassment', '40'), 'SANCTION_LIMIT_EXCEEDED');

select set_config('request.jwt.claim.sub', :'sup', false);
select (public.moderation_apply_sanction(:'c_other'::uuid, :'other'::uuid,
                                         'suspend', 'harassment', 10)->>'action_id') as act_s1 \gset
select pg_temp.okj('B6 supervisor suspende 10d (efecto real)', :'owner',
  format('public.is_eligible(%L::uuid)', :'other'), 'false');
select pg_temp.okj('B7 una fuente activa', :'owner',
  format($q$select count(*) from public.access_restriction_sources
              where profile_id = %L::uuid and active$q$, :'other'), '1');

-- B8 · tres sanciones de dos tipos sobre el mismo perfil
select set_config('request.jwt.claim.sub', :'modr', false);
select (public.moderation_apply_sanction(:'c_other'::uuid, :'other'::uuid, 'restrict', 'harassment', 3)->>'action_id') as act_restrict \gset
select set_config('request.jwt.claim.sub', :'sup', false);
select (public.moderation_apply_sanction(:'c_other'::uuid, :'other'::uuid, 'suspend', 'harassment', 20)->>'action_id') as act_suspend \gset
select pg_temp.okj('B8 tres fuentes activas', :'owner',
  format($q$select count(*) from public.access_restriction_sources
              where profile_id = %L::uuid and active$q$, :'other'), '3');

select pg_temp.okj('B9 revocar una fuente mantiene la restricción', :'sup',
  format('public.moderation_revoke_action(%L::uuid,%L,%L)', :'act_restrict', 'harassment', 'revision'),
  '"reversed_action_id"');
select pg_temp.okj('B9b sigue restringido', :'owner',
  format('public.is_eligible(%L::uuid)', :'other'), 'false');

-- B10 · revocar la suspensión de 20d NO levanta la de 10d (AMD-02b)
select pg_temp.okj('B10 revocar una suspensión', :'sup',
  format('public.moderation_revoke_action(%L::uuid,%L,%L)', :'act_suspend', 'harassment', 'revision'));
select pg_temp.okj('B10b la otra suspensión sigue vigente', :'owner',
  format($q$select count(*) from public.account_sanctions
              where profile_id = %L::uuid and type = 'suspend' and state = 'active'$q$, :'other'), '1');
select pg_temp.okj('B10c sigue restringido', :'owner',
  format('public.is_eligible(%L::uuid)', :'other'), 'false');

select pg_temp.okj('B10d revocar la última libera', :'sup',
  format('public.moderation_revoke_action(%L::uuid,%L,%L)', :'act_s1', 'harassment', 'revision'));
select pg_temp.okj('B10e vuelve a ser elegible', :'owner',
  format('public.is_eligible(%L::uuid)', :'other'), 'true');
select pg_temp.okj('B10f sin fuentes activas', :'owner',
  format($q$select count(*) from public.access_restriction_sources
              where profile_id = %L::uuid and active$q$, :'other'), '0');
select pg_temp.okj('B10g proyección en false', :'owner',
  format('select access_restricted from public.profiles where id = %L::uuid', :'other'), 'false');

-- B11 · vencimiento: se avanza el reloj de una sanción creada por la RPC
select set_config('request.jwt.claim.sub', :'modr', false);
select (public.moderation_apply_sanction(:'c_profile'::uuid, :'minor'::uuid, 'restrict', 'spam', 2)->>'sanction_id') as san_minor \gset
select set_config('request.jwt.claim.sub', :'owner', false);
select pg_temp.okj('B11 sanción vigente restringe', :'owner',
  format('public.is_eligible(%L::uuid)', :'minor'), 'false');

-- desplazamiento de reloj declarado: la sanción la creó la RPC; aquí sólo se
-- mueve la ventana al pasado respetando ends_at > starts_at
update public.account_sanctions
   set starts_at = now() - interval '3 days', ends_at = now() - interval '1 hour'
 where id = :'san_minor';
select pg_temp.okj('B12 el vencimiento transiciona el estado', :'owner',
  format('public.moderation_expire_due_sanctions(%L::uuid)', :'minor'), '1');
select pg_temp.okj('B12b estado expired', :'owner',
  format('select state from public.account_sanctions where id = %L::uuid', :'san_minor'), 'expired');
select pg_temp.okj('B13 EXPIRED_SANCTION deja de restringir', :'owner',
  format('public.is_eligible(%L::uuid)', :'minor'), 'true');
select pg_temp.okj('B13b la fuente queda inactiva', :'owner',
  format($q$select count(*) from public.access_restriction_sources
              where source_id = %L::uuid and active$q$, :'san_minor'), '0');

-- B14 · el ban no vence nunca
select set_config('request.jwt.claim.sub', :'sup', false);
select (public.moderation_apply_sanction(:'c_other'::uuid, :'banned'::uuid, 'ban', 'minor_safety')->>'sanction_id') as san_ban \gset
select set_config('request.jwt.claim.sub', :'owner', false);
select pg_temp.okj('B14 ban restringe', :'owner',
  format('public.is_eligible(%L::uuid)', :'banned'), 'false');
select pg_temp.okj('B14b el vencimiento no toca un ban', :'owner',
  format('public.moderation_expire_due_sanctions(%L::uuid)', :'banned'), '0');
select pg_temp.okj('B14c ban sigue activo', :'owner',
  format('select state from public.account_sanctions where id = %L::uuid', :'san_ban'), 'active');

-- B15 · la sanción avisa al afectado (una notificación, no dos)
select pg_temp.okj('B15 notificación de moderación emitida', :'owner',
  format($q$select count(*) from public.notifications
              where user_id = %L::uuid and type = 'moderation_decision'$q$, :'author'), '1');

-- ═════════════════════════════════════════════════════════════════════════════
-- 3 · SOSPECHA DE MENOR: CAUTELAR + REVISIÓN HUMANA (AMD-03/04)
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.okj('C1 moderator abre sospecha -> cautelar activa', :'modr',
  format('public.moderation_open_minor_review(%L::uuid,%L)', :'minor2', 'user_report'),
  '"restricted": true');
select pg_temp.okj('C2 is_eligible false durante la cautelar', :'owner',
  format('public.is_eligible(%L::uuid)', :'minor2'), 'false');
select pg_temp.fails('C3 no se puede duplicar la sospecha abierta', :'modr',
  format('public.moderation_open_minor_review(%L::uuid,%L)', :'minor2', 'user_report'),
  'MINOR_REVIEW_ALREADY_OPEN');
select pg_temp.fails('C4 nadie se sospecha a sí mismo', :'sup',
  format('public.moderation_open_minor_review(%L::uuid,%L)', :'sup', 'staff_observation'),
  'MINOR_REVIEW_SELF_FORBIDDEN');
select pg_temp.fails('C5 código de motivo inventado', :'modr',
  format('public.moderation_open_minor_review(%L::uuid,%L,%L::uuid,%L)',
         :'minor', 'user_report', null, 'MINOR_CONFIRMED'), 'MINOR_REASON_CODE_INVALID');

select id as rv_minor2 from public.minor_reviews where profile_id = :'minor2' \gset

select pg_temp.fails('C6 moderator no puede descartar (rango 3)', :'modr',
  format('public.moderation_dismiss_minor(%L::uuid)', :'rv_minor2'), 'FORBIDDEN');
select pg_temp.fails('C7 código de salida inventado', :'sup',
  format('public.moderation_dismiss_minor(%L::uuid,%L)', :'rv_minor2', 'MINOR_CONFIRMED'),
  'MINOR_OUTCOME_INVALID');

-- C8 · dos personas: quien abre no decide
select set_config('request.jwt.claim.sub', :'sup', false);
select (public.moderation_open_minor_review(:'minor'::uuid, 'staff_observation')->>'review_id') as rv_sup \gset
select pg_temp.fails('C8 quien abre no puede descartar', :'sup',
  format('public.moderation_dismiss_minor(%L::uuid)', :'rv_sup'),
  'MINOR_REVIEW_TWO_PEOPLE_REQUIRED');
select pg_temp.okj('C9 otra persona sí descarta', :'admin',
  format('public.moderation_dismiss_minor(%L::uuid)', :'rv_sup'), '"state": "dismissed"');
select pg_temp.okj('C9b liberado al descartar', :'owner',
  format('public.is_eligible(%L::uuid)', :'minor'), 'true');

select pg_temp.okj('C10 descarte de la primera sospecha', :'sup',
  format('public.moderation_dismiss_minor(%L::uuid)', :'rv_minor2'), '"state": "dismissed"');
select pg_temp.okj('C10b la cautelar queda liberada', :'owner',
  format($q$select count(*) from public.account_holds
              where profile_id = %L::uuid and state = 'active'$q$, :'minor2'), '0');

-- C11 · la acción irreversible NO existe todavía (D-LEG-05)
select pg_temp.okj('C11 no existe confirmación de menor', :'owner',
  $q$select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname like '%confirm_minor%'$q$, '0');

-- C12 · la revisión no guarda dato personal del menor (sin texto libre)
select pg_temp.okj('C12 minor_reviews sin texto libre', :'owner',
  $q$select count(*) from information_schema.columns
      where table_schema = 'public' and table_name = 'minor_reviews'
        and column_name not in ('id','profile_id','state','source','case_id','hold_id',
                                'opened_by','opened_at','reviewed_by','decided_at','outcome_code')$q$,
  '0');

-- ═════════════════════════════════════════════════════════════════════════════
-- 4 · LEGAL HOLD (AMD-05)
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.fails('D1 sólo owner pone legal hold', :'admin',
  format('public.moderation_set_legal_hold(%L::uuid,%L)', :'c_opin', 'held'), 'FORBIDDEN');
select pg_temp.okj('D2 owner pone legal hold', :'owner',
  format('public.moderation_set_legal_hold(%L::uuid,%L)', :'c_opin', 'held'), '"legal_hold": "held"');
select pg_temp.okj('D3 el hold es consultable por sujeto', :'owner',
  format('public.legal_hold_active(%L,%L::uuid)', 'case', :'c_opin'), 'true');
select pg_temp.fails('D4 con hold no se cierra el caso', :'sup',
  format('public.moderation_close_case(%L::uuid,%L)', :'c_opin', 'no_action'), 'LEGAL_HOLD_ACTIVE');
select pg_temp.okj('D5 owner libera', :'owner',
  format('public.moderation_set_legal_hold(%L::uuid,%L)', :'c_opin', 'released'), '"legal_hold": "released"');
select pg_temp.okj('D5b el hold ya no está activo', :'owner',
  format('public.legal_hold_active(%L,%L::uuid)', 'case', :'c_opin'), 'false');
select pg_temp.okj('D6 sin hold se puede cerrar', :'sup',
  format('public.moderation_close_case(%L::uuid,%L)', :'c_opin', 'no_action'), '"state": "closed"');

-- ═════════════════════════════════════════════════════════════════════════════
-- 5 · RETENCIÓN: CLASES DECLARADAS, PLAZOS NO INVENTADOS (AMD-06)
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.okj('E1 siete clases de retención', :'owner',
  'select count(*) from public.retention_classes', '7');
select pg_temp.okj('E2 sólo MODERATION tiene plazo aprobado', :'owner',
  $q$select count(*) from public.retention_classes where period_approved is not null$q$, '1');
select pg_temp.okj('E2b la que lo tiene es MODERATION', :'owner',
  $q$select code from public.retention_classes where period_approved is not null$q$,
  'R-CLASS-MODERATION');
select pg_temp.okj('E3 legal hold prevalece (precedence 1)', :'owner',
  $q$select precedence from public.retention_classes where code = 'R-CLASS-LEGAL_HOLD'$q$, '1');
select pg_temp.okj('E4 HISTORICAL absorbe ARCHIVE', :'owner',
  $q$select 'R-CLASS-ARCHIVE' = any (alias_codes) from public.retention_classes
      where code = 'R-CLASS-HISTORICAL'$q$, 'true');
select pg_temp.okj('E5 toda tabla de moderación declara su clase', :'owner',
  $q$select count(*) from (values
      ('moderation_cases'),('moderation_actions'),('account_sanctions'),
      ('moderation_appeals'),('moderation_audit'),('moderation_context_access'),
      ('staff_memberships'),('staff_alerts'),('access_restriction_sources'),
      ('moderation_access_prior'),('account_holds'),('minor_reviews'),('legal_holds'),
      ('archive_overlays'),('retention_classes')) t(nm)
      where coalesce(obj_description(to_regclass('public.' || nm), 'pg_class'), '')
            not like '%retention_class=%'$q$, '0');

-- ═════════════════════════════════════════════════════════════════════════════
-- 6 · TAXONOMÍA DE NOTIFICACIONES (AMD-12 · 18 de 21)
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.okj('F1 el paquete acepta report_status_changed', :'owner',
  format($q$public.notification_emit(%L::uuid,%L::uuid,'report_status_changed','report','t','b',
                                     '{"kind":"report"}')$q$, :'author', :'modr'));
select pg_temp.fails('F2 los support_ticket_* siguen fuera', :'owner',
  format($q$public.notification_emit(%L::uuid,%L::uuid,'support_ticket_created','system','t','b')$q$,
         :'author', :'modr'), 'NOTIFICATION_EVENT_NOT_ALLOWED');
select pg_temp.okj('F3 18 eventos canónicos aceptados', :'owner',
  $q$select count(*) from (values
      ('private_message'),('private_request_received'),('private_request_accepted'),
      ('private_request_rejected'),('opin_comment'),('opin_reply'),('opin_reaction'),
      ('essence_reply'),('essence_like'),('essence_repost'),('photo_reveal_request'),
      ('photo_reveal_granted'),('photo_reveal_rejected'),('album_access_changed'),
      ('system_notification'),('report_status_changed'),('moderation_decision'),
      ('moderation_appeal_result')) e(ev)
     where (select prosrc from pg_proc p join pg_namespace n on n.oid=p.pronamespace
             where n.nspname='public' and p.proname='notification_emit')
           like '%''' || e.ev || '''%'$q$, '18');

-- ═════════════════════════════════════════════════════════════════════════════
-- 7 · SUPERFICIE Y ACCESO
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.okj('G1 anon no puede ejecutar RPC de moderación', :'owner',
  $q$select has_function_privilege('anon',
       'public.moderation_open_case(text,uuid,text,text)', 'execute')$q$, 'false');
select pg_temp.okj('G2 authenticated no ejecuta funciones internas', :'owner',
  $q$select has_function_privilege('authenticated',
       'public.moderation_access_state(uuid)', 'execute')$q$, 'false');
select pg_temp.okj('G3 support no abre expediente', :'owner',
  $q$select has_function_privilege('authenticated',
       'public.moderation_open_case(text,uuid,text,text)', 'execute')$q$, 'true');
select pg_temp.fails('G3b support es rechazado por rango', :'supp',
  format('public.moderation_open_case(%L,%L::uuid,%L,%L)',
         'profile', :'other', 'staff_observation', 'x'), 'FORBIDDEN');
select pg_temp.okj('G4 RLS en todas las tablas del paquete', :'owner',
  $q$select count(*) from (values
      ('staff_memberships'),('moderation_cases'),('moderation_actions'),('account_sanctions'),
      ('moderation_appeals'),('moderation_audit'),('staff_alerts'),('archive_overlays'),
      ('moderation_context_access'),('access_restriction_sources'),('moderation_access_prior'),
      ('account_holds'),('minor_reviews'),('legal_holds'),('retention_classes')) t(nm)
     join pg_class c on c.oid = to_regclass('public.' || t.nm)
     where not c.relrowsecurity$q$, '0');

-- ═════════════════════════════════════════════════════════════════════════════
-- 8 · LA IDENTIDAD DEL DENUNCIANTE NO SE FILTRA
-- ═════════════════════════════════════════════════════════════════════════════
select set_config('request.jwt.claim.sub', :'modr', false);
insert into qa_results (label, expectation, observed, ok)
select 'H1 moderation_get_case no expone al denunciante',
       'no contiene el uuid del reporter',
       left(public.moderation_get_case(:'c_profile'::uuid)::text, 240),
       position(:'rep' in public.moderation_get_case(:'c_profile'::uuid)::text) = 0;
insert into qa_results (label, expectation, observed, ok)
select 'H2 la lista de cola no expone al denunciante',
       'no contiene el uuid del reporter',
       left(public.moderation_list_queue(50)::text, 240),
       position(:'rep' in public.moderation_list_queue(50)::text) = 0;

-- ═════════════════════════════════════════════════════════════════════════════
-- 9 · ARCHIVO: SOLAPA, NO BORRA
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.okj('I1 ocultar contenido crea overlay', :'sup',
  format('public.moderation_set_overlay(%L,%L::uuid,%L)',
         'opin_post', 'c0000000-0000-0000-0000-000000000001', 'archival_hidden'),
  'opin_post');
select pg_temp.okj('I2 el contenido sigue existiendo', :'owner',
  $q$select count(*) from public.opin_posts where id = 'c0000000-0000-0000-0000-000000000001'$q$,
  '1');

-- ═════════════════════════════════════════════════════════════════════════════
-- 10 · AUDITORÍA CON SUJETO EXPLÍCITO (AMD-07)
-- ═════════════════════════════════════════════════════════════════════════════
select pg_temp.okj('J1 la auditoría registra el sujeto del caso', :'owner',
  $q$select count(*) >= 1 from public.moderation_audit where subject_type = 'case'$q$, 'true');

-- ═════════════════════════════════════════════════════════════════════════════
\echo ''
\echo '================ RESULTADOS LOCAL_TEST_R2 ================'
select count(*) as total,
       count(*) filter (where ok) as pass,
       count(*) filter (where not ok) as fail
from qa_results;
\echo '--- fallos (si los hay) ---'
select n, label, expectation, observed from qa_results where not ok order by n;
\echo '--- detalle completo ---'
select n, case when ok then 'PASS' else 'FAIL' end as r, label, observed
from qa_results order by n;
\echo '=========================================================='

rollback;
