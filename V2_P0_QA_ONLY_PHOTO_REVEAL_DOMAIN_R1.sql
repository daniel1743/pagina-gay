-- ============================================================================
-- ARTIFACT_ID:        V2-P0-QA-ONLY-PHOTO-REVEAL-DOMAIN-R1
-- GATE:               V2_P0_PHOTO_PRIVACY_REVEAL_QA_CERTIFICATION_R1
-- TARGET:             QA lbabocnkvdxjuddbaarn  (ÚNICO)
-- PRODUCTION:         PROHIBIDA (el guard §0 aborta allí)
-- STATUS:             PREPARED_NOT_EXECUTED
--
-- QUÉ ES:
--   Diferencial QA_ONLY que completa el dominio FOTO + PRIVACIDAD + REVEAL que
--   el QA canónico NO tiene. Medido en vivo el 2026-10-29:
--     * profile_photo_versions + buckets profile-original/profile-blurred : YA EXISTEN (R4)
--     * photo_get_rules                                                   : YA EXISTE (ART03)
--     * photo_begin_upload / _activate / _fail / _cancel / _get_operation : AUSENTES
--     * photo_reveal_requests / photo_reveal_events                        : AUSENTES
--     * photo_request_reveal / _respond_ / _cancel_ / _revoke_ / _list_    : AUSENTES
--     * photo_authorize_original                                          : AUSENTE
--
-- CORRECCIONES RESPECTO DE LOS BORRADORES agent1 (001/002):
--   C1  photo_authorize_original era IMPOSIBLE de satisfacer: exigía rol
--       service_role Y (viewer_profile_id = auth.uid()). El JWT de service_role
--       no lleva `sub`, así que auth.uid() es NULL y la función nunca devolvía
--       fila. R1 recibe el viewer como parámetro explícito del llamador de
--       confianza (p_viewer_profile_id).
--   C2  El chequeo de rol por `request.jwt.claim.role` es frágil en PostgREST
--       moderno (puede venir vacío; el claim vive en `request.jwt.claims`).
--       R1 usa `auth.role()`, que resuelve ambas formas.
--   C3  photo.activate del contrato NO recibe rutas de derivado. Un RPC que
--       aceptase rutas del cliente permitiría activar una foto sin blur real.
--       R1 separa: `photo_activate` (cliente, dueño) sólo pasa a `processing`
--       y avisa al worker; `photo_set_derivative` (service_role) es la única
--       puerta a `ready`.
--   C4  Las mutaciones de reveal no llevaban `expected_revision`, aunque
--       `RequestDecision` del contrato la exige (ports.ts:9). R1 la aplica.
--   C5  `photo_request_reveal` no comprobaba elegibilidad del actor. R1 la
--       exige (ONBOARDING_REQUIRED), como ART07.
--   C6  Los RPC de reveal devuelven ahora el VM del contrato (jsonb), no una
--       tabla plana, para que el adaptador no tenga que reinterpretar campos.
--
-- GARANTÍAS:
--   * Idempotente: `if not exists` / `create or replace` / `drop trigger if exists`.
--   * fail-closed: sin interlock no corre; sin prerequisitos no corre.
--   * Cero mutaciones en Notifications.
--   * Cero privilegios nuevos para anon. RLS activa + ACL revocada =
--     service_role es el único rol con acceso directo a las tablas de reveal.
--   * photo_authorize_original NO tiene EXECUTE para anon/authenticated.
--
-- ORDEN: ejecutar DESPUÉS de R4 + ART02 + ART03 + ART05 (todos ya en QA).
-- VERIFIER: V2_P0_QA_ONLY_PHOTO_REVEAL_VERIFIER_R1_READ_ONLY.sql
-- ROLLBACK: V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1_ROLLBACK.sql
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. INTERLOCK + PRECONDICIONES (fail-closed)
--    El `select set_config` debe ir en el MISMO batch que el resto.
--    Si se pega sólo este archivo, ya lo incluye.
-- ---------------------------------------------------------------------------
select set_config('p0.confirm_target', 'lbabocnkvdxjuddbaarn', false);

do $$
declare
  v_target text := current_setting('p0.confirm_target', true);
  v_missing text[] := '{}';
begin
  if coalesce(v_target, '') = '' then
    raise exception 'P0_ABORT[interlock]: falta set_config(''p0.confirm_target'',''lbabocnkvdxjuddbaarn'',false) en el mismo batch';
  end if;
  if v_target <> 'lbabocnkvdxjuddbaarn' then
    raise exception 'P0_ABORT[target]: % no es el QA canónico (lbabocnkvdxjuddbaarn). Abortado.', v_target;
  end if;

  -- Producción tiene 1 bucket y NO tiene profile-original. QA sí.
  if to_regclass('storage.buckets') is null
     or not exists (select 1 from storage.buckets where id = 'profile-original') then
    raise exception 'P0_ABORT[no es el QA canónico]: falta el bucket profile-original';
  end if;

  if to_regclass('public.profile_photo_versions') is null then v_missing := v_missing || 'public.profile_photo_versions'; end if;
  if to_regclass('public.profiles')              is null then v_missing := v_missing || 'public.profiles'; end if;
  if to_regclass('public.blocks')                is null then v_missing := v_missing || 'public.blocks (ART02 SAFETY)'; end if;
  if to_regclass('public.platform_settings')     is null then v_missing := v_missing || 'public.platform_settings (ART03)'; end if;
  if to_regclass('public.product_rules')         is null then v_missing := v_missing || 'public.product_rules (ART01)'; end if;
  if to_regprocedure('public.is_eligible(uuid)')      is null then v_missing := v_missing || 'public.is_eligible(uuid) (ART05)'; end if;
  if to_regprocedure('public.person_card(uuid)')      is null then v_missing := v_missing || 'public.person_card(uuid) (ART06)'; end if;
  if to_regprocedure('public.current_policy_version()') is null then v_missing := v_missing || 'public.current_policy_version()'; end if;

  if array_length(v_missing, 1) > 0 then
    raise exception 'P0_ABORT[prerequisitos]: faltan %', array_to_string(v_missing, ' | ');
  end if;

  -- Si el dominio ya existe, exigir la MISMA forma (no pisar otra implementación).
  if to_regclass('public.photo_reveal_requests') is not null then
    if not exists (select 1 from information_schema.columns
                    where table_schema='public' and table_name='photo_reveal_requests'
                      and column_name='photo_version_id') then
      raise exception 'P0_ABORT[conflicto]: photo_reveal_requests existe con otra forma. Detenerse y reportar; no borrar.';
    end if;
  end if;
end $$;

begin;

-- ============================================================================
-- 1. CICLO DE VIDA DE LA FOTO (ART-PHOTO-001, corregido C3)
-- ============================================================================

-- 1.1 Una sola operación en vuelo por perfil.
create unique index if not exists profile_photo_one_inflight
  on public.profile_photo_versions (profile_id)
  where state in ('pending_upload', 'processing');

-- 1.2 Reglas de foto, leídas de la fuente única (ART03), nunca duplicadas.
create or replace function public.photo_rules()
returns public.platform_settings
language sql
stable
security definer
set search_path = public
as $$
  select * from public.platform_settings where key = 'photo_rules';
$$;

revoke all on function public.photo_rules() from public, anon;
grant execute on function public.photo_rules() to authenticated, service_role;

-- 1.3 beginUpload: crea (o reutiliza) la fila y devuelve la ruta exacta.
create or replace function public.photo_begin_upload(p_byte_size integer, p_mime text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_rules  jsonb;
  v_max    integer;
  v_mimes  text[];
  v_ext    text;
  v_row    public.profile_photo_versions%rowtype;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;

  select value into v_rules from public.platform_settings where key = 'photo_rules';
  if v_rules is null then raise exception 'BACKEND_NOT_READY: photo_rules'; end if;

  v_max := least(coalesce((v_rules->>'maxBytes')::integer, 10485760), 10485760);
  v_mimes := coalesce(
               (select array_agg(x) from jsonb_array_elements_text(v_rules->'mimeTypes') x),
               array['image/jpeg','image/png','image/webp']);

  if p_mime is null or not (p_mime = any (v_mimes)) then raise exception 'INVALID_MIME'; end if;
  if p_byte_size is null or p_byte_size < 1 or p_byte_size > v_max then raise exception 'INVALID_SIZE'; end if;

  v_ext := case p_mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' else 'webp' end;

  -- Serializa contra sí mismo: dos beginUpload concurrentes no comparten version_no.
  perform 1 from public.profiles where id = v_uid for update;
  if not found then raise exception 'NOT_FOUND: profile'; end if;

  -- Una operación en curso no admite otra: el índice parcial lo impediría con 23505.
  if exists (select 1 from public.profile_photo_versions
              where profile_id = v_uid and state = 'processing') then
    raise exception 'PHOTO_IN_PROGRESS';
  end if;

  -- Reutiliza la operación en vuelo (idempotente ante doble clic).
  select * into v_row
    from public.profile_photo_versions
   where profile_id = v_uid and state = 'pending_upload'
   order by created_at desc limit 1;

  if v_row.id is not null then
    if v_row.original_mime <> p_mime or v_row.original_bytes <> p_byte_size then
      update public.profile_photo_versions
         set original_mime = p_mime, original_bytes = p_byte_size
       where id = v_row.id;
    end if;
    return jsonb_build_object(
      'operationId', v_row.id,
      'photoVersion', v_row.id,
      'state', 'pending_upload',
      'presentation', jsonb_build_object('kind','none','alt','','photoVersion',null),
      'error', null,
      'uploadBucket', v_row.original_bucket,
      'uploadPath', v_row.original_path,
      'uploadToken', null);
  end if;

  insert into public.profile_photo_versions
    (profile_id, version_no, state, original_path, original_mime, original_bytes)
  values (
    v_uid,
    (select coalesce(max(version_no), 0) + 1 from public.profile_photo_versions where profile_id = v_uid),
    'pending_upload',
    v_uid::text || '/' || gen_random_uuid()::text || '/original.' || v_ext,
    p_mime,
    p_byte_size)
  returning * into v_row;

  return jsonb_build_object(
    'operationId', v_row.id,
    'photoVersion', v_row.id,
    'state', 'pending_upload',
    'presentation', jsonb_build_object('kind','none','alt','','photoVersion',null),
    'error', null,
    'uploadBucket', v_row.original_bucket,
    'uploadPath', v_row.original_path,
    'uploadToken', null);
end $$;

-- 1.4 activate (cliente, dueño): pending_upload → processing + aviso al worker.
--     No acepta rutas: el derivado lo pone el servidor (C3).
create or replace function public.photo_activate(
  p_operation_id uuid,
  p_expected_photo_version uuid,
  p_client_mutation_id text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_row     public.profile_photo_versions%rowtype;
  v_current uuid;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;

  select * into v_row
    from public.profile_photo_versions
   where id = p_operation_id and profile_id = v_uid
   for update;

  if v_row.id is null then raise exception 'NOT_FOUND: photo operation'; end if;

  -- Concurrencia optimista sobre la versión vigente.
  select v.id into v_current
    from public.profile_photo_versions v
   where v.profile_id = v_uid and v.state = 'ready' limit 1;

  if coalesce(v_current, '00000000-0000-0000-0000-000000000000'::uuid)
     <> coalesce(p_expected_photo_version, '00000000-0000-0000-0000-000000000000'::uuid) then
    raise exception 'PHOTO_VERSION_CHANGED';
  end if;

  if v_row.state = 'ready' then
    return public.photo_operation_vm(v_row);
  end if;
  if v_row.state not in ('pending_upload', 'processing') then
    raise exception 'INVALID_STATE: %', v_row.state;
  end if;

  -- El objeto tiene que estar realmente en el bucket privado del dueño.
  if not exists (
    select 1 from storage.objects o
     where o.bucket_id = v_row.original_bucket
       and o.name = v_row.original_path
       and (o.owner is null or o.owner = v_uid)) then
    raise exception 'UPLOAD_NOT_FOUND';
  end if;

  if v_row.state = 'pending_upload' then
    update public.profile_photo_versions
       set state = 'processing'
     where id = v_row.id
    returning * into v_row;
    perform pg_notify('photo_processing', v_row.id::text);
  end if;

  return public.photo_operation_vm(v_row);
end $$;

-- 1.5 Derivado listo (service_role): ÚNICA puerta a `ready`.
create or replace function public.photo_set_derivative(
  p_version_id uuid,
  p_blurred_path text,
  p_blurred_bytes integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'FORBIDDEN'; end if;
  if p_blurred_path is null or char_length(p_blurred_path) not between 1 and 500 then
    raise exception 'INVALID_INPUT: blurred_path';
  end if;
  if p_blurred_bytes is null or p_blurred_bytes < 1 or p_blurred_bytes > 4194304 then
    raise exception 'INVALID_INPUT: blurred_bytes';
  end if;

  -- Retira la versión vigente anterior: el trigger de retiro invalida sus grants.
  update public.profile_photo_versions
     set state = 'retired', retired_at = now()
   where profile_id = (select profile_id from public.profile_photo_versions where id = p_version_id)
     and state = 'ready'
     and id <> p_version_id;

  update public.profile_photo_versions
     set state = 'ready',
         blurred_bucket = 'profile-blurred',
         blurred_path = p_blurred_path,
         blurred_bytes = p_blurred_bytes,
         ready_at = now(),
         process_error = null
   where id = p_version_id and state = 'processing';

  if not found then raise exception 'PHOTO_VERSION_CHANGED'; end if;
end $$;

-- 1.6 Fallo de procesado (service_role).
create or replace function public.photo_fail(p_version_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'FORBIDDEN'; end if;
  update public.profile_photo_versions
     set state = 'failed',
         process_error = left(coalesce(p_reason, 'processing_failed'), 200)
   where id = p_version_id and state in ('pending_upload', 'processing');
end $$;

-- 1.7 cancel (dueño, antes de ready).
create or replace function public.photo_cancel(
  p_operation_id uuid,
  p_client_mutation_id text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.profile_photo_versions%rowtype;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;

  update public.profile_photo_versions
     set state = 'failed', process_error = 'cancelled_by_owner'
   where id = p_operation_id
     and profile_id = v_uid
     and state in ('pending_upload', 'processing')
  returning * into v_row;

  if v_row.id is null then
    select * into v_row from public.profile_photo_versions
     where id = p_operation_id and profile_id = v_uid;
    if v_row.id is null then raise exception 'NOT_FOUND'; end if;
  end if;

  return public.photo_operation_vm(v_row);
end $$;

-- 1.8 VM de operación (forma PhotoOperation del contrato).
create or replace function public.photo_operation_vm(p_row public.profile_photo_versions)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_pres jsonb;
begin
  if p_row.state = 'ready' then
    v_pres := jsonb_build_object(
      'kind', 'blurred',
      'alt', coalesce((select display_name from public.profiles where id = p_row.profile_id), ''),
      'photoVersion', p_row.id,
      'presentationHandle', 'pv:' || p_row.id::text,
      'canRequestReveal', false,          -- es la foto propia
      'revealState', 'none',
      'canOpenOriginal', p_row.profile_id = v_uid);
  else
    v_pres := jsonb_build_object('kind','none','alt','','photoVersion',null);
  end if;

  return jsonb_build_object(
    'operationId', p_row.id,
    'photoVersion', p_row.id,
    'state', p_row.state,
    'presentation', v_pres,
    'error', case when p_row.state = 'failed'
                  then jsonb_build_object('code','PHOTO_FAILED','message', coalesce(p_row.process_error,'processing_failed'))
                  else null end);
end $$;

-- 1.9 getOperation (dueño).
create or replace function public.photo_get_operation(p_operation_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.profile_photo_versions%rowtype;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_row from public.profile_photo_versions
   where id = p_operation_id and profile_id = v_uid;
  if v_row.id is null then raise exception 'NOT_FOUND'; end if;
  return public.photo_operation_vm(v_row);
end $$;

-- ============================================================================
-- 2. DOMINIO DE REVEAL (ART-PHOTO-002, corregido)
-- ============================================================================

create table if not exists public.photo_reveal_requests (
  id                 uuid primary key default gen_random_uuid(),
  owner_profile_id   uuid not null references public.profiles(id) on delete cascade,
  viewer_profile_id  uuid not null references public.profiles(id) on delete cascade,
  photo_version_id   uuid not null references public.profile_photo_versions(id) on delete cascade,
  state              text not null default 'pending'
                     check (state in ('pending','granted','rejected','revoked','invalidated','expired')),
  message            text check (message is null or char_length(message) <= 140),
  revision           integer not null default 1,
  requested_at       timestamptz not null default now(),
  decided_at         timestamptz,
  expires_at         timestamptz,
  invalidated_reason text,
  last_client_mutation_id text,
  check (owner_profile_id <> viewer_profile_id)
);

create unique index if not exists photo_reveal_one_pending
  on public.photo_reveal_requests (owner_profile_id, viewer_profile_id, photo_version_id)
  where state = 'pending';

create unique index if not exists photo_reveal_one_granted
  on public.photo_reveal_requests (owner_profile_id, viewer_profile_id, photo_version_id)
  where state = 'granted';

create index if not exists photo_reveal_by_owner
  on public.photo_reveal_requests (owner_profile_id, state, requested_at desc);
create index if not exists photo_reveal_by_viewer
  on public.photo_reveal_requests (viewer_profile_id, state, requested_at desc);

create table if not exists public.photo_reveal_events (
  id               bigserial primary key,
  request_id       uuid references public.photo_reveal_requests(id) on delete set null,
  actor_profile_id uuid not null references public.profiles(id) on delete cascade,
  action           text not null
                   check (action in ('request','grant','reject','cancel','revoke','invalidate','read_original')),
  target_revision  integer,
  created_at       timestamptz not null default now()
);

create index if not exists photo_reveal_events_by_request
  on public.photo_reveal_events (request_id, created_at desc);

alter table public.photo_reveal_requests enable row level security;
alter table public.photo_reveal_events   enable row level security;

-- Sin acceso directo de cliente: sólo RPC security definer y service_role.
revoke all on table public.photo_reveal_requests from public, anon, authenticated;
revoke all on table public.photo_reveal_events   from public, anon, authenticated;
grant all on table public.photo_reveal_requests to service_role;
grant all on table public.photo_reveal_events   to service_role;

-- ============================================================================
-- 3. AUDITORÍA E INVALIDACIÓN
-- ============================================================================

create or replace function public.photo_reveal_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare v_action text;
begin
  v_action := case
    when tg_op = 'INSERT'                      then 'request'
    when new.state = 'granted' and old.state is distinct from 'granted' then 'grant'
    when new.state = 'rejected' and old.state is distinct from 'rejected' then 'reject'
    when new.state = 'revoked'                 then 'revoke'
    when new.state = 'invalidated'             then 'invalidate'
    else null end;

  if v_action is not null then
    insert into public.photo_reveal_events (request_id, actor_profile_id, action, target_revision)
    values (new.id,
            coalesce(auth.uid(),
                     case when tg_op = 'INSERT' then new.viewer_profile_id else new.owner_profile_id end),
            v_action, new.revision);
  end if;
  return new;
end $$;

drop trigger if exists photo_reveal_audit_trg on public.photo_reveal_requests;
create trigger photo_reveal_audit_trg
  after insert or update of state on public.photo_reveal_requests
  for each row execute function public.photo_reveal_audit();

-- Retirar una versión invalida todo grant/pending atado a ELLA.
create or replace function public.photo_invalidate_on_version_retire()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.state = 'retired' and old.state is distinct from 'retired' then
    update public.photo_reveal_requests
       set state = 'invalidated',
           invalidated_reason = 'photo_replaced',
           decided_at = now(),
           revision = revision + 1
     where photo_version_id = new.id
       and state in ('pending','granted');
  end if;
  return new;
end $$;

drop trigger if exists photo_invalidate_on_retire_trg on public.profile_photo_versions;
create trigger photo_invalidate_on_retire_trg
  after update of state on public.profile_photo_versions
  for each row execute function public.photo_invalidate_on_version_retire();

-- Bloquear invalida en ambos sentidos. Desbloquear NO resucita nada:
-- no hay trigger en DELETE y el estado `invalidated` es terminal.
create or replace function public.photo_invalidate_on_block()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.photo_reveal_requests
     set state = 'invalidated',
         invalidated_reason = 'blocked',
         decided_at = now(),
         revision = revision + 1
   where state in ('pending','granted')
     and ((owner_profile_id = new.blocker_id and viewer_profile_id = new.blocked_id)
       or (owner_profile_id = new.blocked_id and viewer_profile_id = new.blocker_id));
  return new;
end $$;

drop trigger if exists photo_invalidate_on_block_trg on public.blocks;
create trigger photo_invalidate_on_block_trg
  after insert on public.blocks
  for each row execute function public.photo_invalidate_on_block();

-- ============================================================================
-- 4. RPC DE REVEAL
-- ============================================================================

-- 4.1 VM del contrato (RevealRequestVM).
create or replace function public.photo_reveal_vm(
  p_row public.photo_reveal_requests,
  p_viewer uuid,
  p_direction text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_counterpart uuid;
  v_card jsonb;
begin
  v_counterpart := case when p_direction = 'incoming'
                        then p_row.viewer_profile_id else p_row.owner_profile_id end;
  v_card := public.person_card(v_counterpart);

  return jsonb_build_object(
    'id', p_row.id,
    'direction', p_direction,
    'counterparty', v_card,
    'photoVersion', p_row.photo_version_id,
    'revision', p_row.revision::text,
    'state', p_row.state,
    'canGrant',  p_direction = 'incoming' and p_row.state = 'pending' and p_row.owner_profile_id = p_viewer,
    'canReject', p_direction = 'incoming' and p_row.state = 'pending' and p_row.owner_profile_id = p_viewer,
    'canCancel', p_direction = 'outgoing' and p_row.state = 'pending' and p_row.viewer_profile_id = p_viewer,
    'canRevoke', p_row.state = 'granted'
                 and (p_row.owner_profile_id = p_viewer or p_row.viewer_profile_id = p_viewer),
    'requestedAt', p_row.requested_at,
    'expiresAt', p_row.expires_at);
end $$;

-- 4.2 requestReveal (viewer elegible).
create or replace function public.photo_request_reveal(
  p_profile_id uuid,
  p_photo_version_id uuid,
  p_message text,
  p_client_mutation_id text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid  uuid := auth.uid();
  v_row  public.photo_reveal_requests%rowtype;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  if not public.is_eligible(v_uid) then raise exception 'ONBOARDING_REQUIRED'; end if;
  if p_profile_id is null or p_profile_id = v_uid then raise exception 'INVALID_INPUT: target'; end if;

  if exists (select 1 from public.blocks b
              where (b.blocker_id = p_profile_id and b.blocked_id = v_uid)
                 or (b.blocker_id = v_uid and b.blocked_id = p_profile_id)) then
    raise exception 'FORBIDDEN: blocked';
  end if;

  if not exists (select 1 from public.profile_photo_versions v
                  where v.id = p_photo_version_id
                    and v.profile_id = p_profile_id
                    and v.state = 'ready') then
    raise exception 'PHOTO_VERSION_CHANGED';
  end if;

  -- Un grant vigente ya resuelve la petición: idempotente.
  select * into v_row from public.photo_reveal_requests
   where owner_profile_id = p_profile_id
     and viewer_profile_id = v_uid
     and photo_version_id = p_photo_version_id
     and state = 'granted'
     and (expires_at is null or expires_at > now());
  if v_row.id is not null then
    return public.photo_reveal_vm(v_row, v_uid, 'outgoing');
  end if;

  insert into public.photo_reveal_requests
    (owner_profile_id, viewer_profile_id, photo_version_id, message, last_client_mutation_id)
  values (p_profile_id, v_uid, p_photo_version_id, left(p_message, 140), p_client_mutation_id)
  on conflict (owner_profile_id, viewer_profile_id, photo_version_id) where state = 'pending'
  do update set revision = public.photo_reveal_requests.revision + 1,
                message  = coalesce(excluded.message, public.photo_reveal_requests.message),
                last_client_mutation_id = excluded.last_client_mutation_id
  returning * into v_row;

  return public.photo_reveal_vm(v_row, v_uid, 'outgoing');
end $$;

-- 4.3 respondReveal (owner, grant/reject) con revisión esperada.
create or replace function public.photo_respond_reveal(
  p_request_id uuid,
  p_expected_revision integer,
  p_decision text,
  p_client_mutation_id text default null,
  p_expires_at timestamptz default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.photo_reveal_requests%rowtype;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_decision not in ('grant','reject') then raise exception 'INVALID_INPUT: decision'; end if;

  select * into v_row from public.photo_reveal_requests
   where id = p_request_id and owner_profile_id = v_uid
   for update;
  if v_row.id is null then raise exception 'NOT_FOUND'; end if;

  if v_row.state = 'granted' and p_decision = 'grant' then
    return public.photo_reveal_vm(v_row, v_uid, 'incoming');       -- idempotente
  end if;
  if v_row.state = 'rejected' and p_decision = 'reject' then
    return public.photo_reveal_vm(v_row, v_uid, 'incoming');
  end if;
  if v_row.state <> 'pending' then raise exception 'INVALID_STATE: %', v_row.state; end if;
  if p_expected_revision is distinct from v_row.revision then raise exception 'CONFLICT: revision'; end if;

  -- Conceder expone la foto: el dueño tiene que seguir elegible.
  if p_decision = 'grant' and not public.is_eligible(v_uid) then
    raise exception 'ONBOARDING_REQUIRED';
  end if;

  update public.photo_reveal_requests
     set state = case p_decision when 'grant' then 'granted' else 'rejected' end,
         decided_at = now(),
         expires_at = case p_decision when 'grant'
                        then coalesce(p_expires_at, now() + interval '7 days') else null end,
         revision = revision + 1,
         last_client_mutation_id = coalesce(p_client_mutation_id, last_client_mutation_id)
   where id = v_row.id
  returning * into v_row;

  return public.photo_reveal_vm(v_row, v_uid, 'incoming');
end $$;

-- 4.4 cancelReveal (viewer, pendiente).
create or replace function public.photo_cancel_reveal(
  p_request_id uuid,
  p_expected_revision integer,
  p_client_mutation_id text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.photo_reveal_requests%rowtype;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;

  select * into v_row from public.photo_reveal_requests
   where id = p_request_id and viewer_profile_id = v_uid
   for update;
  if v_row.id is null then raise exception 'NOT_FOUND'; end if;
  if v_row.state = 'revoked' then return public.photo_reveal_vm(v_row, v_uid, 'outgoing'); end if;
  if v_row.state <> 'pending' then raise exception 'INVALID_STATE: %', v_row.state; end if;
  if p_expected_revision is distinct from v_row.revision then raise exception 'CONFLICT: revision'; end if;

  update public.photo_reveal_requests
     set state = 'revoked', decided_at = now(), revision = revision + 1,
         last_client_mutation_id = coalesce(p_client_mutation_id, last_client_mutation_id)
   where id = v_row.id
  returning * into v_row;

  return public.photo_reveal_vm(v_row, v_uid, 'outgoing');
end $$;

-- 4.5 revokeReveal (cualquiera de las dos partes, sobre un grant).
--     Nunca se condiciona a elegibilidad: revocar es una acción de seguridad.
create or replace function public.photo_revoke_reveal(
  p_request_id uuid,
  p_expected_revision integer,
  p_client_mutation_id text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.photo_reveal_requests%rowtype;
  v_dir text;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;

  select * into v_row from public.photo_reveal_requests
   where id = p_request_id
     and (owner_profile_id = v_uid or viewer_profile_id = v_uid)
   for update;
  if v_row.id is null then raise exception 'NOT_FOUND'; end if;
  if v_row.state = 'revoked' then
    v_dir := case when v_row.owner_profile_id = v_uid then 'incoming' else 'outgoing' end;
    return public.photo_reveal_vm(v_row, v_uid, v_dir);
  end if;
  if v_row.state <> 'granted' then raise exception 'INVALID_STATE: %', v_row.state; end if;
  if p_expected_revision is distinct from v_row.revision then raise exception 'CONFLICT: revision'; end if;

  update public.photo_reveal_requests
     set state = 'revoked', decided_at = now(), revision = revision + 1,
         last_client_mutation_id = coalesce(p_client_mutation_id, last_client_mutation_id)
   where id = v_row.id
  returning * into v_row;

  v_dir := case when v_row.owner_profile_id = v_uid then 'incoming' else 'outgoing' end;
  return public.photo_reveal_vm(v_row, v_uid, v_dir);
end $$;

-- 4.6 listRevealRequests (paginado, forma Page).
create or replace function public.photo_list_reveal_requests(
  p_direction text,
  p_limit integer,
  p_cursor text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_max    integer;
  v_limit  integer;
  v_rows   jsonb;
  v_next   text;
  v_count  integer;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_direction not in ('incoming','outgoing') then raise exception 'INVALID_INPUT: direction'; end if;

  select page_limit_max into v_max from public.product_rules where is_active;
  v_limit := least(greatest(coalesce(p_limit, 20), 1), coalesce(v_max, 20));

  with picked as (
    select r.*
      from public.photo_reveal_requests r
     where ((p_direction = 'incoming' and r.owner_profile_id  = v_uid)
         or (p_direction = 'outgoing' and r.viewer_profile_id = v_uid))
       and (p_cursor is null or (r.requested_at, r.id) < (to_timestamp(split_part(p_cursor,'|',1)::double precision), split_part(p_cursor,'|',2)::uuid))
     order by r.requested_at desc, r.id desc
     limit v_limit + 1
  )
  select coalesce(jsonb_agg(public.photo_reveal_vm(p, v_uid, p_direction) order by p.requested_at desc, p.id desc), '[]'::jsonb),
         count(*)
    into v_rows, v_count
    from (select * from picked order by requested_at desc, id desc limit v_limit) p;

  if v_count = v_limit then
    select extract(epoch from requested_at)::text || '|' || id::text into v_next
      from public.photo_reveal_requests
     where id = (v_rows -> (jsonb_array_length(v_rows) - 1) ->> 'id')::uuid;
  end if;

  return jsonb_build_object('items', v_rows, 'nextCursor', v_next);
end $$;

-- ============================================================================
-- 5. AUTORIDAD DEL ORIGINAL (service_role) — corregida C1/C2
--    La llama el proceso servidor que firma la URL; nunca el cliente.
-- ============================================================================

create or replace function public.photo_authorize_original(
  p_photo_version_id uuid,
  p_viewer_profile_id uuid)
returns table (
  owner_profile_id uuid,
  original_bucket  text,
  original_path    text,
  request_id       uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.photo_reveal_requests%rowtype;
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'FORBIDDEN'; end if;
  if p_viewer_profile_id is null then raise exception 'INVALID_INPUT: viewer'; end if;

  select r.* into v_row
    from public.profile_photo_versions v
    join public.photo_reveal_requests r
      on r.photo_version_id = v.id
     and r.viewer_profile_id = p_viewer_profile_id
     and r.state = 'granted'
     and (r.expires_at is null or r.expires_at > now())
   where v.id = p_photo_version_id
     and v.state = 'ready'
     and v.profile_id = r.owner_profile_id
     and not exists (
       select 1 from public.blocks b
        where (b.blocker_id = v.profile_id and b.blocked_id = p_viewer_profile_id)
           or (b.blocker_id = p_viewer_profile_id and b.blocked_id = v.profile_id))
   limit 1;

  if v_row.id is null then
    raise exception 'NOT_AUTHORIZED';
  end if;

  -- Un actor no elegible no lee originales, aunque el grant siga vivo.
  if not public.is_eligible(p_viewer_profile_id) then
    raise exception 'ONBOARDING_REQUIRED';
  end if;

  insert into public.photo_reveal_events (request_id, actor_profile_id, action, target_revision)
  values (v_row.id, p_viewer_profile_id, 'read_original', v_row.revision);

  return query
    select v.profile_id, v.original_bucket, v.original_path, v_row.id
      from public.profile_photo_versions v
     where v.id = p_photo_version_id;
end $$;

-- ============================================================================
-- 6. PRIVILEGIOS
-- ============================================================================
revoke all on function public.photo_rules()                                  from public, anon;
revoke all on function public.photo_begin_upload(integer, text)              from public, anon;
revoke all on function public.photo_activate(uuid, uuid, text)               from public, anon;
revoke all on function public.photo_cancel(uuid, text)                       from public, anon;
revoke all on function public.photo_get_operation(uuid)                      from public, anon;
revoke all on function public.photo_request_reveal(uuid, uuid, text, text)   from public, anon;
revoke all on function public.photo_respond_reveal(uuid, integer, text, text, timestamptz) from public, anon;
revoke all on function public.photo_cancel_reveal(uuid, integer, text)       from public, anon;
revoke all on function public.photo_revoke_reveal(uuid, integer, text)       from public, anon;
revoke all on function public.photo_list_reveal_requests(text, integer, text) from public, anon;

revoke all on function public.photo_set_derivative(uuid, text, integer)      from public, anon, authenticated;
revoke all on function public.photo_fail(uuid, text)                         from public, anon, authenticated;
revoke all on function public.photo_authorize_original(uuid, uuid)           from public, anon, authenticated;

grant execute on function public.photo_begin_upload(integer, text)        to authenticated, service_role;
grant execute on function public.photo_activate(uuid, uuid, text)         to authenticated, service_role;
grant execute on function public.photo_cancel(uuid, text)                 to authenticated, service_role;
grant execute on function public.photo_get_operation(uuid)                to authenticated, service_role;
grant execute on function public.photo_request_reveal(uuid, uuid, text, text) to authenticated, service_role;
grant execute on function public.photo_respond_reveal(uuid, integer, text, text, timestamptz) to authenticated, service_role;
grant execute on function public.photo_cancel_reveal(uuid, integer, text) to authenticated, service_role;
grant execute on function public.photo_revoke_reveal(uuid, integer, text) to authenticated, service_role;
grant execute on function public.photo_list_reveal_requests(text, integer, text) to authenticated, service_role;

grant execute on function public.photo_set_derivative(uuid, text, integer) to service_role;
grant execute on function public.photo_fail(uuid, text)                    to service_role;
grant execute on function public.photo_authorize_original(uuid, uuid)      to service_role;

commit;

-- ============================================================================
-- 7. POSTCONDICIONES (abortan el batch si algo no quedó)
-- ============================================================================
do $$
declare v_fail text := '';
begin
  if to_regclass('public.photo_reveal_requests') is null then v_fail := v_fail || ' falta photo_reveal_requests;'; end if;
  if to_regclass('public.photo_reveal_events')   is null then v_fail := v_fail || ' falta photo_reveal_events;'; end if;
  if to_regprocedure('public.photo_authorize_original(uuid, uuid)') is null then v_fail := v_fail || ' falta photo_authorize_original;'; end if;
  if to_regprocedure('public.photo_set_derivative(uuid, text, integer)') is null then v_fail := v_fail || ' falta photo_set_derivative;'; end if;
  if to_regprocedure('public.photo_request_reveal(uuid, uuid, text, text)') is null then v_fail := v_fail || ' falta photo_request_reveal;'; end if;

  -- El dueño de la función (postgres) conserva EXECUTE por ser owner; lo que no
  -- puede quedar es PUBLIC (grantee 0), anon ni authenticated.
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public' and p.proname = 'photo_authorize_original'
                and (p.proacl is null or exists (
                  select 1 from aclexplode(p.proacl) a
                   where a.grantee not in (p.proowner,
                                           (select oid from pg_roles where rolname = 'service_role'))))) then
    v_fail := v_fail || ' photo_authorize_original conserva ACL fuera de service_role/owner;';
  end if;

  if v_fail <> '' then
    raise exception 'P0_PHOTO_POSTCONDICIONES_FALLAN:%', v_fail;
  end if;
  raise notice 'P0_PHOTO_POSTCONDICIONES_OK';
end $$;

-- ============================================================================
-- FUTURE_PRODUCT_RULE (documentada, NO implementada en este artefacto):
--   "rechazar jardines, arboles u objetos; exigir persona humana".
--   Requiere verificacion de contenido en el worker de derivado, no SQL.
--   No se implementa aqui por instruccion explicita del gate.
-- ============================================================================
