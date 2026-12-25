-- =============================================================================
-- V2 · MODERACIÓN / SUPERVISOR / STAFF — FIXTURE DE PRUEBA LOCAL
-- Archivo: V2_MODERATION_SUPERVISOR_STAFF_LOCAL_TEST_R1.sql
-- Clasificación: SUPERSEDED · TEST_FIXTURE · QA_ONLY · PREPARED_NOT_EXECUTED
--                Sustituido por V2_MODERATION_SUPERVISOR_STAFF_LOCAL_TEST_R2.sql
--                NO ejecutar: R2 es el paquete vigente. Se conserva sólo como historia.
-- Se ejecuta SÓLO contra el clúster desechable local (puerto 55432), dentro de
-- una transacción que termina en ROLLBACK: no deja residuo en ninguna base.
-- Requiere: sustrato + RPC aplicados.
-- =============================================================================
\set ON_ERROR_STOP on

begin;

create temp table qa_results (
  n serial, label text, expectation text, observed text, ok boolean
);

create function pg_temp.okj(p_label text, p_actor uuid, p_sql text, p_expect text default null)
returns jsonb language plpgsql as $t$
declare v_txt text;
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_actor::text, ''), false);
  execute format('select (%s)::text', p_sql) into v_txt;
  insert into qa_results (label, expectation, observed, ok)
  values (p_label, coalesce(p_expect, '(ok)'), left(v_txt, 240),
          p_expect is null or v_txt like '%' || p_expect || '%');
  return v_txt::jsonb;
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
    v_obs := sqlerrm;
  end;
  insert into qa_results (label, expectation, observed, ok)
  values (p_label, p_expect || '…', left(v_obs, 240), v_obs like p_expect || '%');
end $t$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 0 · FIXTURES
-- ─────────────────────────────────────────────────────────────────────────────
\set owner  '11111111-1111-1111-1111-111111111111'
\set admin  '22222222-2222-2222-2222-222222222222'
\set sup    '33333333-3333-3333-3333-333333333333'
\set modr   '44444444-4444-4444-4444-444444444444'
\set supp   '55555555-5555-5555-5555-555555555555'
\set author '66666666-6666-6666-6666-666666666666'
\set other  '77777777-7777-7777-7777-777777777777'
\set rep    '88888888-8888-8888-8888-888888888888'

insert into public.profiles (id, username) values
  (:'owner','qa_owner'), (:'admin','qa_admin'), (:'sup','qa_sup'),
  (:'modr','qa_mod'), (:'supp','qa_support'), (:'author','qa_author'), (:'other','qa_other'), (:'rep','qa_reporter')
on conflict (id) do nothing;

insert into public.reports (id, reporter_id, target_type, target_id, target_user_id, category, details)
values
  ('aaaaaaaa-0000-0000-0000-000000000001', :'rep', 'historical_post',
   'bbbbbbbb-0000-0000-0000-000000000001', :'author', 'harassment', 'fixture A'),
  ('aaaaaaaa-0000-0000-0000-000000000002', :'rep', 'opin_post',
   'bbbbbbbb-0000-0000-0000-000000000002', :'author', 'hate', 'fixture B'),
  ('aaaaaaaa-0000-0000-0000-000000000003', :'rep', 'opin_comment',
   'bbbbbbbb-0000-0000-0000-000000000003', :'author', 'spam', 'fixture C'),
  ('aaaaaaaa-0000-0000-0000-000000000004', :'rep', 'opin_post',
   'bbbbbbbb-0000-0000-0000-000000000004', :'modr', 'harassment', 'fixture conflicto');

-- bootstrap del owner: no existe RPC que conceda owner (D-MOD-01=B)
insert into public.staff_memberships (subject_profile_id, role, granted_by, reason_code)
values (:'owner', 'owner', null, 'bootstrap_qa');

-- ─────────────────────────────────────────────────────────────────────────────
-- 1 · AUTORIDAD: CONCESIÓN Y REVOCACIÓN
-- ─────────────────────────────────────────────────────────────────────────────
select pg_temp.okj('A1 owner concede admin', :'owner',
  format('public.staff_grant_membership(%L::uuid, %L, %L)', :'admin', 'admin', 'seed'), '"role": "admin"');

select pg_temp.okj('A2 owner concede supervisor', :'owner',
  format('public.staff_grant_membership(%L::uuid, %L, %L)', :'sup', 'supervisor', 'seed'));

select pg_temp.okj('A3 owner concede moderator', :'owner',
  format('public.staff_grant_membership(%L::uuid, %L, %L)', :'modr', 'moderator', 'seed'));

select pg_temp.okj('A4 owner concede support', :'owner',
  format('public.staff_grant_membership(%L::uuid, %L, %L)', :'supp', 'support', 'seed'));

select pg_temp.fails('A5 moderator no puede conceder', :'modr',
  format('public.staff_grant_membership(%L::uuid,%L,%L)', :'other', 'support', 'x'), 'FORBIDDEN');

select pg_temp.fails('A6 admin no puede conceder admin', :'admin',
  format('public.staff_grant_membership(%L::uuid,%L,%L)', :'other', 'admin', 'x'),
  'STAFF_GRANT_ABOVE_AUTHORITY');

select pg_temp.fails('A7 admin no puede conceder owner', :'admin',
  format('public.staff_grant_membership(%L::uuid,%L,%L)', :'other', 'owner', 'x'),
  'STAFF_OWNER_NOT_TRANSFERABLE');

select pg_temp.fails('A8 nadie se autoconcede', :'admin',
  format('public.staff_grant_membership(%L::uuid,%L,%L)', :'admin', 'supervisor', 'x'),
  'STAFF_SELF_GRANT_FORBIDDEN');

select pg_temp.fails('A9 owner no es revocable', :'owner',
  format('public.staff_revoke_membership(%L::uuid,%L)',
         (select id from public.staff_memberships where role = 'owner' and state = 'active'), 'x'),
  'STAFF_OWNER_NOT_REVOCABLE');

-- segundo owner imposible (índice único parcial)
do $t$
begin
  begin
    insert into public.staff_memberships (subject_profile_id, role, granted_by, reason_code)
    values ('77777777-7777-7777-7777-777777777777', 'owner', null, 'x');
    insert into qa_results (label, expectation, observed, ok)
    values ('A10 owner único', 'unique violation', 'NO_ERROR', false);
  exception when unique_violation then
    insert into qa_results (label, expectation, observed, ok)
    values ('A10 owner único', 'unique violation', 'unique_violation', true);
  end;
end $t$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2 · COLA Y EXPEDIENTE — CASO A
-- ─────────────────────────────────────────────────────────────────────────────
select pg_temp.fails('B1 support no abre expediente', :'supp',
  format('public.moderation_open_case_from_report(%L::uuid)',
         'aaaaaaaa-0000-0000-0000-000000000001'), 'FORBIDDEN');

select (pg_temp.okj('B2 moderator abre expediente A', :'modr',
  format('public.moderation_open_case_from_report(%L::uuid)',
         'aaaaaaaa-0000-0000-0000-000000000001'), '"reference": "MC-') ->> 'case_id') as case_a
\gset

select pg_temp.fails('B3 no se abren dos veces', :'modr',
  format('public.moderation_open_case_from_report(%L::uuid)',
         'aaaaaaaa-0000-0000-0000-000000000001'), 'REPORT_ALREADY_LINKED');

select pg_temp.fails('B4 no se decide sin triage', :'modr',
  format('public.moderation_decide(%L::uuid,%L,%L)', :'case_a', 'hide', 'x'), 'CASE_NOT_TRIAGED');

select pg_temp.okj('B5 moderator triage', :'modr',
  format('public.moderation_triage(%L::uuid,%L,true)', :'case_a', 'P1_HIGH'), '"state": "triaged"');

select pg_temp.fails('B6 no se triage dos veces', :'modr',
  format('public.moderation_triage(%L::uuid,%L,true)', :'case_a', 'P1_HIGH'), 'CASE_STATE_INVALID');

select pg_temp.okj('B7 moderator oculta contenido histórico', :'modr',
  format('public.moderation_decide(%L::uuid,%L,%L)', :'case_a', 'archival_hide', 'contra_normas'),
  '"appealable": true');

select pg_temp.fails('B8 no se decide dos veces', :'modr',
  format('public.moderation_decide(%L::uuid,%L,%L)', :'case_a', 'hide', 'x'), 'CASE_STATE_INVALID');

-- ─────────────────────────────────────────────────────────────────────────────
-- 3 · SANCIONES — ESCALÓN D-MOD-02=B
-- ─────────────────────────────────────────────────────────────────────────────
select pg_temp.okj('C1 moderator restringe 7 días', :'modr',
  format('public.moderation_apply_sanction(%L::uuid,%L::uuid,%L,%L,%s)',
         :'case_a', :'author', 'restrict', 'spam', 7), '"appealable": true');

select pg_temp.fails('C2 moderator no restringe 8 días', :'modr',
  format('public.moderation_apply_sanction(%L::uuid,%L::uuid,%L,%L,%s)',
         :'case_a', :'other', 'restrict', 'x', 8), 'SANCTION_LIMIT_EXCEEDED');

select pg_temp.fails('C3 moderator no suspende', :'modr',
  format('public.moderation_apply_sanction(%L::uuid,%L::uuid,%L,%L,%s)',
         :'case_a', :'other', 'suspend', 'x', 5), 'FORBIDDEN');

select pg_temp.fails('C4 supervisor no suspende 31 días', :'sup',
  format('public.moderation_apply_sanction(%L::uuid,%L::uuid,%L,%L,%s)',
         :'case_a', :'other', 'suspend', 'x', 31), 'SANCTION_LIMIT_EXCEEDED');

-- ─────────────────────────────────────────────────────────────────────────────
-- 4 · APELACIÓN — D-MOD-03=B
-- ─────────────────────────────────────────────────────────────────────────────
select (pg_temp.okj('D1 autor apela en plazo', :'author',
  format('public.moderation_create_appeal(%L::uuid,%L)',
    (select id from public.moderation_actions
      where case_id = :'case_a'::uuid and action = 'restrict' order by created_at desc limit 1),
    'no lo hice'), '"state": "received"') ->> 'appeal_id') as appeal_a
\gset

select pg_temp.fails('D2 apelación duplicada', :'author',
  format('public.moderation_create_appeal(%L::uuid,%L)',
    (select id from public.moderation_actions
      where case_id = :'case_a'::uuid and action = 'restrict' order by created_at desc limit 1),
    'otra'), 'APPEAL_ALREADY_EXISTS');

select pg_temp.fails('D3 tercero ajeno no apela', :'other',
  format('public.moderation_create_appeal(%L::uuid,%L)',
    (select id from public.moderation_actions
      where case_id = :'case_a'::uuid and action = 'restrict' order by created_at desc limit 1),
    'x'), 'APPEAL_NOT_A_PARTY');

select pg_temp.fails('D4 moderator no revisa apelaciones', :'modr',
  format('public.moderation_decide_appeal(%L::uuid,%L)', :'appeal_a', 'upheld'), 'FORBIDDEN');

select pg_temp.okj('D5 supervisor revierte la sanción', :'sup',
  format('public.moderation_decide_appeal(%L::uuid,%L,%L)', :'appeal_a', 'reversed', 'sin prueba'),
  '"outcome": "reversed"');

select pg_temp.fails('D6 apelación ya decidida', :'admin',
  format('public.moderation_decide_appeal(%L::uuid,%L)', :'appeal_a', 'upheld'), 'APPEAL_ALREADY_DECIDED');

-- acción retrocedida 20 días: fuera de plazo
insert into public.moderation_actions
  (case_id, actor_staff_id, actor_role, target_type, target_id, action, reason_code, created_at)
values (:'case_a', (select id from public.staff_memberships where role = 'moderator' and state = 'active'),
        'moderator', 'profile', :'author', 'warn', 'backdated', now() - interval '20 days');

select pg_temp.fails('D7 apelación fuera de los 14 días', :'author',
  format('public.moderation_create_appeal(%L::uuid,%L)',
    (select id from public.moderation_actions
      where case_id = :'case_a'::uuid and reason_code = 'backdated'), 'tarde'),
  'APPEAL_OUT_OF_WINDOW');

-- decisión del owner es final (no apelable)
select (pg_temp.okj('D8a moderator abre expediente C', :'modr',
  format('public.moderation_open_case_from_report(%L::uuid)',
         'aaaaaaaa-0000-0000-0000-000000000003')) ->> 'case_id') as case_c
\gset

select pg_temp.okj('D8b triage C', :'modr',
  format('public.moderation_triage(%L::uuid,%L,true)', :'case_c', 'P1_HIGH'));

select pg_temp.okj('D8 owner decide sin apelación posible', :'owner',
  format('public.moderation_apply_sanction(%L::uuid,%L::uuid,%L,%L,%s)',
         :'case_c', :'other', 'ban', 'legal_final', 'null'), '"appealable": false');

select pg_temp.fails('D9 decisión del owner no se apela', :'other',
  format('public.moderation_create_appeal(%L::uuid,%L)',
    (select id from public.moderation_actions
      where case_id = :'case_c'::uuid and action = 'ban' order by created_at desc limit 1),
    'x'), 'APPEAL_NOT_ALLOWED');

-- ─────────────────────────────────────────────────────────────────────────────
-- 5 · LEGAL HOLD — D-MOD-07=A (sólo owner)
-- ─────────────────────────────────────────────────────────────────────────────
select (pg_temp.okj('E1 moderator abre expediente B', :'modr',
  format('public.moderation_open_case_from_report(%L::uuid)',
         'aaaaaaaa-0000-0000-0000-000000000002')) ->> 'case_id') as case_b
\gset

select pg_temp.okj('E2 triage B', :'modr',
  format('public.moderation_triage(%L::uuid,%L,true)', :'case_b', 'P0_CRITICAL'));

select pg_temp.fails('E3 admin no pone legal hold', :'admin',
  format('public.moderation_set_legal_hold(%L::uuid,%L)', :'case_b', 'held'), 'FORBIDDEN');

select pg_temp.okj('E4 owner pone legal hold', :'owner',
  format('public.moderation_set_legal_hold(%L::uuid,%L)', :'case_b', 'held'), '"legal_hold": "held"');

select pg_temp.fails('E5 no se cierra con legal hold', :'sup',
  format('public.moderation_close_case(%L::uuid,%L)', :'case_b', 'no_action'), 'LEGAL_HOLD_ACTIVE');

select pg_temp.okj('E6 owner levanta el hold', :'owner',
  format('public.moderation_set_legal_hold(%L::uuid,%L)', :'case_b', 'released'));

select pg_temp.okj('E7 supervisor cierra', :'sup',
  format('public.moderation_close_case(%L::uuid,%L)', :'case_b', 'no_action'), '"state": "closed"');

-- ─────────────────────────────────────────────────────────────────────────────
-- 6 · OVERLAYS DE ARCHIVO
-- ─────────────────────────────────────────────────────────────────────────────
select pg_temp.okj('F1 moderator oculta post histórico', :'modr',
  format('public.moderation_set_overlay(%L,%L::uuid,%L,%L)',
         'historical_post', 'bbbbbbbb-0000-0000-0000-000000000003',
         'archival_hidden', 'open'), '"visibility": "archival_hidden"');

select pg_temp.fails('F2 moderator no restaura overlay', :'modr',
  format('public.moderation_set_overlay(%L,%L::uuid,%L,%L)',
         'historical_post', 'bbbbbbbb-0000-0000-0000-000000000003',
         'archived_visible', 'open'), 'FORBIDDEN');

select pg_temp.okj('F3 supervisor restaura overlay', :'sup',
  format('public.moderation_set_overlay(%L,%L::uuid,%L,%L)',
         'historical_post', 'bbbbbbbb-0000-0000-0000-000000000003',
         'archived_visible', 'open'), '"visibility": "archived_visible"');

-- ─────────────────────────────────────────────────────────────────────────────
-- 7 · CONTEXTO Y ORIGINALES
-- ─────────────────────────────────────────────────────────────────────────────
select pg_temp.okj('G1 moderator abre contexto redactado', :'modr',
  format('public.moderation_open_context(%L::uuid,%L)', :'case_c', 'review'), '"redacted": true');

select pg_temp.okj('G2 owner ve el contenido', :'owner',
  format('public.moderation_open_context(%L::uuid,%L)', :'case_c', 'review'), '"redacted": false');

select pg_temp.fails('G3 admin no amplía contexto', :'admin',
  format('public.moderation_expand_context(%L::uuid,%L,%L)', :'case_c', 'review', 'appeal'),
  'FORBIDDEN');

select pg_temp.okj('G4 owner amplía contexto', :'owner',
  format('public.moderation_expand_context(%L::uuid,%L,%L)', :'case_c', 'review', 'appeal'),
  '"redacted": false');

-- ─────────────────────────────────────────────────────────────────────────────
-- 8 · VISIBILIDAD: MEMBRESÍAS Y AUDITORÍA
-- ─────────────────────────────────────────────────────────────────────────────
select pg_temp.okj('H1 admin ve supervisor/moderator/support', :'admin',
  'public.staff_list_memberships(100)', '"role": "supervisor"');
do $t$
declare v_txt text;
begin
  perform set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
  v_txt := public.staff_list_memberships(100)::text;
  insert into qa_results (label, expectation, observed, ok)
  values ('H2 admin no ve al owner', 'sin owner',
          case when v_txt like '%"role": "owner"%' then 'FUGA' else 'limpio' end,
          v_txt not like '%"role": "owner"%');
end $t$;
select pg_temp.okj('H3 owner ve al owner', :'owner',
  'public.staff_list_memberships(100)', '"role": "owner"');
select pg_temp.okj('H4 supervisor lee auditoría acotada', :'sup',
  'public.moderation_list_audit(5)', '"action": ');
select pg_temp.fails('H4b support no lee auditoría', :'supp',
  'public.moderation_list_audit(10)', 'FORBIDDEN');
select pg_temp.okj('H5 admin lee auditoría', :'admin',
  'public.moderation_list_audit(5)', '"action"');

-- ─────────────────────────────────────────────────────────────────────────────
-- 9 · APPEND-ONLY
-- ─────────────────────────────────────────────────────────────────────────────
do $t$
begin
  begin
    update public.moderation_audit set action = 'tampered' where id = (select min(id) from public.moderation_audit);
    insert into qa_results values (default, 'I1 auditoría no se actualiza', 'AUDIT_APPEND_ONLY', 'NO_ERROR', false);
  exception when others then
    insert into qa_results (label, expectation, observed, ok)
    values ('I1 auditoría no se actualiza', 'AUDIT_APPEND_ONLY', sqlerrm, sqlerrm like 'AUDIT_APPEND_ONLY%');
  end;
  begin
    delete from public.moderation_audit where id = (select min(id) from public.moderation_audit);
    insert into qa_results values (default, 'I2 auditoría no se borra', 'AUDIT_APPEND_ONLY', 'NO_ERROR', false);
  exception when others then
    insert into qa_results (label, expectation, observed, ok)
    values ('I2 auditoría no se borra', 'AUDIT_APPEND_ONLY', sqlerrm, sqlerrm like 'AUDIT_APPEND_ONLY%');
  end;
  begin
    delete from public.moderation_actions where id = (select id from public.moderation_actions order by created_at limit 1);
    insert into qa_results values (default, 'I3 acciones no se borran', 'ACTION_APPEND_ONLY', 'NO_ERROR', false);
  exception when others then
    insert into qa_results (label, expectation, observed, ok)
    values ('I3 acciones no se borran', 'ACTION_APPEND_ONLY', sqlerrm, sqlerrm like 'ACTION_APPEND_ONLY%');
  end;
  begin
    update public.moderation_actions set action = 'allow'
      where id = (select id from public.moderation_actions order by created_at limit 1);
    insert into qa_results values (default, 'I4 acciones no se reescriben', 'ACTION_IMMUTABLE_FIELD', 'NO_ERROR', false);
  exception when others then
    insert into qa_results (label, expectation, observed, ok)
    values ('I4 acciones no se reescriben', 'ACTION_IMMUTABLE_FIELD', sqlerrm,
            sqlerrm like 'ACTION_IMMUTABLE_FIELD%');
  end;
end $t$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 10 · NOTIFICACIONES
-- ─────────────────────────────────────────────────────────────────────────────
do $t$
declare
  v_decision int; v_appeal int; v_bad text;
begin
  select count(*) into v_decision from public.notifications
   where user_id = '66666666-6666-6666-6666-666666666666'::uuid and type = 'moderation_decision';
  insert into qa_results (label, expectation, observed, ok)
  values ('J1 moderation_decision emitida', '>=2', v_decision::text, v_decision >= 2);

  select count(*) into v_appeal from public.notifications
   where user_id = '66666666-6666-6666-6666-666666666666'::uuid and type = 'moderation_appeal_result';
  insert into qa_results (label, expectation, observed, ok)
  values ('J2 moderation_appeal_result emitida', '=1', v_appeal::text, v_appeal = 1);

  begin
    perform public.notification_emit('66666666-6666-6666-6666-666666666666'::uuid, null,
      'moderation_unknown'::text, 'moderation', 'x', 'y');
    v_bad := 'NO_ERROR';
  exception when others then v_bad := sqlerrm;
  end;
  insert into qa_results (label, expectation, observed, ok)
  values ('J3 evento no canónico rechazado', 'NOTIFICATION_EVENT_NOT_ALLOWED', left(v_bad, 120),
          v_bad like 'NOTIFICATION_EVENT_NOT_ALLOWED%');

  select count(*) into v_decision from public.notifications
   where type = 'moderation_decision'
     and (body like '%qa_reporter%' or body like '%88888888%' or intent::text like '%88888888%');
  insert into qa_results (label, expectation, observed, ok)
  values ('J4 sin identidad del reportero', '=0', v_decision::text, v_decision = 0);
end $t$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 11 · IDENTIDAD DEL REPORTERO FUERA DE TODA RESPUESTA
-- ─────────────────────────────────────────────────────────────────────────────
do $t$
declare v_txt text; v_case uuid;
begin
  v_case := (select id from public.moderation_cases order by created_at limit 1);
  perform set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
  v_txt := public.moderation_get_case(v_case)::text;
  insert into qa_results (label, expectation, observed, ok)
  values ('K1 el expediente no expone reporter_id ni su perfil', 'sin reporter',
          case when v_txt like '%reporter%' or v_txt like '%88888888%' then 'FUGA' else 'limpio' end,
          v_txt not like '%reporter%' and v_txt not like '%88888888%');
end $t$;

do $t$
declare v_txt text;
begin
  perform set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
  v_txt := public.moderation_list_queue(50)::text;
  insert into qa_results (label, expectation, observed, ok)
  values ('K2 la cola no contiene reporter_id', 'sin reporter',
          case when v_txt like '%reporter%' then 'FUGA' else 'limpio' end,
          v_txt not like '%reporter%');
end $t$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 11.bis · CONFLICTO DE INTERÉS (MSS-I27), ESCALÓN DE AUDITORÍA Y CADUCIDAD
-- ─────────────────────────────────────────────────────────────────────────────
select (pg_temp.okj('M1a se abre el caso del propio moderator', :'modr',
  format('public.moderation_open_case_from_report(%L::uuid)',
         'aaaaaaaa-0000-0000-0000-000000000004')) ->> 'case_id') as case_d
\gset

select pg_temp.fails('M1b nadie modera un caso del que es autor', :'modr',
  format('public.moderation_triage(%L::uuid,%L,true)', :'case_d', 'P2_NORMAL'),
  'CONFLICT_OF_INTEREST');

select pg_temp.okj('M1c un supervisor sin conflicto sí puede', :'sup',
  format('public.moderation_triage(%L::uuid,%L,true)', :'case_d', 'P2_NORMAL'), '"state": "triaged"');

do $t$
declare v_txt text;
begin
  perform set_config('request.jwt.claim.sub', '44444444-4444-4444-4444-444444444444', false);
  v_txt := public.moderation_list_audit(200)::text;
  insert into qa_results (label, expectation, observed, ok)
  values ('M2 moderator sólo ve su propia auditoría', 'sin actor ajeno',
          case when v_txt like '%11111111%' or v_txt like '%22222222%' then 'FUGA' else 'limpio' end,
          v_txt not like '%11111111%' and v_txt not like '%22222222%');
end $t$;

select pg_temp.okj('M3a supervisor cierra el caso C', :'sup',
  format('public.moderation_close_case(%L::uuid,%L)', :'case_c', 'no_action'), '"state": "closed"');

insert into qa_results (label, expectation, observed, ok)
select 'M3 el contexto caduca al cerrar el caso', '0', count(*)::text, count(*) = 0
from public.moderation_context_access
where case_id = :'case_c'::uuid and (expires_at is null or expires_at > now());

-- ─────────────────────────────────────────────────────────────────────────────
-- 12 · ANON NO EJECUTA NADA
-- ─────────────────────────────────────────────────────────────────────────────
do $t$
declare v_err text;
begin
  set local role anon;
  begin
    perform public.moderation_list_queue(10);
    v_err := 'NO_ERROR';
  exception when others then v_err := sqlerrm;
  end;
  reset role;
  insert into qa_results (label, expectation, observed, ok)
  values ('L1 anon no ejecuta RPC', 'permission denied', left(v_err, 120),
          v_err like 'permission denied%');
end $t$;

-- ─────────────────────────────────────────────────────────────────────────────
-- RESULTADOS
-- ─────────────────────────────────────────────────────────────────────────────
\echo ''
\echo '================ RESULTADOS ================'
select n, ok, label, left(observed, 90) as observed from qa_results order by n;
\echo ''
select count(*) as total, count(*) filter (where ok) as pass,
       count(*) filter (where not ok) as fail
from qa_results;

rollback;
