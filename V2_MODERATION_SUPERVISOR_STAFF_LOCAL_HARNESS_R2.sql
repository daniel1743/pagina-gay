-- =============================================================================
-- V2 · MODERACIÓN / SUPERVISOR / STAFF — HARNESS LOCAL DEL ENTORNO
-- Archivo: V2_MODERATION_SUPERVISOR_STAFF_LOCAL_HARNESS_R2.sql
-- Clasificación: TEST_FIXTURE · LOCAL_ONLY · NUNCA EN QA NI EN PRODUCTION
--
-- Para qué: el fixture de prueba no puede inventar el mundo. Este archivo
-- levanta SÓLO la forma del entorno que el paquete R2 toca, copiando las
-- definiciones REALES de los escritores (safety_report, product_rules,
-- reports, is_eligible) para que el test ejercite el sistema, no una maqueta.
--
-- Qué es real aquí (copiado literal del paquete P0 y del contrato):
--   * public.reports ............ DDL e índice de idempotencia
--   * public.product_rules ...... DDL e índice de revisión activa
--   * public.safety_report ...... escritor real, vocabulario profile|opin|comment|message
--   * public.safety_report_status
--   * public.is_eligible ........ lee profiles.access_restricted
--   * public.notification_emit .. versión PRE-paquete (15 eventos), para probar
--                                que el paquete la sustituye y que el rollback la restaura
--
-- Qué es maqueta declarada:
--   * auth.users / auth.uid() ... emulación Supabase (misma semántica)
--   * opin_posts / opin_comments / private_messages .. tablas mínimas, sólo
--     con la columna de autoría que moderation_target_author necesita
--
-- Limitación: no se replican default privileges, PostgREST, RLS por defecto de
-- Supabase ni el Auth real. Ningún resultado de este harness es "certificado
-- en QA"; es "ejecutado de verdad en PostgreSQL 17.11".
-- =============================================================================

\set ON_ERROR_STOP on

-- ─────────────────────────────────────────────────────────────────────────────
-- 0 · ROLES Y SCHEMAS (equivalente Supabase mínimo)
-- ─────────────────────────────────────────────────────────────────────────────
do $roles$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticator') then
    create role authenticator login noinherit;
  end if;
end $roles$;

create schema if not exists auth;
create schema if not exists storage;

create table if not exists auth.users (
  id                 uuid primary key,
  email              text,
  email_confirmed_at timestamptz,
  created_at         timestamptz not null default now()
);

create or replace function auth.uid()
returns uuid language sql stable as $$
  select nullif(coalesce(
           nullif(current_setting('request.jwt.claim.sub', true), ''),
           (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
         ), '')::uuid
$$;

grant usage on schema public, auth, storage to anon, authenticated, service_role;
grant select on auth.users to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 1 · PROFILES
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id                uuid primary key,
  username          text,
  access_restricted boolean not null default false,
  created_at        timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2 · REPORTS — DDL real (paquete P0 §2), sin case_id/closed_at:
--     esas dos columnas las añade el sustrato del paquete.
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.reports (
  id                 uuid primary key default gen_random_uuid(),
  reporter_id        uuid not null references public.profiles(id) on delete cascade,
  target_type        text not null check (target_type in ('profile','opin','comment','message')),
  target_id          uuid not null,
  target_user_id     uuid,
  category           text not null check (char_length(category) between 1 and 40),
  details            text not null default '' check (char_length(details) <= 2000),
  status             text not null default 'received'
                     check (status in ('received','reviewing','closed')),
  client_mutation_id text,
  created_at         timestamptz not null default now()
);

create index if not exists reports_reporter_created_idx
  on public.reports (reporter_id, created_at desc);

create unique index if not exists reports_client_mutation_uidx
  on public.reports (reporter_id, client_mutation_id)
  where client_mutation_id is not null;

alter table public.reports enable row level security;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3 · PRODUCT_RULES — DDL real (APP_RULES -> SAFETY)
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.product_rules (
  revision            text primary key
                      check (revision ~ '^[A-Za-z0-9._-]{1,64}$'),
  opin_body_min       integer not null check (opin_body_min >= 1),
  opin_body_max       integer not null check (opin_body_max >= opin_body_min),
  comment_body_min    integer not null check (comment_body_min >= 1),
  comment_body_max    integer not null check (comment_body_max >= comment_body_min),
  request_message_max integer not null check (request_message_max between 0 and 2000),
  page_limit_max      integer not null check (page_limit_max between 1 and 100),
  reactions           text[]  not null check (cardinality(reactions) between 0 and 12),
  report_categories   text[]  not null check (cardinality(report_categories) between 1 and 20),
  rates               jsonb   not null default '{}'::jsonb
                      check (jsonb_typeof(rates) = 'object'),
  is_active           boolean not null default false,
  created_at          timestamptz not null default now()
);

create unique index if not exists product_rules_one_active
  on public.product_rules (is_active) where is_active;

insert into public.product_rules
  (revision, opin_body_min, opin_body_max, comment_body_min, comment_body_max,
   request_message_max, page_limit_max, reactions, report_categories, is_active)
values
  ('qa-r2', 1, 2000, 1, 800, 500, 50, array['like','useful'],
   array['harassment','hate','spam','minor_safety'], true);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4 · NOTIFICATIONS + notification_emit PRE-PAQUETE (15 eventos)
--     El sustrato lo sustituye por el de 18; el rollback debe restaurar ESTE.
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.notifications (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null,
  actor_id      uuid,
  type          text not null,
  category      text,
  title         text,
  message       text,
  body          text,
  intent        jsonb,
  dedupe_key    text,
  resource_type text,
  resource_id   uuid,
  read_at       timestamptz,
  created_at    timestamptz not null default now()
);
create unique index if not exists notifications_dedupe_uidx
  on public.notifications (user_id, dedupe_key) where dedupe_key is not null;

create or replace function public.notification_emit(
  p_user_id uuid, p_actor_id uuid, p_event text, p_category text, p_title text,
  p_body text, p_intent jsonb default null, p_resource_type text default null,
  p_resource_id uuid default null, p_dedupe_key text default null
) returns uuid language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_id    uuid;
  v_kind  text;
  v_events constant text[] := array[
    'private_message','private_request_received','private_request_accepted',
    'private_request_rejected','opin_comment','opin_reply','opin_reaction',
    'essence_reply','essence_like','essence_repost','photo_reveal_request',
    'photo_reveal_granted','photo_reveal_rejected','album_access_changed',
    'system_notification'];                       -- 15: faltan los 3 de moderación/reporte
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
  insert into public.notifications
    (user_id, actor_id, type, category, title, message, body, intent, dedupe_key, resource_type, resource_id)
  values
    (p_user_id, p_actor_id, p_event, p_category, p_title, p_body, p_body, p_intent, p_dedupe_key, p_resource_type, p_resource_id)
  returning id into v_id;
  return v_id;
end $fn$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5 · SAFETY.REPORT — ESCRITOR REAL, copiado literal del paquete P0.
--     Es la pieza que el gate prohíbe sustituir por un fixture que inserte
--     vocabulario normalizado: el defecto AMD-01 sólo aparece si se usa éste.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.safety_report_status(p_status text)
returns text language sql immutable as $$
  select case p_status
           when 'open'      then 'received'
           when 'reviewing' then 'reviewing'
           when 'resolved'  then 'closed'
           when 'dismissed' then 'closed'
           when 'received'  then 'received'
           when 'closed'    then 'closed'
           else 'received'
         end;
$$;

create or replace function public.safety_report(
  p_target_type text, p_target_id uuid, p_category text,
  p_details text, p_client_mutation_id text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_actor       uuid := auth.uid();
  v_categories  text[];
  v_row         public.reports%rowtype;
  v_details     text := left(btrim(coalesce(p_details, '')), 2000);
  v_target_user uuid;
begin
  if v_actor is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if p_target_type is null or p_target_type not in ('profile','opin','comment','message') then
    raise exception 'INVALID_INPUT: target_type';
  end if;
  if p_target_id is null then
    raise exception 'INVALID_INPUT: target_id';
  end if;
  select report_categories into v_categories
    from public.product_rules where is_active;
  if v_categories is null or not (p_category = any (v_categories)) then
    raise exception 'INVALID_INPUT: categoria no declarada en product_rules';
  end if;
  if p_client_mutation_id is null or char_length(btrim(p_client_mutation_id)) between 0 and 7 then
    raise exception 'INVALID_INPUT: client_mutation_id';
  end if;
  v_target_user := case when p_target_type = 'profile' then p_target_id else null end;
  insert into public.reports (
    reporter_id, target_type, target_id, target_user_id,
    category, details, client_mutation_id
  ) values (
    v_actor, p_target_type, p_target_id, v_target_user,
    p_category, v_details, btrim(p_client_mutation_id)
  )
  on conflict (reporter_id, client_mutation_id)
    where client_mutation_id is not null
  do update set
    target_type  = excluded.target_type,
    target_id    = excluded.target_id,
    target_user_id = excluded.target_user_id,
    category     = excluded.category,
    details      = excluded.details
  returning * into v_row;
  return jsonb_build_object(
    'id',        v_row.id,
    'createdAt', v_row.created_at,
    'status',    public.safety_report_status(v_row.status)
  );
end;
$$;

revoke all on table public.reports from public, anon, authenticated;
grant select on table public.reports to authenticated;
revoke all on function public.safety_report(text, uuid, text, text, text) from public, anon;
grant execute on function public.safety_report(text, uuid, text, text, text) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6 · IS_ELIGIBLE — aquí se modela SÓLO el término access_restricted del
--     is_eligible real (V2_P0_ART05 §6), que además exige perfil completo,
--     onboarding cerrado y versión de normas vigente. Se declara el recorte:
--     el paquete de moderación sólo puede influir en este término, y es el
--     término que este harness mide.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.is_eligible(p_profile_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select not p.access_restricted from public.profiles p where p.id = p_profile_id), false);
$$;
grant execute on function public.is_eligible(uuid) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 7 · CONTENIDO — sólo autoría, lo mínimo para resolver el autor del target
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.opin_posts (
  id                uuid primary key default gen_random_uuid(),
  author_profile_id uuid not null references public.profiles(id),
  body              text not null default 'fixture'
);
create table if not exists public.opin_comments (
  id                uuid primary key default gen_random_uuid(),
  post_id           uuid not null references public.opin_posts(id),
  author_profile_id uuid not null references public.profiles(id),
  body              text not null default 'fixture'
);
create table if not exists public.private_messages (
  id                uuid primary key default gen_random_uuid(),
  conversation_id   uuid not null,
  sender_profile_id uuid not null references public.profiles(id),
  body              text not null default 'fixture',
  created_at        timestamptz not null default now()
);
-- public.public_messages NO existe a propósito: prueba la rama de respaldo
-- de moderation_target_author (to_regclass nulo -> sin excepción).

-- ─────────────────────────────────────────────────────────────────────────────
-- 8 · ACCESO: los RPC del paquete se invocan como `authenticated`
-- ─────────────────────────────────────────────────────────────────────────────
grant usage on schema public to authenticated;
grant select, insert on public.profiles to authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 9 · ONBOARDING / RECIBOS (necesario para V2_LEGAL_ACCEPTANCE_QA_CANDIDATE_R1)
--     DDL e implementación REALES de V2_P0_ART05_ONBOARDING_R1, recortadas a
--     lo que el candidato legal toca. El pipeline de foto se emula con una
--     tabla mínima: aquí no se certifica foto, sólo aceptación legal.
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.profiles
  add column if not exists is_guest                    boolean not null default false,
  add column if not exists display_name                text,
  add column if not exists community_policy_accepted_at timestamptz,
  add column if not exists community_policy_version     text,
  add column if not exists age_rule_version             text;

create table if not exists public.platform_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (key, value) values
  ('community_policy', '{"version": "2026-10-28"}'::jsonb),
  ('age_rule',         '{"version": "18_PLUS_V1"}'::jsonb)
on conflict (key) do nothing;

create or replace function public.current_policy_version()
returns text language sql stable security definer set search_path = public as $$
  select value->>'version' from public.platform_settings where key = 'community_policy'
$$;

create or replace function public.current_age_rule_version()
returns text language sql stable security definer set search_path = public as $$
  select value->>'version' from public.platform_settings where key = 'age_rule'
$$;

create table if not exists public.onboarding_policy_receipts (
  user_id            uuid primary key references public.profiles(id) on delete cascade,
  policy_version     text not null,
  age_rule_version   text not null,
  age_attestation    boolean not null default true check (age_attestation),
  accepted_at        timestamptz not null default now(),
  client_mutation_id text not null
);
alter table public.onboarding_policy_receipts enable row level security;
revoke all on table public.onboarding_policy_receipts from public, anon, authenticated;

create table if not exists public.profile_photo_versions (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid not null references public.profiles(id) on delete cascade,
  version_no     integer not null default 1,
  state          text not null default 'ready'
                 check (state in ('pending_upload','processing','ready','failed','retired')),
  created_at     timestamptz not null default now()
);

create or replace function public.onboarding_requirement_state(p_uid uuid)
returns table (key text, satisfied boolean, required_version text)
language sql stable security definer set search_path = public as $$
  select 'auth_confirmation'::text,
         exists (select 1 from auth.users u
                  where u.id = p_uid and u.email_confirmed_at is not null),
         null::text
  union all
  select 'age'::text,
         exists (select 1 from public.onboarding_policy_receipts r
                  where r.user_id = p_uid
                    and r.age_attestation
                    and r.age_rule_version = public.current_age_rule_version()),
         public.current_age_rule_version()
  union all
  select 'policy'::text,
         exists (select 1 from public.onboarding_policy_receipts r
                  where r.user_id = p_uid
                    and r.policy_version = public.current_policy_version()),
         public.current_policy_version()
  union all
  select 'photo'::text,
         exists (select 1 from public.profile_photo_versions v
                  where v.profile_id = p_uid and v.state = 'ready'),
         null::text;
$$;

create or replace function public.onboarding_get_state()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_reqs jsonb;
  v_ready boolean := true;
  v_complete boolean;
  v_confirmed boolean;
  v_stage text;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'key', rs.key, 'satisfied', rs.satisfied,
           'requiredVersion', rs.required_version) order by rs.key), '[]'::jsonb)
    into v_reqs from public.onboarding_requirement_state(v_uid) rs;
  select bool_and(rs.satisfied) into v_ready from public.onboarding_requirement_state(v_uid) rs;
  select rs.satisfied into v_confirmed from public.onboarding_requirement_state(v_uid) rs
   where rs.key = 'auth_confirmation';
  v_complete := coalesce(v_ready, false);
  if v_confirmed is not true then
    v_stage := 'auth_confirmation';
  elsif not exists (select 1 from public.onboarding_policy_receipts r
                     where r.user_id = v_uid
                       and r.policy_version = public.current_policy_version()
                       and r.age_rule_version = public.current_age_rule_version()
                       and r.age_attestation) then
    v_stage := 'age_policy';
  elsif v_complete then
    v_stage := 'complete';
  else
    v_stage := 'photo';
  end if;
  return jsonb_build_object('stage', v_stage, 'requirements', v_reqs,
                            'canComplete', coalesce(v_ready, false) and not v_complete);
end;
$$;
