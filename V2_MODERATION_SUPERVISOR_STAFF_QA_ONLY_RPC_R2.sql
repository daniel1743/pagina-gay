-- =============================================================================
-- V2 · MODERACIÓN / SUPERVISOR / STAFF — CAPA RPC
-- Archivo: V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_RPC_R2.sql
-- Clasificación: QA_ONLY · PREPARED_NOT_EXECUTED · SUPERSEDES R1 (que queda SUPERSEDED)
-- Enmiendas: AMD-01, AMD-02, AMD-03, AMD-04, AMD-10
-- Requiere haber aplicado V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R1.sql
-- Reglas: D-MOD-01=B, 02=B, 03=B, 04=B, 05=A (P0), 06=B, 07=A (P0)
-- Todas las funciones son SECURITY DEFINER con search_path fijado y sin acceso
-- a public.reports en su salida: la identidad del reportero nunca se devuelve.
-- =============================================================================
begin;

do $pre$
begin
  if to_regclass('public.staff_memberships') is null then
    raise exception 'ABORT_PRECHECK: aplicar primero el sustrato';
  end if;
end $pre$;

-- ─────────────────────────────────────────────────────────────────────────────
-- A · IDENTIDAD Y MEMBRESÍAS
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.staff_me()
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $fn$
declare
  v_m public.staff_memberships;
begin
  if auth.uid() is null then
    raise exception 'FORBIDDEN: sin identidad' using errcode = '42501';
  end if;
  select * into v_m from public.staff_memberships m
   where m.subject_profile_id = auth.uid() and m.state = 'active'
   order by public.staff_rank(m.role) desc limit 1;
  if v_m.id is null then
    return jsonb_build_object('is_staff', false, 'role', null, 'rank', 0, 'capabilities', '[]'::jsonb);
  end if;
  return jsonb_build_object(
    'is_staff', true,
    'membership_id', v_m.id,
    'role', v_m.role,
    'rank', public.staff_rank(v_m.role),
    'scopes', to_jsonb(v_m.scopes),
    'capabilities', to_jsonb(array(
      select c from unnest(array[
        'moderation.queue.read','moderation.case.read','moderation.triage',
        'moderation.decide.content','moderation.decide.restrict','moderation.decide.suspend',
        'moderation.decide.ban','moderation.restore','moderation.escalate',
        'moderation.appeal.create','moderation.appeal.review','moderation.overlay.hide',
        'moderation.overlay.restore','moderation.legal_hold','moderation.context.expand',
        'staff.membership.read','staff.membership.grant','staff.membership.revoke',
        'moderation.audit.read','moderation.original.read'
      ]) c
      where case
        when c in ('moderation.queue.read','moderation.case.read','moderation.triage',
                   'moderation.decide.content','moderation.overlay.hide')
          then public.staff_rank(v_m.role) >= 2
        when c in ('moderation.decide.restrict')
          then public.staff_rank(v_m.role) >= 2
        when c in ('moderation.restore','moderation.escalate','moderation.overlay.restore',
                   'moderation.appeal.review','moderation.decide.suspend','moderation.decide.ban')
          then public.staff_rank(v_m.role) >= 3
        when c in ('staff.membership.read','staff.membership.grant','staff.membership.revoke',
                   'moderation.audit.read')
          then public.staff_rank(v_m.role) >= 4
        when c in ('moderation.legal_hold','moderation.context.expand','moderation.original.read')
          then public.staff_rank(v_m.role) >= 5
        else false end)));
end $fn$;

create or replace function public.staff_list_memberships(p_limit integer default 100)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(2);
  v_max   integer;
begin
  -- owner ve todo; admin ve supervisor/moderator/support; supervisor ve moderator/support
  v_max := case public.staff_rank(v_actor.role) when 5 then 5 when 4 then 3 when 3 then 2 else 0 end;
  if v_max = 0 then
    raise exception 'FORBIDDEN: no puede listar membresías' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(row_to_json(t)::jsonb order by t.rank desc, t.granted_at)
    from (
      select m.id, m.subject_profile_id, m.role, public.staff_rank(m.role) as rank,
             m.scopes, m.state, m.granted_by, m.granted_at, m.revoked_at, m.reason_code
      from public.staff_memberships m
      where public.staff_rank(m.role) <= v_max
      order by m.granted_at desc
      limit greatest(1, least(coalesce(p_limit, 100), 500))
    ) t), '[]'::jsonb);
end $fn$;

create or replace function public.staff_grant_membership(
  p_subject_profile_id uuid, p_role text, p_reason_code text, p_scopes text[] default '{}'
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships;
  v_rank  integer;
  v_id    uuid;
begin
  v_rank := public.staff_rank(p_role);
  if v_rank = 0 then
    raise exception 'ROLE_UNKNOWN: %', p_role using errcode = '22023';
  end if;
  if p_role = 'owner' then
    raise exception 'STAFF_OWNER_NOT_TRANSFERABLE: owner único (D-MOD-01=B)' using errcode = '42501';
  end if;
  if p_subject_profile_id is null or not exists (select 1 from public.profiles p where p.id = p_subject_profile_id) then
    raise exception 'SUBJECT_NOT_FOUND' using errcode = '23503';
  end if;
  if p_reason_code is null or btrim(p_reason_code) = '' then
    raise exception 'REASON_REQUIRED' using errcode = '22023';
  end if;
  v_actor := public.staff_membership_of(4);            -- admin u owner conceden
  if p_subject_profile_id = auth.uid() then
    raise exception 'STAFF_SELF_GRANT_FORBIDDEN' using errcode = '42501';
  end if;
  if v_rank >= public.staff_rank(v_actor.role) then     -- nadie concede su propio escalón
    raise exception 'STAFF_GRANT_ABOVE_AUTHORITY: % no puede conceder %', v_actor.role, p_role
      using errcode = '42501';
  end if;
  insert into public.staff_memberships (subject_profile_id, role, scopes, granted_by, reason_code)
  values (p_subject_profile_id, p_role, coalesce(p_scopes, '{}'), auth.uid(), p_reason_code)
  returning id into v_id;
  perform public.mod_audit(auth.uid(), v_actor.role, 'staff.grant', 'staff_membership', v_id,
    null, jsonb_build_object('subject', p_subject_profile_id, 'role', p_role), p_reason_code);
  return jsonb_build_object('membership_id', v_id, 'role', p_role);
end $fn$;

create or replace function public.staff_revoke_membership(
  p_membership_id uuid, p_reason_code text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships;
  v_t     public.staff_memberships;
begin
  v_actor := public.staff_membership_of(4);
  select * into v_t from public.staff_memberships where id = p_membership_id and state = 'active';
  if v_t.id is null then
    raise exception 'MEMBERSHIP_NOT_FOUND_OR_INACTIVE' using errcode = 'P0002';
  end if;
  if v_t.role = 'owner' then
    raise exception 'STAFF_OWNER_NOT_REVOCABLE' using errcode = '42501';
  end if;
  if v_t.subject_profile_id = auth.uid() then
    raise exception 'STAFF_SELF_REVOKE_FORBIDDEN' using errcode = '42501';
  end if;
  if public.staff_rank(v_t.role) >= public.staff_rank(v_actor.role) then
    raise exception 'STAFF_REVOKE_ABOVE_AUTHORITY' using errcode = '42501';
  end if;
  update public.staff_memberships
     set state = 'revoked', revoked_at = now(), revoked_by = auth.uid(), version = version + 1
   where id = p_membership_id;
  perform public.mod_audit(auth.uid(), v_actor.role, 'staff.revoke', 'staff_membership', p_membership_id,
    jsonb_build_object('state', 'active'), jsonb_build_object('state', 'revoked'), p_reason_code);
  return jsonb_build_object('membership_id', p_membership_id, 'state', 'revoked');
end $fn$;

create or replace function public.moderation_assert_no_conflict(p_case_id uuid)
returns void language plpgsql stable security definer set search_path = public, pg_temp as $fn$
begin
  -- MSS-I27: nadie modera un caso del que es reportero o autor del contenido.
  -- La comprobación no devuelve ninguna identidad: sólo bloquea.
  if exists (select 1 from public.reports r
              where r.case_id = p_case_id and r.reporter_id = auth.uid()) then
    raise exception 'CONFLICT_OF_INTEREST: es el reportero del caso' using errcode = '42501';
  end if;
  if exists (select 1 from public.moderation_cases c
              where c.id = p_case_id and c.target_author_profile_id = auth.uid()) then
    raise exception 'CONFLICT_OF_INTEREST: es el autor del contenido' using errcode = '42501';
  end if;
end $fn$;

-- ─────────────────────────────────────────────────────────────────────────────
-- A2 · TRADUCCIÓN DENUNCIA -> CASO (AMD-01)
-- ─────────────────────────────────────────────────────────────────────────────
-- Vocabulario del escritor real (safety_report): profile|opin|comment|message
-- Vocabulario del caso: nine target types. Sólo 'profile' coincide, así que la
-- traducción es explícita y vive en un único sitio. Nunca un cast literal.
create or replace function public.moderation_case_target_type(p_report_type text)
returns text language sql immutable as $f$
  select case p_report_type
           when 'profile' then 'profile'
           when 'opin'    then 'opin_post'
           when 'comment' then 'opin_comment'
           when 'message' then 'private_message'   -- se precisa en message_target_type
           else null
         end;
$f$;

-- Un 'message' denunciado puede ser privado o de sala. Se resuelve mirando el
-- objeto, no el texto de la denuncia; si no hay tabla, el defecto es privado.
create or replace function public.moderation_message_target_type(p_target_id uuid)
returns text language plpgsql stable security definer set search_path = public, pg_temp as $f$
begin
  if to_regclass('public.private_messages') is not null then
    begin
      if exists (select 1 from public.private_messages m where m.id = p_target_id) then
        return 'private_message';
      end if;
    exception when others then null;
    end;
  end if;
  if to_regclass('public.public_messages') is not null then
    begin
      if exists (select 1 from public.public_messages m where m.id = p_target_id) then
        return 'public_message';
      end if;
    exception when others then null;
    end;
  end if;
  return 'private_message';
end $f$;

-- Autor del objeto denunciado, cuando la denuncia no lo trae. Devuelve NULL sin
-- lanzar si el objeto ya no existe: el caso debe poder abrirse igualmente.
create or replace function public.moderation_target_author(p_target_type text, p_target_id uuid)
returns uuid language plpgsql stable security definer set search_path = public, pg_temp as $f$
declare v_tbl text; v_col text; v_uid uuid;
begin
  if p_target_type = 'profile' then
    return p_target_id;
  end if;
  select t.tbl, t.col into v_tbl, v_col
    from (values
      ('opin_post','opin_posts','author_profile_id'),
      ('opin_comment','opin_comments','author_profile_id'),
      ('historical_post','historical_posts','author_profile_id'),
      ('historical_comment','historical_comments','author_profile_id'),
      ('essence','essences','author_profile_id'),
      ('essence_reply','essence_replies','author_profile_id'),
      ('private_message','private_messages','sender_profile_id'),
      ('public_message','public_messages','sender_profile_id')
    ) t(tt, tbl, col)
   where t.tt = p_target_type;
  if v_tbl is null or to_regclass('public.' || v_tbl) is null then
    return null;
  end if;
  begin
    execute format('select %I from public.%I where id = $1', v_col, v_tbl)
      into v_uid using p_target_id;
  exception when others then
    return null;
  end;
  return v_uid;
end $f$;

-- ─────────────────────────────────────────────────────────────────────────────
-- B · COLA Y EXPEDIENTE
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.moderation_open_case_from_report(p_report_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor  public.staff_memberships := public.staff_membership_of(2);
  v_rep    public.reports;
  v_target text;
  v_author uuid;
  v_id     uuid;
  v_ref    text;
begin
  select * into v_rep from public.reports where id = p_report_id;
  if v_rep.id is null then
    raise exception 'REPORT_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_rep.case_id is not null then
    raise exception 'REPORT_ALREADY_LINKED' using errcode = '23505';
  end if;

  -- AMD-01: traducción explícita, nunca cast literal
  v_target := public.moderation_case_target_type(v_rep.target_type);
  if v_target is null then
    raise exception 'REPORT_TARGET_TYPE_UNMAPPED: %', v_rep.target_type using errcode = '22023';
  end if;
  if v_target in ('private_message','public_message') then
    v_target := public.moderation_message_target_type(v_rep.target_id);
  end if;

  -- AMD-01: el autor se resuelve del objeto cuando el escritor no lo trae
  v_author := coalesce(v_rep.target_user_id,
                       public.moderation_target_author(v_target, v_rep.target_id));

  v_ref := 'MC-' || to_char(now(), 'YYYYMMDD') || '-' ||
           substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);

  insert into public.moderation_cases
    (reference, target_type, target_id, target_author_profile_id, target_is_historical)
  values (v_ref, v_target, v_rep.target_id, v_author,
          v_target in ('historical_post','historical_comment'))
  returning id into v_id;

  update public.reports set case_id = v_id, status = 'reviewing' where id = p_report_id;

  perform public.mod_audit(auth.uid(), v_actor.role, 'case.open', 'moderation_case', v_id,
    null, jsonb_build_object('report_target_type', v_rep.target_type,
                             'case_target_type', v_target,
                             'author_resolved', v_author is not null),
    'report_received');

  return jsonb_build_object('case_id', v_id, 'reference', v_ref,
                            'target_type', v_target,
                            'author_resolved', v_author is not null);
end $fn$;

create or replace function public.moderation_list_queue(p_limit integer default 50)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(2);
begin
  return coalesce((
    select jsonb_agg(row_to_json(t)::jsonb)
    from (
      select c.id, c.reference, c.target_type, c.target_is_historical, c.state, c.priority,
             c.escalation_level, c.legal_hold, c.created_at, c.closed_at
      from public.moderation_cases c
      where c.state <> 'closed'
      order by case c.priority when 'P0_CRITICAL' then 0 when 'P1_HIGH' then 1
                              when 'P2_NORMAL' then 2 else 3 end, c.created_at
      limit greatest(1, least(coalesce(p_limit, 50), 200))
    ) t), '[]'::jsonb);
end $fn$;

create or replace function public.moderation_get_case(p_case_id uuid)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(2);
  v_case  public.moderation_cases;
begin
  select * into v_case from public.moderation_cases where id = p_case_id;
  if v_case.id is null then
    raise exception 'CASE_NOT_FOUND' using errcode = 'P0002';
  end if;
  return jsonb_build_object(
    'case', jsonb_build_object(
      'id', v_case.id, 'reference', v_case.reference, 'target_type', v_case.target_type,
      'target_id', v_case.target_id, 'target_author_profile_id', v_case.target_author_profile_id,
      'target_is_historical', v_case.target_is_historical, 'state', v_case.state,
      'priority', v_case.priority, 'escalation_level', v_case.escalation_level,
      'legal_hold', v_case.legal_hold, 'closure_reason', v_case.closure_reason,
      'created_at', v_case.created_at, 'closed_at', v_case.closed_at),
    'actions', coalesce((
      select jsonb_agg(row_to_json(a)::jsonb order by a.created_at)
      from (select id, action, actor_role, reason_code, state, reversible, appealable,
                   before_state, after_state, created_at
            from public.moderation_actions where case_id = p_case_id) a), '[]'::jsonb),
    'sanctions', coalesce((
      select jsonb_agg(row_to_json(s)::jsonb order by s.created_at)
      from (select id, profile_id, type, state, starts_at, ends_at, reason_code, created_at
            from public.account_sanctions where case_id = p_case_id) s), '[]'::jsonb),
    'appeals', coalesce((
      select jsonb_agg(row_to_json(ap)::jsonb order by ap.created_at)
      from (select id, action_id, appellant_profile_id, state, outcome, deadline_at,
                   decided_at, created_at
            from public.moderation_appeals where case_id = p_case_id) ap), '[]'::jsonb),
    'context_opened', exists (
      select 1 from public.moderation_context_access x
      where x.case_id = p_case_id and x.actor_staff_id = v_actor.id
        and (x.expires_at is null or x.expires_at > now())));
end $fn$;

create or replace function public.moderation_triage(
  p_case_id uuid, p_priority text default 'P2_NORMAL', p_assign_self boolean default true
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(2);
  v_case  public.moderation_cases;
begin
  if p_priority not in ('P0_CRITICAL','P1_HIGH','P2_NORMAL','P3_LOW') then
    raise exception 'PRIORITY_INVALID' using errcode = '22023';
  end if;
  perform public.moderation_assert_no_conflict(p_case_id);
  select * into v_case from public.moderation_cases where id = p_case_id for update;
  if v_case.id is null then
    raise exception 'CASE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_case.state <> 'received' then
    raise exception 'CASE_STATE_INVALID: % (se esperaba received)', v_case.state using errcode = '22023';
  end if;
  update public.moderation_cases
     set state = 'triaged', priority = p_priority,
         assignee_staff_id = case when p_assign_self then v_actor.id else null end
   where id = p_case_id;
  perform public.mod_audit(auth.uid(), v_actor.role, 'case.triage', 'moderation_case', p_case_id,
    jsonb_build_object('state', v_case.state, 'priority', v_case.priority),
    jsonb_build_object('state', 'triaged', 'priority', p_priority), null);
  if p_assign_self then
    insert into public.staff_alerts (case_id, recipient_staff_id, kind, body)
    values (p_case_id, v_actor.id, 'assigned',
            jsonb_build_object('case_reference', v_case.reference, 'priority', p_priority));
  end if;
  return jsonb_build_object('case_id', p_case_id, 'state', 'triaged', 'priority', p_priority);
end $fn$;

create or replace function public.moderation_open_context(p_case_id uuid, p_reason_code text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(2);
  v_case  public.moderation_cases;
begin
  select * into v_case from public.moderation_cases where id = p_case_id;
  if v_case.id is null then
    raise exception 'CASE_NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.moderation_context_access (case_id, actor_staff_id, kind, reason_code, expires_at)
  values (p_case_id, v_actor.id, 'open', p_reason_code, now() + interval '4 hours');
  perform public.mod_audit(auth.uid(), v_actor.role, 'context.open', 'moderation_case', p_case_id,
    null, jsonb_build_object('target_is_historical', v_case.target_is_historical), p_reason_code);
  -- El contenido sólo se devuelve al owner; el resto recibe la referencia redactada.
  if public.staff_rank(v_actor.role) >= 5 then
    return jsonb_build_object('redacted', false, 'target_type', v_case.target_type,
                              'target_id', v_case.target_id);
  end if;
  return jsonb_build_object('redacted', true, 'reason', 'CONTENT_REDACTED_BELOW_OWNER');
end $fn$;

create or replace function public.moderation_expand_context(
  p_case_id uuid, p_reason_code text, p_ground text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(5);  -- sólo owner (D-MOD-07=A)
  v_case  public.moderation_cases;
begin
  if p_ground not in ('appeal','active_investigation','security_review') then
    raise exception 'GROUND_INVALID' using errcode = '22023';
  end if;
  select * into v_case from public.moderation_cases where id = p_case_id;
  if v_case.id is null then
    raise exception 'CASE_NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.moderation_context_access (case_id, actor_staff_id, kind, reason_code, ground, expires_at)
  values (p_case_id, v_actor.id, 'reopen', p_reason_code, p_ground, now() + interval '24 hours');
  perform public.mod_audit(auth.uid(), v_actor.role, 'context.expand', 'moderation_case', p_case_id,
    null, jsonb_build_object('ground', p_ground, 'target_is_historical', v_case.target_is_historical),
    p_reason_code);
  return jsonb_build_object('redacted', false, 'ground', p_ground, 'target_type', v_case.target_type,
                            'target_id', v_case.target_id,
                            'expires_at', (now() + interval '24 hours'));
end $fn$;

-- ─────────────────────────────────────────────────────────────────────────────
-- C · DECISIÓN
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.moderation_decide(
  p_case_id uuid, p_action text, p_reason_code text, p_reason_text text default null
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships;
  v_case  public.moderation_cases;
  v_id    uuid;
  v_appealable boolean;
  v_min   integer;
begin
  if p_action not in ('allow','block_publication','redirect','hide','remove','close_discussion','warn','no_action','archival_hide') then
    raise exception 'ACTION_NOT_PERMITTED_HERE: %', p_action using errcode = '22023';
  end if;
  if p_reason_code is null or btrim(p_reason_code) = '' then
    raise exception 'REASON_REQUIRED' using errcode = '22023';
  end if;
  v_min := 2;                                        -- moderator+ para todo lo de esta función
  v_actor := public.staff_membership_of(v_min);
  perform public.moderation_assert_no_conflict(p_case_id);
  select * into v_case from public.moderation_cases where id = p_case_id for update;
  if v_case.id is null then
    raise exception 'CASE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_case.state in ('actioned','appealed','closed') then
    raise exception 'CASE_STATE_INVALID: % ya tiene decisión', v_case.state using errcode = '22023';
  end if;
  if v_case.state = 'received' then
    raise exception 'CASE_NOT_TRIAGED' using errcode = '22023';
  end if;
  v_appealable := public.staff_rank(v_actor.role) < 5;   -- decisión del owner es final
  insert into public.moderation_actions
    (case_id, actor_staff_id, actor_role, target_type, target_id, action,
     reason_code, reason_text, appealable, before_state, after_state)
  values (p_case_id, v_actor.id, v_actor.role, v_case.target_type, v_case.target_id, p_action,
          p_reason_code, p_reason_text, v_appealable,
          jsonb_build_object('case_state', v_case.state), jsonb_build_object('case_state', 'actioned'))
  returning id into v_id;
  update public.moderation_cases
     set state = 'actioned', assignee_staff_id = coalesce(assignee_staff_id, v_actor.id)
   where id = p_case_id;
  perform public.mod_audit(auth.uid(), v_actor.role, 'case.decide', 'moderation_action', v_id,
    null, jsonb_build_object('action', p_action), p_reason_code);
  if v_case.target_author_profile_id is not null then
    perform public.notification_emit(
      v_case.target_author_profile_id, auth.uid(), 'moderation_decision', 'moderation',
      'Decisión de moderación',
      case p_action
        when 'allow' then 'Tu contenido se ha revisado y se mantiene publicado.'
        when 'block_publication' then 'Tu contenido no se ha publicado.'
        when 'hide' then 'Tu contenido se ha ocultado.'
        when 'remove' then 'Tu contenido se ha retirado.'
        when 'close_discussion' then 'Se ha cerrado la conversación de tu contenido.'
        when 'warn' then 'Has recibido un aviso por este contenido.'
        else 'Se ha revisado tu contenido.'
      end,
      jsonb_build_object('kind', 'moderation', 'case_reference', v_case.reference, 'action', p_action),
      'moderation_case', p_case_id,
      'moderation_decision:' || v_id::text);
  end if;
  if p_action = 'archival_hide' then
    insert into public.archive_overlays (target_type, target_id, visibility, reason_action_id)
    values (v_case.target_type, v_case.target_id, 'archival_hidden', v_id)
    on conflict (target_type, target_id)
    do update set visibility = 'archival_hidden', reason_action_id = excluded.reason_action_id,
                  updated_at = now();
  end if;
  return jsonb_build_object('action_id', v_id, 'case_id', p_case_id, 'state', 'actioned',
                            'appealable', v_appealable);
end $fn$;

create or replace function public.moderation_apply_sanction(
  p_case_id uuid, p_profile_id uuid, p_type text, p_reason_code text,
  p_days integer default null, p_reason_text text default null
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships;
  v_case  public.moderation_cases;
  v_rank  integer;
  v_min   integer;
  v_ends  timestamptz;
  v_aid   uuid;
  v_sid   uuid;
begin
  if p_type not in ('restrict','suspend','ban') then
    raise exception 'SANCTION_TYPE_INVALID' using errcode = '22023';
  end if;
  v_min := case p_type when 'restrict' then 2 else 3 end;   -- suspend/ban supervisor+
  v_actor := public.staff_membership_of(v_min);
  v_rank  := public.staff_rank(v_actor.role);
  -- escalón de duración (D-MOD-02=B)
  if p_type = 'restrict' then
    if v_rank < 3 and (p_days is null or p_days < 1 or p_days > 7) then
      raise exception 'SANCTION_LIMIT_EXCEEDED: moderator restrict ≤ 7 días' using errcode = '42501';
    end if;
    if v_rank >= 3 and (p_days is null or p_days < 1) then
      raise exception 'SANCTION_DAYS_REQUIRED' using errcode = '22023';
    end if;
  elsif p_type = 'suspend' then
    if v_rank = 3 and (p_days is null or p_days < 1 or p_days > 30) then
      raise exception 'SANCTION_LIMIT_EXCEEDED: supervisor suspend ≤ 30 días' using errcode = '42501';
    end if;
    if v_rank >= 4 and (p_days is null or p_days < 1) then
      raise exception 'SANCTION_DAYS_REQUIRED' using errcode = '22023';
    end if;
  end if;
  perform public.moderation_assert_no_conflict(p_case_id);
  select * into v_case from public.moderation_cases where id = p_case_id for update;
  if v_case.id is null then
    raise exception 'CASE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_case.state in ('appealed','closed') then
    raise exception 'CASE_STATE_INVALID: %', v_case.state using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_profile_id) then
    raise exception 'PROFILE_NOT_FOUND' using errcode = '23503';
  end if;
  v_ends := case when p_type = 'ban' then null else now() + make_interval(days => p_days) end;

  insert into public.account_sanctions
    (profile_id, case_id, type, reason_code, reason_text, starts_at, ends_at, imposed_by)
  values (p_profile_id, p_case_id, p_type, p_reason_code, p_reason_text, now(), v_ends, v_actor.id)
  returning id into v_sid;

  insert into public.moderation_actions
    (case_id, actor_staff_id, actor_role, target_type, target_id, action,
     reason_code, reason_text, appealable, after_state)
  values (p_case_id, v_actor.id, v_actor.role, 'profile', p_profile_id, p_type,
          p_reason_code, p_reason_text, v_rank < 5,
          jsonb_build_object('sanction_id', v_sid, 'ends_at', v_ends))
  returning id into v_aid;

  update public.moderation_cases
     set state = 'actioned', assignee_staff_id = coalesce(assignee_staff_id, v_actor.id)
   where id = p_case_id;
  perform public.mod_audit(auth.uid(), v_actor.role, 'sanction.apply', 'account_sanction', v_sid,
    null, jsonb_build_object('type', p_type, 'days', p_days, 'ends_at', v_ends), p_reason_code);

  perform public.notification_emit(
    p_profile_id, auth.uid(), 'moderation_decision', 'moderation',
    case p_type when 'restrict' then 'Tu cuenta tiene una restricción'
                when 'suspend' then 'Tu cuenta está suspendida'
                else 'Tu cuenta ha sido baneada' end,
    'Consulta el detalle en Ayuda y soporte.',
    jsonb_build_object('kind', 'moderation', 'sanction_type', p_type,
                       'case_reference', v_case.reference, 'ends_at', v_ends),
    'moderation_case', p_case_id,
    'moderation_decision:' || v_aid::text);

  return jsonb_build_object('sanction_id', v_sid, 'action_id', v_aid,
                            'type', p_type, 'ends_at', v_ends, 'appealable', v_rank < 5,
                            'access_restricted',
                            (select p.access_restricted from public.profiles p where p.id = p_profile_id));
end $fn$;

create or replace function public.moderation_revoke_action(
  p_action_id uuid, p_reason_code text, p_reason_text text default null
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships;
  v_a     public.moderation_actions;
  v_new   uuid;
  v_min   integer;
begin
  v_actor := public.staff_membership_of(3);            -- restaurar exige supervisor+
  select * into v_a from public.moderation_actions where id = p_action_id for update;
  if v_a.id is null then
    raise exception 'ACTION_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_a.state <> 'applied' then
    raise exception 'ACTION_STATE_INVALID: %', v_a.state using errcode = '22023';
  end if;
  if not v_a.reversible then
    raise exception 'ACTION_NOT_REVERSIBLE' using errcode = '22023';
  end if;
  insert into public.moderation_actions
    (case_id, actor_staff_id, actor_role, target_type, target_id, action,
     reason_code, reason_text, appealable, before_state, after_state)
  values (v_a.case_id, v_actor.id, v_actor.role, v_a.target_type, v_a.target_id, 'restore',
          p_reason_code, p_reason_text, false,
          jsonb_build_object('action_id', v_a.id, 'state', v_a.state),
          jsonb_build_object('action_id', v_a.id, 'state', 'reversed'))
  returning id into v_new;
  update public.moderation_actions
     set state = 'reversed', reversed_by_action_id = v_new
   where id = p_action_id;
  -- AMD-02b: exactamente la sanción que creó esta acción. `after_state.sanction_id`
  -- es la referencia; sin ella (acciones anteriores al paquete) se cae a R1.
  update public.account_sanctions
     set state = 'revoked', revoked_by = v_actor.id, revoked_at = now()
   where state = 'active'
     and (
       ((v_a.after_state ->> 'sanction_id') is not null
         and id = (v_a.after_state ->> 'sanction_id')::uuid)
       or ((v_a.after_state ->> 'sanction_id') is null
           and case_id = v_a.case_id and profile_id = v_a.target_id
           and type = v_a.action)
     );
  if v_a.action = 'archival_hide' then
    update public.archive_overlays
       set visibility = 'archived_visible', updated_at = now()
     where target_type = v_a.target_type and target_id = v_a.target_id;
  end if;
  perform public.mod_audit(auth.uid(), v_actor.role, 'action.revoke', 'moderation_action', p_action_id,
    jsonb_build_object('state', 'applied'), jsonb_build_object('state', 'reversed', 'reversal', v_new),
    p_reason_code);
  return jsonb_build_object('reversal_action_id', v_new, 'reversed_action_id', p_action_id);
end $fn$;

create or replace function public.moderation_escalate(
  p_case_id uuid, p_level text, p_reason_code text default 'escalation'
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(2);
  v_case  public.moderation_cases;
begin
  if p_level not in ('supervisor','owner') then
    raise exception 'ESCALATION_LEVEL_INVALID' using errcode = '22023';
  end if;
  select * into v_case from public.moderation_cases where id = p_case_id for update;
  if v_case.id is null then
    raise exception 'CASE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_case.state = 'closed' then
    raise exception 'CASE_STATE_INVALID: closed' using errcode = '22023';
  end if;
  update public.moderation_cases set escalation_level = p_level where id = p_case_id;
  perform public.mod_audit(auth.uid(), v_actor.role, 'case.escalate', 'moderation_case', p_case_id,
    jsonb_build_object('escalation_level', v_case.escalation_level),
    jsonb_build_object('escalation_level', p_level), p_reason_code);
  insert into public.staff_alerts (case_id, recipient_role, kind, body)
  values (p_case_id, p_level, 'escalated',
          jsonb_build_object('case_reference', v_case.reference, 'from', v_actor.role));
  return jsonb_build_object('case_id', p_case_id, 'escalation_level', p_level);
end $fn$;

create or replace function public.moderation_set_legal_hold(
  p_case_id uuid, p_state text, p_reason_code text default 'legal'
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(5);   -- sólo owner (D-MOD-07=A)
  v_case  public.moderation_cases;
begin
  if p_state not in ('none','held','released') then
    raise exception 'LEGAL_HOLD_STATE_INVALID' using errcode = '22023';
  end if;
  select * into v_case from public.moderation_cases where id = p_case_id for update;
  if v_case.id is null then
    raise exception 'CASE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_case.legal_hold = 'held' and p_state = 'none' then
    raise exception 'LEGAL_HOLD_RELEASE_REQUIRED: usar released' using errcode = '22023';
  end if;
  update public.moderation_cases set legal_hold = p_state where id = p_case_id;
  perform public.mod_audit(auth.uid(), v_actor.role, 'legal_hold.set', 'moderation_case', p_case_id,
    jsonb_build_object('legal_hold', v_case.legal_hold), jsonb_build_object('legal_hold', p_state),
    p_reason_code);
  if p_state = 'held' then
    insert into public.staff_alerts (case_id, recipient_role, kind, body)
    values (p_case_id, 'owner', 'legal_hold', jsonb_build_object('case_reference', v_case.reference));
  end if;
  return jsonb_build_object('case_id', p_case_id, 'legal_hold', p_state);
end $fn$;

create or replace function public.moderation_set_overlay(
  p_target_type text, p_target_id uuid, p_visibility text, p_discussion text default 'open'
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships;
  v_prev  public.archive_overlays;
  v_min   integer;
begin
  select * into v_prev from public.archive_overlays
   where target_type = p_target_type and target_id = p_target_id;
  -- ocultar/cerrar: moderator+; restaurar (revertir una ocultación o reabrir): supervisor+
  if (p_visibility = 'archived_visible' and coalesce(v_prev.visibility, 'archived_visible') = 'archival_hidden')
     or (p_discussion = 'open' and coalesce(v_prev.discussion, 'open') = 'closed') then
    v_min := 3;
  else
    v_min := 2;
  end if;
  v_actor := public.staff_membership_of(v_min);
  insert into public.archive_overlays (target_type, target_id, visibility, discussion)
  values (p_target_type, p_target_id, p_visibility, p_discussion)
  on conflict (target_type, target_id)
  do update set visibility = excluded.visibility, discussion = excluded.discussion, updated_at = now();
  perform public.mod_audit(auth.uid(), v_actor.role, 'overlay.set', 'archive_overlay', p_target_id,
    jsonb_build_object('visibility', v_prev.visibility, 'discussion', v_prev.discussion),
    jsonb_build_object('visibility', p_visibility, 'discussion', p_discussion), null);
  return jsonb_build_object('target_type', p_target_type, 'target_id', p_target_id,
                            'visibility', p_visibility, 'discussion', p_discussion);
end $fn$;

create or replace function public.moderation_close_case(
  p_case_id uuid, p_closure_reason text, p_reason_code text default 'close'
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(3);   -- supervisor+
  v_case  public.moderation_cases;
begin
  if p_closure_reason not in ('no_action','appeal_window_expired','appeal_decided','duplicate','out_of_scope') then
    raise exception 'CLOSURE_REASON_INVALID' using errcode = '22023';
  end if;
  select * into v_case from public.moderation_cases where id = p_case_id for update;
  if v_case.id is null then
    raise exception 'CASE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_case.state = 'closed' then
    raise exception 'CASE_ALREADY_CLOSED' using errcode = '22023';
  end if;
  if v_case.legal_hold = 'held' then
    raise exception 'LEGAL_HOLD_ACTIVE' using errcode = '42501';
  end if;
  update public.moderation_cases
     set state = 'closed', closed_at = now(), closure_reason = p_closure_reason
   where id = p_case_id;
  update public.reports set status = 'closed', closed_at = now() where case_id = p_case_id;
  -- MSS-I30: al cerrar, el acceso al contexto caduca; el rastro se conserva.
  update public.moderation_context_access
     set expires_at = least(coalesce(expires_at, now()), now())
   where case_id = p_case_id and (expires_at is null or expires_at > now());
  perform public.mod_audit(auth.uid(), v_actor.role, 'case.close', 'moderation_case', p_case_id,
    jsonb_build_object('state', v_case.state), jsonb_build_object('state', 'closed'), p_reason_code);
  return jsonb_build_object('case_id', p_case_id, 'state', 'closed', 'closure_reason', p_closure_reason);
end $fn$;

-- ─────────────────────────────────────────────────────────────────────────────
-- D · APELACIONES (D-MOD-03=B: 14 días, revisor de nivel superior, owner final)
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.moderation_create_appeal(
  p_action_id uuid, p_grounds text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_uid   uuid := auth.uid();
  v_a     public.moderation_actions;
  v_case  public.moderation_cases;
  v_id    uuid;
  v_is_party boolean;
  v_deadline timestamptz;
begin
  if v_uid is null then
    raise exception 'FORBIDDEN: sin identidad' using errcode = '42501';
  end if;
  if p_grounds is null or btrim(p_grounds) = '' then
    raise exception 'GROUNDS_REQUIRED' using errcode = '22023';
  end if;
  select * into v_a from public.moderation_actions where id = p_action_id;
  if v_a.id is null then
    raise exception 'ACTION_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_a.state <> 'applied' then
    raise exception 'ACTION_STATE_INVALID: %', v_a.state using errcode = '22023';
  end if;
  if not v_a.appealable then
    raise exception 'APPEAL_NOT_ALLOWED: decisión final del owner (D-MOD-01=B)' using errcode = '42501';
  end if;
  select * into v_case from public.moderation_cases where id = v_a.case_id;
  v_is_party := (v_case.target_author_profile_id = v_uid)
             or (v_a.target_type = 'profile' and v_a.target_id = v_uid);
  if not v_is_party then
    raise exception 'APPEAL_NOT_A_PARTY' using errcode = '42501';
  end if;
  v_deadline := v_a.created_at + interval '14 days';
  if now() > v_deadline then
    raise exception 'APPEAL_OUT_OF_WINDOW: cerró el %', v_deadline using errcode = '22023';
  end if;
  if exists (select 1 from public.moderation_appeals ap
              where ap.action_id = p_action_id and ap.appellant_profile_id = v_uid) then
    raise exception 'APPEAL_ALREADY_EXISTS' using errcode = '23505';
  end if;
  insert into public.moderation_appeals
    (case_id, action_id, appellant_profile_id, grounds, deadline_at)
  values (v_a.case_id, p_action_id, v_uid, p_grounds, v_deadline)
  returning id into v_id;
  update public.moderation_cases set state = 'appealed' where id = v_a.case_id and state <> 'closed';
  perform public.mod_audit(v_uid, null, 'appeal.create', 'moderation_appeal', v_id,
    null, jsonb_build_object('action_id', p_action_id), 'appeal');
  insert into public.staff_alerts (case_id, recipient_role, kind, body)
  values (v_a.case_id, 'supervisor', 'appeal_received',
          jsonb_build_object('case_reference', v_case.reference, 'appeal_id', v_id));
  return jsonb_build_object('appeal_id', v_id, 'deadline_at', v_deadline, 'state', 'received');
end $fn$;

create or replace function public.moderation_list_appeals(p_limit integer default 50)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(3);
begin
  return coalesce((
    select jsonb_agg(row_to_json(t)::jsonb order by t.created_at)
    from (
      select ap.id, ap.case_id, ap.action_id, ap.state, ap.outcome, ap.deadline_at,
             ap.decided_at, ap.created_at
      from public.moderation_appeals ap
      where ap.state in ('received','in_review','rejected_out_of_window')
      order by ap.created_at
      limit greatest(1, least(coalesce(p_limit, 50), 200))
    ) t), '[]'::jsonb);
end $fn$;

create or replace function public.moderation_decide_appeal(
  p_appeal_id uuid, p_outcome text, p_reason_text text default null
) returns jsonb language plpgsql security definer set search_path = public, pg_temp AS $fn$
declare
  v_actor public.staff_memberships;
  v_ap    public.moderation_appeals;
  v_a     public.moderation_actions;
  v_reviewer_rank integer;
  v_actor_rank_of_action integer;
  v_reversal uuid;
begin
  if p_outcome not in ('upheld','reversed','modified','rejected') then
    raise exception 'OUTCOME_INVALID' using errcode = '22023';
  end if;
  v_actor := public.staff_membership_of(3);            -- supervisor+
  select * into v_ap from public.moderation_appeals where id = p_appeal_id for update;
  if v_ap.id is null then
    raise exception 'APPEAL_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_ap.state = 'decided' then
    raise exception 'APPEAL_ALREADY_DECIDED' using errcode = '22023';
  end if;
  select * into v_a from public.moderation_actions where id = v_ap.action_id;
  v_reviewer_rank := public.staff_rank(v_actor.role);
  v_actor_rank_of_action := public.staff_rank(v_a.actor_role);
  -- Escalón: el revisor debe ser estrictamente superior al autor de la acción.
  if v_reviewer_rank <= v_actor_rank_of_action then
    raise exception 'APPEAL_REVIEWER_NOT_SENIOR: % no puede revisar a %', v_actor.role, v_a.actor_role
      using errcode = '42501';
  end if;
  if v_a.actor_staff_id = v_actor.id then
    raise exception 'APPEAL_REVIEWER_CONFLICT' using errcode = '42501';
  end if;
  if p_outcome in ('reversed','modified') then
    insert into public.moderation_actions
      (case_id, actor_staff_id, actor_role, target_type, target_id, action,
       reason_code, reason_text, appealable, before_state, after_state)
    values (v_a.case_id, v_actor.id, v_actor.role, v_a.target_type, v_a.target_id, 'restore',
            'appeal_' || p_outcome, p_reason_text, false,
            jsonb_build_object('action_id', v_a.id, 'state', v_a.state),
            jsonb_build_object('action_id', v_a.id, 'state', 'reversed', 'via', 'appeal'))
    returning id into v_reversal;
    update public.moderation_actions
       set state = 'reversed', reversed_by_action_id = v_reversal where id = v_a.id;
    -- AMD-02b: una apelación estimada revoca la sanción apelada, no las demás.
    update public.account_sanctions
       set state = 'revoked', revoked_by = v_actor.id, revoked_at = now()
     where state = 'active'
       and (
         ((v_a.after_state ->> 'sanction_id') is not null
           and id = (v_a.after_state ->> 'sanction_id')::uuid)
         or ((v_a.after_state ->> 'sanction_id') is null
             and case_id = v_a.case_id and profile_id = v_a.target_id
             and type = v_a.action)
       );
    if v_a.action = 'archival_hide' then
      update public.archive_overlays
         set visibility = 'archived_visible', updated_at = now()
       where target_type = v_a.target_type and target_id = v_a.target_id;
    end if;
  end if;
  update public.moderation_appeals
     set state = 'decided', outcome = p_outcome, reviewer_staff_id = v_actor.id,
         decided_at = now(), reason_code = coalesce(p_reason_text, p_outcome)
   where id = p_appeal_id;
  update public.moderation_cases
     set state = 'closed', closed_at = now(), closure_reason = 'appeal_decided'
   where id = v_ap.case_id and state <> 'closed';
  perform public.mod_audit(auth.uid(), v_actor.role, 'appeal.decide', 'moderation_appeal', p_appeal_id,
    jsonb_build_object('state', v_ap.state), jsonb_build_object('state', 'decided', 'outcome', p_outcome),
    p_outcome);
  perform public.notification_emit(
    v_ap.appellant_profile_id, auth.uid(), 'moderation_appeal_result', 'moderation',
    'Resultado de tu apelación',
    case p_outcome
      when 'upheld' then 'La decisión se mantiene.'
      when 'reversed' then 'La decisión se ha revertido.'
      when 'modified' then 'La decisión se ha modificado.'
      else 'La apelación se ha desestimado.'
    end,
    jsonb_build_object('kind', 'moderation', 'outcome', p_outcome),
    'moderation_appeal', p_appeal_id,
    'moderation_appeal_result:' || p_appeal_id::text);
  return jsonb_build_object('appeal_id', p_appeal_id, 'outcome', p_outcome,
                            'reversal_action_id', v_reversal);
end $fn$;

-- ─────────────────────────────────────────────────────────────────────────────
-- E · ALERTAS Y AUDITORÍA
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.staff_alerts_list(p_limit integer default 50)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(2);
begin
  return coalesce((
    select jsonb_agg(row_to_json(t)::jsonb order by t.created_at)
    from (
      select a.id, a.case_id, a.kind, a.state, a.body, a.created_at, a.ack_at
      from public.staff_alerts a
      where a.recipient_staff_id = v_actor.id
         or (a.recipient_role is not null and public.staff_rank(a.recipient_role) <= public.staff_rank(v_actor.role))
      order by a.created_at
      limit greatest(1, least(coalesce(p_limit, 50), 200))
    ) t), '[]'::jsonb);
end $fn$;

create or replace function public.staff_alerts_ack(p_alert_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(2);
  v_a     public.staff_alerts;
begin
  select * into v_a from public.staff_alerts where id = p_alert_id for update;
  if v_a.id is null then
    raise exception 'ALERT_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_a.recipient_staff_id is distinct from v_actor.id
     and (v_a.recipient_role is null or public.staff_rank(v_a.recipient_role) > public.staff_rank(v_actor.role)) then
    raise exception 'FORBIDDEN: alerta ajena' using errcode = '42501';
  end if;
  update public.staff_alerts set state = 'ack', ack_at = now() where id = p_alert_id;
  return jsonb_build_object('alert_id', p_alert_id, 'state', 'ack');
end $fn$;

create or replace function public.moderation_list_audit(p_limit integer default 100)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(2);
begin
  -- owner/admin: todo; supervisor: acotado al mismo alcance; moderator: sólo lo propio
  return coalesce((
    select jsonb_agg(row_to_json(t)::jsonb order by t.at desc)
    from (
      select id, at, actor_profile_id, actor_role, action, object_type, object_id,
             reason_code, model_version
      from public.moderation_audit a
      where public.staff_rank(v_actor.role) >= 3 or a.actor_profile_id = auth.uid()
      order by at desc
      limit greatest(1, least(coalesce(p_limit, 100), 500))
    ) t), '[]'::jsonb);
end $fn$;

-- ─────────────────────────────────────────────────────────────────────────────
-- E2 · APERTURA SIN DENUNCIA Y MEDIDA CAUTELAR (AMD-10, AMD-03, AMD-04)
-- ─────────────────────────────────────────────────────────────────────────────

-- AMD-10 · La única puerta de entrada era una denuncia: un indicio observado
-- por staff no podía entrar al sistema. Esta RPC abre caso sin reportero.
create or replace function public.moderation_open_case(
  p_target_type text, p_target_id uuid, p_source text, p_reason_code text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor  public.staff_memberships := public.staff_membership_of(2);
  v_author uuid;
  v_id     uuid;
  v_ref    text;
begin
  if p_target_type not in ('opin_post','opin_comment','historical_post','historical_comment',
                           'essence','essence_reply','profile','public_message','private_message') then
    raise exception 'TARGET_TYPE_INVALID: %', p_target_type using errcode = '22023';
  end if;
  if p_source not in ('staff_observation','owner_order','minor_review','proactive_safety') then
    raise exception 'CASE_SOURCE_INVALID: %', p_source using errcode = '22023';
  end if;
  if p_reason_code is null or btrim(p_reason_code) = '' then
    raise exception 'REASON_REQUIRED' using errcode = '22023';
  end if;
  v_author := public.moderation_target_author(p_target_type, p_target_id);
  v_ref := 'MC-' || to_char(now(), 'YYYYMMDD') || '-' ||
           substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
  insert into public.moderation_cases
    (reference, target_type, target_id, target_author_profile_id, target_is_historical)
  values (v_ref, p_target_type, p_target_id, v_author,
          p_target_type in ('historical_post','historical_comment'))
  returning id into v_id;
  perform public.mod_audit(auth.uid(), v_actor.role, 'case.open.manual', 'moderation_case', v_id,
    null, jsonb_build_object('source', p_source, 'target_type', p_target_type,
                             'author_resolved', v_author is not null), p_reason_code);
  return jsonb_build_object('case_id', v_id, 'reference', v_ref, 'target_type', p_target_type,
                            'author_resolved', v_author is not null);
end $fn$;

-- AMD-03/04 · Sospecha de menor: medida cautelar + revisión humana en la misma
-- transacción. NO decide nada. NO conserva dato personal del menor.
create or replace function public.moderation_open_minor_review(
  p_profile_id uuid, p_source text, p_case_id uuid default null,
  p_reason_code text default 'SUSPECTED_MINOR'
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor  public.staff_memberships := public.staff_membership_of(2);
  v_hold   uuid;
  v_review uuid;
  v_due    timestamptz;
begin
  if p_source not in ('user_report','staff_observation','owner_order') then
    raise exception 'MINOR_SOURCE_INVALID: %', p_source using errcode = '22023';
  end if;
  if p_reason_code <> 'SUSPECTED_MINOR' then
    raise exception 'MINOR_REASON_CODE_INVALID: sólo SUSPECTED_MINOR' using errcode = '22023';
  end if;
  if p_profile_id is null or not exists (select 1 from public.profiles p where p.id = p_profile_id) then
    raise exception 'PROFILE_NOT_FOUND' using errcode = '23503';
  end if;
  if p_profile_id = auth.uid() then
    raise exception 'MINOR_REVIEW_SELF_FORBIDDEN' using errcode = '42501';
  end if;
  if p_case_id is not null and not exists (select 1 from public.moderation_cases c where c.id = p_case_id) then
    raise exception 'CASE_NOT_FOUND' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.minor_reviews r
              where r.profile_id = p_profile_id and r.state = 'suspected') then
    raise exception 'MINOR_REVIEW_ALREADY_OPEN' using errcode = '23505';
  end if;

  insert into public.account_holds (profile_id, kind, reason_code, case_id, opened_by)
  values (p_profile_id, 'preventive_minor', 'SUSPECTED_MINOR', p_case_id, v_actor.id)
  returning id, review_due_at into v_hold, v_due;

  insert into public.minor_reviews (profile_id, source, case_id, hold_id, opened_by)
  values (p_profile_id, p_source, p_case_id, v_hold, v_actor.id)
  returning id into v_review;

  insert into public.staff_alerts (case_id, recipient_role, kind, body)
  values (p_case_id, 'supervisor', 'minor_review_due',
          jsonb_build_object('review_id', v_review, 'review_due_at', v_due));

  perform public.mod_audit(auth.uid(), v_actor.role, 'minor.open', 'minor_review', v_review,
    null, jsonb_build_object('source', p_source, 'hold_id', v_hold), 'SUSPECTED_MINOR');

  return jsonb_build_object('review_id', v_review, 'hold_id', v_hold, 'state', 'suspected',
                            'review_due_at', v_due,
                            'restricted', (select p.access_restricted from public.profiles p
                                            where p.id = p_profile_id));
end $fn$;

-- Descarte: dos personas, sin texto libre.
create or replace function public.moderation_dismiss_minor(
  p_review_id uuid, p_outcome_code text default 'MINOR_DISMISSED'
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_actor public.staff_memberships := public.staff_membership_of(3);
  v_r     public.minor_reviews;
begin
  if p_outcome_code <> 'MINOR_DISMISSED' then
    raise exception 'MINOR_OUTCOME_INVALID: sólo MINOR_DISMISSED' using errcode = '22023';
  end if;
  select * into v_r from public.minor_reviews where id = p_review_id for update;
  if v_r.id is null then
    raise exception 'MINOR_REVIEW_NOT_FOUND' using errcode = 'P0002';
  end if;
  if v_r.state <> 'suspected' then
    raise exception 'MINOR_REVIEW_STATE_INVALID: %', v_r.state using errcode = '22023';
  end if;
  if v_r.opened_by = v_actor.id then
    raise exception 'MINOR_REVIEW_TWO_PEOPLE_REQUIRED' using errcode = '42501';
  end if;

  update public.minor_reviews
     set state = 'dismissed', reviewed_by = v_actor.id, decided_at = now(),
         outcome_code = p_outcome_code
   where id = p_review_id;

  update public.account_holds
     set state = 'released', released_by = v_actor.id, released_at = now(),
         reviewed_by = v_actor.id
   where id = v_r.hold_id and state = 'active';

  perform public.mod_audit(auth.uid(), v_actor.role, 'minor.dismiss', 'minor_review', p_review_id,
    jsonb_build_object('state', 'suspected'),
    jsonb_build_object('state', 'dismissed', 'hold_id', v_r.hold_id), p_outcome_code);

  return jsonb_build_object('review_id', p_review_id, 'state', 'dismissed',
                            'restricted', (select p.access_restricted from public.profiles p
                                            where p.id = v_r.profile_id));
end $fn$;

-- CONFIRM_MINOR_AND_DELETE no existe a propósito:
-- BLOCKED_BY_OWNER_DECISION_D-LEG-05 y dependiente de R-09 (borrado físico).

-- ─────────────────────────────────────────────────────────────────────────────
-- F · PERMISOS
-- ─────────────────────────────────────────────────────────────────────────────
do $grants$
declare
  f text;
begin
  for f in
    select p.oid::regprocedure::text
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and (p.proname like 'staff\_%' or p.proname like 'moderation\_%'
           or p.proname in ('mod_audit','staff_rank','staff_role_of','staff_membership_of'))
      and p.proname not in (
        'moderation_access_state','moderation_expire_due_sanctions','moderation_refresh_access',
        'moderation_case_target_type','moderation_target_author','moderation_message_target_type',
        'moderation_sanction_source_sync','moderation_hold_source_sync',
        'moderation_case_legal_hold_sync')
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $grants$;

-- Internas: ni anon ni authenticated pueden invocarlas.
revoke all on function public.moderation_access_state(uuid)              from public, anon, authenticated;
revoke all on function public.moderation_expire_due_sanctions(uuid)      from public, anon, authenticated;
revoke all on function public.moderation_refresh_access(uuid)            from public, anon, authenticated;
revoke all on function public.moderation_case_target_type(text)          from public, anon, authenticated;
revoke all on function public.moderation_target_author(text,uuid)        from public, anon, authenticated;
revoke all on function public.moderation_message_target_type(uuid)       from public, anon, authenticated;
revoke all on function public.legal_hold_active(text,uuid)               from public, anon, authenticated;
-- Las de trigger también nacen con EXECUTE a PUBLIC: no son superficie de API.
revoke all on function public.moderation_sanction_source_sync()          from public, anon, authenticated;
revoke all on function public.moderation_hold_source_sync()              from public, anon, authenticated;
revoke all on function public.moderation_case_legal_hold_sync()          from public, anon, authenticated;

commit;
