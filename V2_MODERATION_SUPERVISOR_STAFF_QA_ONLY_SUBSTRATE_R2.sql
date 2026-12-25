-- =============================================================================
-- V2 · MODERACIÓN / SUPERVISOR / STAFF — SUSTRATO QA
-- Archivo: V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R2.sql
-- Clasificación: QA_ONLY · PREPARED_NOT_EXECUTED · SUPERSEDES R1 (que queda SUPERSEDED)
-- Enmiendas: AMD-02, AMD-03, AMD-04, AMD-05, AMD-06, AMD-08, AMD-09
-- Ejecutar SÓLO en QA lbabocnkvdxjuddbaarn, nunca en Production.
-- Requiere: public.profiles, public.reports, public.notifications,
--           public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text)
-- =============================================================================
begin;

-- 0 · PRECONDICIONES -----------------------------------------------------------
do $pre$
begin
  if to_regclass('public.profiles') is null then
    raise exception 'ABORT_PRECHECK: falta public.profiles';
  end if;
  if to_regclass('public.reports') is null then
    raise exception 'ABORT_PRECHECK: falta public.reports';
  end if;
  if to_regclass('public.notifications') is null then
    raise exception 'ABORT_PRECHECK: falta public.notifications';
  end if;
  if to_regprocedure('public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text)') is null then
    raise exception 'ABORT_PRECHECK: falta notification_emit con la firma canónica';
  end if;
  if to_regclass('public.staff_memberships') is not null then
    raise exception 'ABORT_PRECHECK: staff_memberships ya existe; usar el rollback antes de re-aplicar';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'profiles'
                    and column_name = 'access_restricted') then
    raise exception 'ABORT_PRECHECK: profiles.access_restricted no existe; R2 no puede hacer efectiva una sanción sin ese interruptor';
  end if;
end $pre$;

-- 1 · HELPERS DE AUTORIDAD -----------------------------------------------------
create or replace function public.staff_rank(p_role text)
returns integer language sql immutable security definer set search_path = public, pg_temp as $fn$
  select case p_role
    when 'owner' then 5 when 'admin' then 4 when 'supervisor' then 3
    when 'moderator' then 2 when 'support' then 1 else 0 end;
$fn$;

-- 2 · TABLAS -------------------------------------------------------------------
create table public.staff_memberships (
  id                  uuid primary key default gen_random_uuid(),
  subject_profile_id  uuid not null references public.profiles(id),
  role                text not null check (role in ('owner','admin','supervisor','moderator','support')),
  scopes              text[] not null default '{}',
  state               text not null default 'active' check (state in ('active','revoked')),
  granted_by          uuid references public.profiles(id),
  granted_at          timestamptz not null default now(),
  revoked_by          uuid references public.profiles(id),
  revoked_at          timestamptz,
  reason_code         text not null,
  version             integer not null default 1,
  constraint staff_memberships_revoke_shape check (
    (state = 'active'  and revoked_at is null and revoked_by is null) or
    (state = 'revoked' and revoked_at is not null)
  ),
  constraint staff_memberships_no_self_grant check (granted_by is distinct from subject_profile_id)
);
create unique index staff_memberships_one_active_owner
  on public.staff_memberships (role) where role = 'owner' and state = 'active';
create unique index staff_memberships_one_active_per_role
  on public.staff_memberships (subject_profile_id, role) where state = 'active';

create table public.moderation_cases (
  id                       uuid primary key default gen_random_uuid(),
  reference                text not null unique,
  target_type              text not null check (target_type in
    ('opin_post','opin_comment','historical_post','historical_comment','essence','essence_reply','profile','public_message','private_message')),
  target_id                uuid not null,
  target_author_profile_id uuid references public.profiles(id),
  target_is_historical     boolean not null default false,
  state                    text not null default 'received' check (state in
    ('received','triaged','in_review','actioned','appealed','closed')),
  priority                 text not null default 'P2_NORMAL' check (priority in
    ('P0_CRITICAL','P1_HIGH','P2_NORMAL','P3_LOW')),
  assignee_staff_id        uuid references public.staff_memberships(id),
  escalation_level         text not null default 'none' check (escalation_level in ('none','supervisor','owner')),
  conflict_flags           text[] not null default '{}',
  legal_hold               text not null default 'none' check (legal_hold in ('none','held','released')),
  closure_reason           text check (closure_reason in
    ('no_action','appeal_window_expired','appeal_decided','duplicate','out_of_scope')),
  created_at               timestamptz not null default now(),
  closed_at                timestamptz,
  constraint moderation_cases_closed_shape check ((state = 'closed') = (closed_at is not null))
);
create index moderation_cases_queue_idx on public.moderation_cases (state, priority, created_at);

create table public.moderation_actions (
  id                    uuid primary key default gen_random_uuid(),
  case_id               uuid not null references public.moderation_cases(id),
  actor_staff_id        uuid not null references public.staff_memberships(id),
  actor_role            text not null,
  target_type           text not null,
  target_id             uuid not null,
  action                text not null check (action in
    ('allow','block_publication','redirect','hide','remove','close_discussion','restrict',
     'suspend','ban','restore','escalate','warn','legal_hold','archival_hide','no_action')),
  reason_code           text not null,
  reason_text           text check (reason_text is null or char_length(reason_text) <= 280),
  before_state          jsonb,
  after_state           jsonb,
  reversible            boolean not null default true,
  appealable            boolean not null default true,
  state                 text not null default 'applied' check (state in ('applied','reversed','expired')),
  reversed_by_action_id uuid references public.moderation_actions(id),
  created_at            timestamptz not null default now()
);
create index moderation_actions_case_idx on public.moderation_actions (case_id, created_at);

create table public.account_sanctions (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid not null references public.profiles(id),
  case_id      uuid not null references public.moderation_cases(id),
  type         text not null check (type in ('restrict','suspend','ban')),
  reason_code  text not null,
  reason_text  text,
  starts_at    timestamptz not null default now(),
  ends_at      timestamptz,
  state        text not null default 'active' check (state in ('active','revoked','expired')),
  imposed_by   uuid not null references public.staff_memberships(id),
  revoked_by   uuid references public.staff_memberships(id),
  revoked_at   timestamptz,
  created_at   timestamptz not null default now(),
  constraint account_sanctions_ban_open_ended check (type <> 'ban' or ends_at is null),
  constraint account_sanctions_window check (ends_at is null or ends_at > starts_at)
);
create index account_sanctions_profile_idx on public.account_sanctions (profile_id, state);

create table public.moderation_appeals (
  id                    uuid primary key default gen_random_uuid(),
  case_id               uuid not null references public.moderation_cases(id),
  action_id             uuid not null references public.moderation_actions(id),
  appellant_profile_id  uuid not null references public.profiles(id),
  grounds               text not null,
  state                 text not null default 'received' check (state in
    ('received','in_review','decided','rejected_out_of_window')),
  outcome               text check (outcome in ('upheld','reversed','modified','rejected')),
  reviewer_staff_id     uuid references public.staff_memberships(id),
  deadline_at           timestamptz not null,
  decided_at            timestamptz,
  reason_code           text,
  created_at            timestamptz not null default now(),
  constraint moderation_appeals_decided_shape check (
    (state = 'decided') = (outcome is not null and reviewer_staff_id is not null and decided_at is not null))
);
create unique index moderation_appeals_one_per_action_appellant
  on public.moderation_appeals (action_id, appellant_profile_id);
create index moderation_appeals_state_idx on public.moderation_appeals (state, created_at);

create table public.moderation_audit (
  id               bigserial primary key,
  at               timestamptz not null default now(),
  actor_profile_id uuid,
  actor_role       text,
  action           text not null,
  object_type      text not null,
  object_id        uuid,
  subject_type     text check (subject_type in ('profile','case','content','photo_version')),
  subject_id       uuid,
  before           jsonb,
  after            jsonb,
  reason_code      text,
  request_id       text,
  model_version    text
);
create index moderation_audit_at_idx on public.moderation_audit (at);
create index moderation_audit_object_idx on public.moderation_audit (object_type, object_id);

create table public.staff_alerts (
  id                 uuid primary key default gen_random_uuid(),
  case_id            uuid references public.moderation_cases(id),
  recipient_staff_id uuid references public.staff_memberships(id),
  recipient_role     text,
  kind               text not null check (kind in ('assigned','escalated','appeal_received','legal_hold',
                                                    'minor_review_due','minor_confirmed','legal_hold_overdue')),
  state              text not null default 'open' check (state in ('open','ack')),
  body               jsonb not null default '{}'::jsonb,
  created_at         timestamptz not null default now(),
  ack_at             timestamptz,
  constraint staff_alerts_recipient check (recipient_staff_id is not null or recipient_role is not null)
);

create table public.archive_overlays (
  target_type      text not null check (target_type in (
    'opin_post','opin_comment','historical_post','historical_comment',
    'essence','essence_reply','profile','public_message','private_message')),
  target_id        uuid not null,
  visibility       text not null default 'archived_visible' check (visibility in ('archived_visible','archival_hidden')),
  discussion       text not null default 'open' check (discussion in ('open','closed')),
  reason_action_id uuid references public.moderation_actions(id),
  updated_at       timestamptz not null default now(),
  primary key (target_type, target_id)
);

create table public.moderation_context_access (
  id              uuid primary key default gen_random_uuid(),
  case_id         uuid not null references public.moderation_cases(id),
  actor_staff_id  uuid not null references public.staff_memberships(id),
  kind            text not null check (kind in ('open','expand','reopen')),
  reason_code     text not null,
  ground          text check (ground in ('appeal','active_investigation','security_review')),
  opened_at       timestamptz not null default now(),
  expires_at      timestamptz,
  constraint moderation_context_reopen_ground check (kind <> 'reopen' or ground is not null)
);
create index moderation_context_case_idx on public.moderation_context_access (case_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 2.0 · ENMIENDAS R2 · RESTRICCIÓN EFECTIVA, MEDIDA CAUTELAR, MENORES, HOLD
-- ─────────────────────────────────────────────────────────────────────────────

-- AMD-02 · Una cuenta puede estar restringida por VARIAS fuentes. La unión de
-- fuentes activas es la única verdad; profiles.access_restricted es su
-- proyección y la recalcula siempre moderation_refresh_access(), nunca a mano.
create table public.access_restriction_sources (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid not null references public.profiles(id) on delete cascade,
  source_kind  text not null check (source_kind in ('sanction','preventive_hold')),
  source_id    uuid not null,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  released_at  timestamptz,
  constraint access_restriction_sources_unique unique (source_kind, source_id),
  constraint access_restriction_sources_release_shape check ((not active) = (released_at is not null))
);
create index access_restriction_sources_profile_idx
  on public.access_restriction_sources (profile_id, active);

-- AMD-02 · Memoria del valor previo de profiles.access_restricted para que el
-- rollback restaure lo que hubiera, no un `false` inventado.
create table public.moderation_access_prior (
  profile_id  uuid primary key references public.profiles(id) on delete cascade,
  prior_value boolean not null,
  captured_at timestamptz not null default now()
);

-- AMD-03 · Medida cautelar. NO es una sanción: no se apela, se revisa.
create table public.account_holds (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid not null references public.profiles(id) on delete cascade,
  kind           text not null check (kind in ('preventive_minor','preventive_safety')),
  state          text not null default 'active' check (state in ('active','released','expired')),
  reason_code    text not null check (reason_code in ('SUSPECTED_MINOR','SAFETY_RISK','OWNER_ORDER')),
  case_id        uuid references public.moderation_cases(id),
  opened_by      uuid not null references public.staff_memberships(id),
  opened_at      timestamptz not null default now(),
  review_due_at  timestamptz not null default now() + interval '24 hours',
  released_by    uuid references public.staff_memberships(id),
  released_at    timestamptz,
  reviewed_by    uuid references public.staff_memberships(id),
  constraint account_holds_release_shape check ((state <> 'released') or (released_at is not null)),
  constraint account_holds_minor_has_due check (kind <> 'preventive_minor' or review_due_at is not null)
);
create index account_holds_profile_idx on public.account_holds (profile_id, state);
comment on table public.account_holds is
  'retention_class=R-CLASS-MODERATION; period=24m; purge=R-11. Prohibido usarla como sanción encubierta: una medida cautelar que dure más que su revisión es una sanción sin garantías.';

-- AMD-04 · Menores: sospecha y revisión humana. La confirmación NO está aquí
-- (CONFIRM_MINOR_AND_DELETE = BLOCKED_BY_OWNER_DECISION_D-LEG-05).
-- profile_id es NULLABLE a propósito: `on delete set null` deja el hecho
-- administrativo sin dato personal cuando el sujeto se elimine.
create table public.minor_reviews (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid references public.profiles(id) on delete set null,
  state        text not null default 'suspected' check (state in ('suspected','confirmed','dismissed')),
  source       text not null check (source in ('user_report','staff_observation','owner_order')),
  case_id      uuid references public.moderation_cases(id),
  hold_id      uuid references public.account_holds(id),
  opened_by    uuid not null references public.staff_memberships(id),
  opened_at    timestamptz not null default now(),
  reviewed_by  uuid references public.staff_memberships(id),
  decided_at   timestamptz,
  outcome_code text check (outcome_code in ('SUSPECTED_MINOR','MINOR_CONFIRMED','MINOR_DISMISSED')),
  constraint minor_reviews_decision_shape check ((state = 'suspected') = (decided_at is null)),
  constraint minor_reviews_two_people check (
    state = 'suspected' or (reviewed_by is not null and reviewed_by <> opened_by))
);
create index minor_reviews_profile_idx on public.minor_reviews (profile_id, state);
comment on table public.minor_reviews is
  'retention_class=R-CLASS-MODERATION; period=24m; purge=R-11. No guarda fecha de nacimiento, documento ni cuerpo del contenido: sólo el hecho administrativo con código cerrado.';

-- AMD-05 · legal_hold por sujeto, no sólo por caso. Prevalece sobre cualquier
-- borrado; los ejecutores futuros (R-08/R-09) consultan legal_hold_active().
create table public.legal_holds (
  id            uuid primary key default gen_random_uuid(),
  subject_type  text not null check (subject_type in ('profile','case','content')),
  subject_id    uuid not null,
  state         text not null default 'held' check (state in ('held','released')),
  reason_code   text not null,
  ordered_by    uuid references public.staff_memberships(id),
  opened_at     timestamptz not null default now(),
  released_at   timestamptz,
  constraint legal_holds_release_shape check ((state = 'held') or (released_at is not null))
);
create index legal_holds_subject_idx on public.legal_holds (subject_type, subject_id, state);
comment on table public.legal_holds is
  'retention_class=R-CLASS-LEGAL_HOLD; period=indefinido; precedent=1. Prevalece sobre todas las demás clases.';

-- AMD-06 · Registro de clases de retención (R-20). Sólo MODERATION tiene
-- cifras aprobadas; el resto queda sin plazo y por tanto sin purga.
create table public.retention_classes (
  code            text primary key check (code in
    ('R-CLASS-IDENTITY','R-CLASS-CONTENT','R-CLASS-TECHNICAL','R-CLASS-SUPPORT',
     'R-CLASS-MODERATION','R-CLASS-LEGAL_HOLD','R-CLASS-HISTORICAL')),
  description     text not null,
  period_approved text,
  precedence      integer not null check (precedence between 1 and 7),
  alias_codes     text[] not null default '{}',
  notes           text
);
insert into public.retention_classes (code, description, period_approved, precedence, alias_codes, notes) values
  ('R-CLASS-LEGAL_HOLD','Conservación por obligación legal', null, 1, '{}',
   'Prevalece sobre todas. Indefinido hasta liberación.'),
  ('R-CLASS-MODERATION','Moderación, sanciones, apelaciones y membresías',
   '24m acciones/apelaciones/sanciones/membresías; 12m lecturas de contexto', 3, '{}',
   'Única clase con cifras aprobadas (D-MOD-06). La purga es R-11 y no está implementada.'),
  ('R-CLASS-IDENTITY','Identidad y perfil', null, 4, '{}', null),
  ('R-CLASS-CONTENT','Contenido publicado', null, 4, '{}', null),
  ('R-CLASS-SUPPORT','Soporte', null, 4, '{}', null),
  ('R-CLASS-TECHNICAL','Técnico y seguridad', null, 5, '{}', null),
  ('R-CLASS-HISTORICAL','Archivo histórico', null, 6, '{R-CLASS-ARCHIVE}',
   'Es la clase que el contrato legal llama ARCHIVE; el brief R2 la llama HISTORICAL.');
comment on table public.retention_classes is
  'retention_class=R-CLASS-TECHNICAL; period=indefinido; purge=manual. Registro de R-20: declara clases, no plazos nuevos.';

-- ─────────────────────────────────────────────────────────────────────────────
-- 2.0.1 · Funciones de restricción efectiva (AMD-02/03) ----------------------
-- ─────────────────────────────────────────────────────────────────────────────

-- Recalcula la proyección. Sólo toca perfiles que la moderación ha tocado
-- alguna vez: nunca borra un `true` puesto por otro subsistema.
create or replace function public.moderation_refresh_access(p_profile_id uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $fn$
declare v_restricted boolean;
begin
  select exists (select 1 from public.access_restriction_sources s
                  where s.profile_id = p_profile_id and s.active) into v_restricted;
  insert into public.moderation_access_prior (profile_id, prior_value)
  select p.id, p.access_restricted from public.profiles p
   where p.id = p_profile_id
     and not exists (select 1 from public.moderation_access_prior x where x.profile_id = p.id);
  update public.profiles p
     set access_restricted = v_restricted
   where p.id = p_profile_id
     and p.access_restricted is distinct from v_restricted
     and exists (select 1 from public.access_restriction_sources s where s.profile_id = p.id);
  return v_restricted;
end $fn$;

-- Transición explícita de vencimiento. Se llama antes de cualquier lectura de
-- elegibilidad (moderation_access_state la invoca) y es el gancho de R-11.
create or replace function public.moderation_expire_due_sanctions(p_profile_id uuid default null)
returns integer language plpgsql security definer set search_path = public, pg_temp as $fn$
declare v_n integer;
begin
  update public.account_sanctions s
     set state = 'expired'
   where s.state = 'active' and s.ends_at is not null and s.ends_at <= now()
     and (p_profile_id is null or s.profile_id = p_profile_id);
  get diagnostics v_n = row_count;
  return v_n;
end $fn$;

-- Estado canónico derivado. `projection` debe coincidir con `restricted`; si no,
-- es que alguien escribió la columna por fuera.
create or replace function public.moderation_access_state(p_profile_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare v_sanc jsonb; v_hold jsonb;
begin
  perform public.moderation_expire_due_sanctions(p_profile_id);
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'type', s.type, 'ends_at', s.ends_at)
                            order by s.starts_at), '[]'::jsonb)
    into v_sanc
    from public.account_sanctions s
   where s.profile_id = p_profile_id and s.state = 'active'
     and (s.ends_at is null or s.ends_at > now());
  select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'kind', h.kind, 'review_due_at', h.review_due_at)
                            order by h.opened_at), '[]'::jsonb)
    into v_hold
    from public.account_holds h
   where h.profile_id = p_profile_id and h.state = 'active';
  return jsonb_build_object(
    'restricted', jsonb_array_length(v_sanc) > 0 or jsonb_array_length(v_hold) > 0,
    'active_sanctions', v_sanc,
    'active_holds', v_hold,
    'projection', (select p.access_restricted from public.profiles p where p.id = p_profile_id));
end $fn$;

create or replace function public.legal_hold_active(p_subject_type text, p_subject_id uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $fn$
  select exists (select 1 from public.legal_holds h
                  where h.subject_type = p_subject_type and h.subject_id = p_subject_id
                    and h.state = 'held');
$fn$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2.0.2 · Sincronización: sanción/hold -> fuente -> proyección ----------------
-- Un único punto escribe access_restriction_sources; ninguna RPC duplica la
-- verdad. Cobra también los caminos de R1 (reveal de sanción y apelación).
create or replace function public.moderation_sanction_source_sync()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $fn$
declare v_active boolean;
begin
  v_active := (new.state = 'active') and (new.ends_at is null or new.ends_at > now());
  if v_active then
    insert into public.access_restriction_sources (profile_id, source_kind, source_id, active)
    values (new.profile_id, 'sanction', new.id, true)
    on conflict (source_kind, source_id) do update set active = true, released_at = null;
  else
    update public.access_restriction_sources
       set active = false, released_at = coalesce(released_at, now())
     where source_kind = 'sanction' and source_id = new.id and active;
  end if;
  perform public.moderation_refresh_access(new.profile_id);
  return new;
end $fn$;

create or replace function public.moderation_hold_source_sync()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $fn$
begin
  if new.state = 'active' then
    insert into public.access_restriction_sources (profile_id, source_kind, source_id, active)
    values (new.profile_id, 'preventive_hold', new.id, true)
    on conflict (source_kind, source_id) do update set active = true, released_at = null;
  else
    update public.access_restriction_sources
       set active = false, released_at = coalesce(released_at, now())
     where source_kind = 'preventive_hold' and source_id = new.id and active;
  end if;
  perform public.moderation_refresh_access(new.profile_id);
  return new;
end $fn$;

-- AMD-05 · la columna moderation_cases.legal_hold se conserva y se refleja en
-- legal_holds(subject_type='case'); legal_hold_active() es la lectura canónica.
create or replace function public.moderation_case_legal_hold_sync()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $fn$
begin
  if new.legal_hold = 'held' then
    if not exists (select 1 from public.legal_holds h
                    where h.subject_type = 'case' and h.subject_id = new.id and h.state = 'held') then
      insert into public.legal_holds (subject_type, subject_id, state, reason_code)
      values ('case', new.id, 'held', 'case_legal_hold');
    end if;
  elsif new.legal_hold = 'released' then
    update public.legal_holds
       set state = 'released', released_at = coalesce(released_at, now())
     where subject_type = 'case' and subject_id = new.id and state = 'held';
  end if;
  return new;
end $fn$;

create trigger account_sanctions_source_sync
  after insert or update on public.account_sanctions
  for each row execute function public.moderation_sanction_source_sync();

create trigger account_holds_source_sync
  after insert or update on public.account_holds
  for each row execute function public.moderation_hold_source_sync();

create trigger moderation_cases_legal_hold_sync
  after insert or update of legal_hold on public.moderation_cases
  for each row execute function public.moderation_case_legal_hold_sync();

-- ─────────────────────────────────────────────────────────────────────────────
-- 2.0.3 · Declaración de clase de retención en cada tabla (AMD-06) ------------
-- ─────────────────────────────────────────────────────────────────────────────
comment on table public.moderation_cases           is 'retention_class=R-CLASS-MODERATION; period=24m; purge=R-11';
comment on table public.moderation_actions         is 'retention_class=R-CLASS-MODERATION; period=24m; purge=R-11';
comment on table public.account_sanctions          is 'retention_class=R-CLASS-MODERATION; period=24m; purge=R-11';
comment on table public.moderation_appeals         is 'retention_class=R-CLASS-MODERATION; period=24m; purge=R-11';
comment on table public.moderation_audit           is 'retention_class=R-CLASS-MODERATION; period=24m; purge=R-11';
comment on table public.moderation_context_access  is 'retention_class=R-CLASS-MODERATION; period=12m; purge=R-11';
comment on table public.staff_memberships          is 'retention_class=R-CLASS-MODERATION; period=24m; purge=R-11';
comment on table public.staff_alerts               is 'retention_class=R-CLASS-MODERATION; period=24m; purge=R-11';
comment on table public.access_restriction_sources is 'retention_class=R-CLASS-MODERATION; period=24m; purge=R-11';
comment on table public.moderation_access_prior   is 'retention_class=R-CLASS-TECHNICAL; period=none; purge=manual';
comment on table public.archive_overlays           is 'retention_class=R-CLASS-HISTORICAL; period=none; purge=none';

-- 2.1 · HELPERS DE AUTORIDAD (dependen de staff_memberships) -------------------
create or replace function public.staff_role_of(p_profile_id uuid)
returns text language sql stable security definer set search_path = public, pg_temp as $fn$
  select m.role
  from public.staff_memberships m
  where m.subject_profile_id = p_profile_id and m.state = 'active'
  order by public.staff_rank(m.role) desc
  limit 1;
$fn$;

create or replace function public.staff_membership_of(p_min_rank integer)
returns public.staff_memberships language plpgsql stable security definer set search_path = public, pg_temp as $fn$
declare
  v_m public.staff_memberships;
begin
  if auth.uid() is null then
    raise exception 'FORBIDDEN: sin identidad' using errcode = '42501';
  end if;
  select * into v_m
  from public.staff_memberships m
  where m.subject_profile_id = auth.uid() and m.state = 'active'
    and public.staff_rank(m.role) >= p_min_rank
  order by public.staff_rank(m.role) desc
  limit 1;
  if v_m.id is null then
    raise exception 'FORBIDDEN: capacidad insuficiente' using errcode = '42501';
  end if;
  return v_m;
end $fn$;

-- 3 · ENLACE DE DENUNCIAS ------------------------------------------------------
alter table public.reports
  add column case_id   uuid references public.moderation_cases(id),
  add column closed_at timestamptz;
create index reports_case_id_idx on public.reports (case_id);

-- 4 · APPEND-ONLY --------------------------------------------------------------
create or replace function public.moderation_audit_append_only()
returns trigger language plpgsql set search_path = public, pg_temp as $fn$
begin
  raise exception 'AUDIT_APPEND_ONLY' using errcode = '42501';
end $fn$;

create trigger moderation_audit_no_update before update or delete on public.moderation_audit
for each row execute function public.moderation_audit_append_only();

create or replace function public.moderation_actions_guard()
returns trigger language plpgsql set search_path = public, pg_temp as $fn$
begin
  if tg_op = 'DELETE' then
    raise exception 'ACTION_APPEND_ONLY' using errcode = '42501';
  end if;
  if new.id <> old.id or new.case_id <> old.case_id or new.action <> old.action
     or new.actor_staff_id <> old.actor_staff_id or new.reason_code <> old.reason_code
     or new.created_at <> old.created_at then
    raise exception 'ACTION_IMMUTABLE_FIELD' using errcode = '42501';
  end if;
  return new;
end $fn$;

create trigger moderation_actions_guard before update or delete on public.moderation_actions
for each row execute function public.moderation_actions_guard();

-- 5 · AUDITORÍA -----------------------------------------------------------------
create or replace function public.mod_audit(
  p_actor uuid, p_role text, p_action text, p_object_type text, p_object_id uuid,
  p_before jsonb default null, p_after jsonb default null, p_reason text default null,
  p_subject_type text default null, p_subject_id uuid default null
) returns void language sql security definer set search_path = public, pg_temp as $fn$
  insert into public.moderation_audit
    (actor_profile_id, actor_role, action, object_type, object_id,
     before, after, reason_code, subject_type, subject_id)
  values (p_actor, p_role, p_action, p_object_type, p_object_id,
          p_before, p_after, p_reason,
          coalesce(p_subject_type,
                   case p_object_type
                     when 'moderation_case' then 'case'
                     when 'minor_review'    then 'profile'
                     when 'profile'         then 'profile'
                     when 'photo_version'   then 'photo_version'
                     else null end),
          p_subject_id);
$fn$;

-- 6 · NOTIFICACIONES: 3 eventos añadidos ---------------------------------------
-- moderation_decision, moderation_appeal_result y report_status_changed
-- (este último ya es canónico y falta en QA). Soporte queda fuera de este gate.
--
-- Antes de reemplazar, se congela la definición vigente: el rollback la restaura
-- literalmente desde aquí, sin reconstruirla de memoria.
create table public.moderation_rollback_snapshot (
  obj         text primary key,
  definition  text not null,
  captured_at timestamptz not null default now()
);
comment on table public.moderation_rollback_snapshot is
  'retention_class=R-CLASS-TECHNICAL; period=none; purge=manual';
insert into public.moderation_rollback_snapshot (obj, definition)
values ('notification_emit',
        pg_get_functiondef(to_regprocedure(
          'public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text)')::oid));
alter table public.moderation_rollback_snapshot enable row level security;
revoke all on public.moderation_rollback_snapshot from anon, authenticated;

create or replace function public.notification_emit(
  p_user_id uuid, p_actor_id uuid, p_event text, p_category text, p_title text,
  p_body text, p_intent jsonb default null, p_resource_type text default null,
  p_resource_id uuid default null, p_dedupe_key text default null
) returns uuid language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_id     uuid;
  v_kind   text;
  v_events constant text[] := array[
    'private_message','private_request_received','private_request_accepted',
    'private_request_rejected','opin_comment','opin_reply','opin_reaction',
    'essence_reply','essence_like','essence_repost','photo_reveal_request',
    'photo_reveal_granted','photo_reveal_rejected','album_access_changed',
    'system_notification','report_status_changed','moderation_decision',
    'moderation_appeal_result'];
  v_cats   constant text[] := array[
    'messages','private_requests','opin','essences','photo_reveal','album','system',
    'report','moderation'];
  v_kinds  constant text[] := array[
    'none','opin','conversation','request','reveal','essence','album','report','moderation'];
begin
  if p_user_id is null or p_event is null then
    raise exception 'NOTIFICATION_INVALID: recipient y event son obligatorios';
  end if;
  if not (p_event = any (v_events)) then
    raise exception 'NOTIFICATION_EVENT_NOT_ALLOWED: %', p_event;
  end if;
  if p_category is not null and not (p_category = any (v_cats)) then
    raise exception 'NOTIFICATION_CATEGORY_NOT_ALLOWED: %', p_category;
  end if;
  if p_actor_id is not null and p_actor_id = p_user_id then
    return null;
  end if;
  if p_intent is not null then
    if jsonb_typeof(p_intent) <> 'object' then
      raise exception 'NOTIFICATION_INTENT_INVALID: intent debe ser objeto';
    end if;
    v_kind := p_intent->>'kind';
    if v_kind is null or not (v_kind = any (v_kinds)) then
      raise exception 'NOTIFICATION_INTENT_KIND_NOT_ALLOWED: %', coalesce(v_kind, '(null)');
    end if;
  end if;
  if p_dedupe_key is not null and exists (
    select 1 from public.notifications n
    where n.user_id = p_user_id and n.dedupe_key = p_dedupe_key
  ) then
    return null;
  end if;
  perform set_config('chactivo.notification_emit', 'on', true);
  insert into public.notifications
    (user_id, actor_id, type, category, title, message, body, intent, dedupe_key, resource_type, resource_id)
  values
    (p_user_id, p_actor_id, p_event, p_category, p_title, p_body, p_body, p_intent, p_dedupe_key, p_resource_type, p_resource_id)
  returning id into v_id;
  perform set_config('chactivo.notification_emit', 'off', true);
  return v_id;
end $fn$;

-- 7 · RLS Y GRANTS --------------------------------------------------------------
alter table public.staff_memberships          enable row level security;
alter table public.moderation_cases           enable row level security;
alter table public.moderation_actions         enable row level security;
alter table public.account_sanctions          enable row level security;
alter table public.moderation_appeals         enable row level security;
alter table public.moderation_audit           enable row level security;
alter table public.staff_alerts               enable row level security;
alter table public.archive_overlays           enable row level security;
alter table public.moderation_context_access  enable row level security;
alter table public.access_restriction_sources enable row level security;
alter table public.moderation_access_prior   enable row level security;
alter table public.account_holds             enable row level security;
alter table public.minor_reviews             enable row level security;
alter table public.legal_holds               enable row level security;
alter table public.retention_classes         enable row level security;

-- Sin políticas: RLS deniega por defecto. Todo acceso pasa por RPC SECURITY DEFINER.
revoke all on public.staff_memberships, public.moderation_cases, public.moderation_actions,
  public.account_sanctions, public.moderation_appeals, public.moderation_audit,
  public.staff_alerts, public.archive_overlays, public.moderation_context_access,
  public.access_restriction_sources, public.moderation_access_prior, public.account_holds,
  public.minor_reviews, public.legal_holds, public.retention_classes
  from anon, authenticated;
revoke all on sequence public.moderation_audit_id_seq from anon, authenticated;

commit;
