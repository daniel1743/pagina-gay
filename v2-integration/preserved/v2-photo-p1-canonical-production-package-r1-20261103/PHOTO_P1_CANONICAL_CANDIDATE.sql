-- ============================================================================
-- CHACTIVO V2 · PHOTO P1 · CANONICAL PRODUCTION CANDIDATE
-- Gate:    V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1
-- Target:  uvggszuvxdrdbaaedqyr  (Production)
-- Class:   CANONICAL_CANDIDATE / PREPARED_NOT_EXECUTED
-- Date:    2026-11-03
-- Base:    Photo QA certified surface
--          V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1 (26/26)
--
-- SCOPE — P1 ONLY
--   upload -> private original -> processing -> blurred derivative -> ready,
--   replacement/retirement, plus the storage needed to invalidate grants when
--   a version is replaced.
--
-- OBJECTS CREATED (exactly 4 tables)
--   storage.buckets  profile-original, profile-blurred  (private, fail-closed)
--   storage.objects  policy profile_original_owner_insert (INSERT only)
--   public.platform_settings         (photo_rules single source)
--   public.profile_photo_versions    (lifecycle)
--   public.photo_reveal_requests     (grant storage only)
--   public.photo_reveal_events       (audit storage only)
--   RPC: photo_get_rules, photo_rules, photo_begin_upload, photo_activate,
--        photo_cancel, photo_get_operation, photo_operation_vm,
--        photo_set_derivative, photo_fail
--   triggers: photo_reveal_audit, photo_invalidate_on_version_retire,
--             photo_invalidate_on_block
--
-- EXPLICITLY OUT OF SCOPE (owner: MORADO / P2)
--   is_eligible, person_card, current_policy_version, app_get_rules,
--   photo_authorize_original, photo_*_reveal RPCs, product_rules,
--   profile_privacy, presence_leases, onboarding_*, and every column of
--   public.profiles. None of them is created, altered or referenced here.
--
-- WHAT THIS MEANS FUNCTIONALLY
--   Upload, private original, processing, blurred derivative, ready and
--   replacement work. Third-party display does NOT: without P2 the blur
--   endpoint answers 403 ONBOARDING_REQUIRED and reveal RPCs do not exist.
--   That is the accepted PARTIAL state, not a defect of this migration.
--
-- DATA RULES
--   No QA fixture, row, SQL history or user object travels in this file.
--   It creates empty schema plus one configuration row (photo_rules).
--   Production receives canonical migrations only.
--
-- APPLY RULES
--   · One batch, in the authorized window, by the owner.
--   · Aborts before any DDL if the target is wrong, if anything Photo already
--     exists, or if a prerequisite is missing. A second run is a clean no-op
--     in the sense that it changes nothing and raises a named error.
--   · Postconditions run INSIDE the transaction: a failed check rolls back the
--     whole migration.
-- ============================================================================

-- Interlock de sesión: se exige el ref de Production de forma explícita.
select set_config('v2.photo.confirm_target', 'uvggszuvxdrdbaaedqyr', false);

do $$
declare
  v_target text := current_setting('v2.photo.confirm_target', true);
  v_missing text[] := '{}';
begin
  if coalesce(v_target, '') <> 'uvggszuvxdrdbaaedqyr' then
    raise exception 'PHOTO_ABORT[target]: se exige v2.photo.confirm_target=uvggszuvxdrdbaaedqyr';
  end if;

  -- Marcador de Production: user-media existe; los buckets de foto no.
  if not exists (select 1 from storage.buckets where id = 'user-media') then
    raise exception 'PHOTO_ABORT[target]: falta el bucket user-media de Production';
  end if;

  -- Fail closed: cualquier resto Photo aborta. No se reaplica a ciegas ni se
  -- "repara" un estado parcial sin decisión del dueño.
  if exists (select 1 from storage.buckets where id in ('profile-original','profile-blurred')) then
    raise exception 'PHOTO_ABORT[already-applied]: ya existe un bucket de foto';
  end if;
  if to_regclass('public.platform_settings')       is not null then
    raise exception 'PHOTO_ABORT[already-applied]: public.platform_settings ya existe';
  end if;
  if to_regclass('public.profile_photo_versions')  is not null then
    raise exception 'PHOTO_ABORT[already-applied]: public.profile_photo_versions ya existe';
  end if;
  if to_regclass('public.photo_reveal_requests')   is not null
     or to_regclass('public.photo_reveal_events')  is not null then
    raise exception 'PHOTO_ABORT[already-applied]: ya existe el dominio de reveal';
  end if;

  if to_regclass('public.profiles') is null then v_missing := v_missing || 'public.profiles'; end if;
  if to_regclass('public.blocks')   is null then v_missing := v_missing || 'public.blocks';   end if;
  if array_length(v_missing, 1) > 0 then
    raise exception 'PHOTO_ABORT[prerequisites]: faltan %', array_to_string(v_missing, ' | ');
  end if;

  -- Columnas mínimas del ciclo de vida. No se añade ninguna aquí: profiles es
  -- sustrato de MORADO.
  if not exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='profiles' and column_name='username') then
    raise exception 'PHOTO_ABORT[profiles]: falta username';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='profiles' and column_name='display_name') then
    raise exception 'PHOTO_ABORT[profiles]: falta display_name';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='profiles' and column_name='is_guest') then
    raise exception 'PHOTO_ABORT[profiles]: falta is_guest';
  end if;
end $$;

begin;

-- ---------------------------------------------------------------------------
-- 1 · Buckets privados
--     Dependencia: ninguna (Storage API).
--     RLS: las policies de storage.objects se crean en el paso 4.
--     Grants: el cliente escribe por la policy INSERT, no por grant de tabla.
--     Rollback: sólo se eliminan si están vacíos.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('profile-original', 'profile-original', false, 10485760, array['image/jpeg','image/png','image/webp']),
  ('profile-blurred',  'profile-blurred',  false,  4194304, array['image/webp','image/jpeg']);

-- ---------------------------------------------------------------------------
-- 2 · Configuración: única fuente de photo_rules
--     Dependencia: ninguna.
--     RLS: enabled, sin policy (sólo service_role).
--     Grants: all a service_role; nada a public/anon/authenticated.
--     Rollback: drop table (aborta antes si hay filas de foto).
-- ---------------------------------------------------------------------------
create table public.platform_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.platform_settings enable row level security;
revoke all on table public.platform_settings from public, anon, authenticated;
grant all  on table public.platform_settings to service_role;

insert into public.platform_settings (key, value, updated_at)
values (
  'photo_rules',
  jsonb_build_object(
    'revision',      '2026-10-28',
    'recipeVersion', 'blur-v1',
    'mimeTypes',     jsonb_build_array('image/jpeg','image/png','image/webp'),
    'maxBytes',      10485760,
    'minWidth',      320,
    'minHeight',     320,
    'maxPixels',     40000000
  ),
  now()
)
on conflict (key) do update set
  value      = excluded.value,
  updated_at = now();

create or replace function public.photo_get_rules()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_rules jsonb;
begin
  select value into v_rules
    from public.platform_settings
   where key = 'photo_rules';

  if v_rules is null then
    raise exception 'BACKEND_NOT_READY: photo_rules no esta sembrado';
  end if;

  return v_rules;
end;
$$;

revoke all on function public.photo_get_rules() from public, anon;
grant execute on function public.photo_get_rules() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3 · Tabla de versiones (ciclo de vida)
--     Dependencia: public.profiles(id), storage buckets (por CHECK de nombre).
--     RLS: enabled, sin policy (sólo service_role).
--     Grants: all a service_role; nada a public/anon/authenticated.
--     Rollback: drop table; aborta antes si hay filas.
-- ---------------------------------------------------------------------------
create table public.profile_photo_versions (
  id                uuid primary key default gen_random_uuid(),
  profile_id        uuid not null references public.profiles(id) on delete cascade,
  version_no        integer not null check (version_no > 0),
  state             text not null default 'pending_upload'
                    check (state in ('pending_upload','processing','ready','failed','retired')),
  original_bucket   text not null default 'profile-original'
                    check (original_bucket = 'profile-original'),
  original_path     text not null check (char_length(original_path) between 1 and 500),
  original_mime     text not null check (original_mime in ('image/jpeg','image/png','image/webp')),
  original_bytes    integer not null check (original_bytes between 1 and 10485760),
  blurred_bucket    text check (blurred_bucket is null or blurred_bucket = 'profile-blurred'),
  blurred_path      text check (blurred_path is null or char_length(blurred_path) between 1 and 500),
  blurred_bytes     integer check (blurred_bytes is null or blurred_bytes between 1 and 4194304),
  process_error     text,
  created_at        timestamptz not null default now(),
  ready_at          timestamptz,
  retired_at        timestamptz,
  unique (profile_id, version_no),
  unique (original_bucket, original_path),
  -- Invariante central: no existe `ready` sin derivado registrado.
  constraint ready_requires_derivative
    check (state <> 'ready' or (blurred_path is not null and blurred_bytes is not null))
);

create unique index profile_photo_one_ready
  on public.profile_photo_versions (profile_id)
  where state = 'ready';

create unique index profile_photo_one_inflight
  on public.profile_photo_versions (profile_id)
  where state in ('pending_upload', 'processing');

create index profile_photo_versions_profile_idx
  on public.profile_photo_versions (profile_id, created_at desc);

alter table public.profile_photo_versions enable row level security;
revoke all on table public.profile_photo_versions from public, anon, authenticated;
grant all on table public.profile_photo_versions to service_role;

-- ---------------------------------------------------------------------------
-- 4 · Storage RLS: dueño INSERT únicamente
--     Dependencia: auth.uid(), storage.foldername.
--     RLS: policy única; nunca SELECT/UPDATE/DELETE para el cliente.
--     Grants: ninguno al cliente sobre la tabla; el INSERT lo decide la policy.
--     Rollback: drop policy.
-- ---------------------------------------------------------------------------
create policy profile_original_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'profile-original'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- 5 · Almacenamiento de reveal (tablas + auditoría; RPC son P2)
--     Necesarias en P1 porque `photo_set_derivative` retira la versión anterior
--     y el trigger de retiro invalida los grants vivos con
--     invalidated_reason='photo_replaced'. Sin estas tablas no se conserva la
--     invalidación por reemplazo certificada en QA.
--
--     Dependencia: public.profiles(id), public.profile_photo_versions(id).
--     RLS: enabled, sin policy (sólo service_role).
--     Grants: all a service_role; secuencia incluida explícitamente.
--     Rollback: drop tablas; aborta antes si hay filas.
-- ---------------------------------------------------------------------------
create table public.photo_reveal_requests (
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

create unique index photo_reveal_one_pending
  on public.photo_reveal_requests (owner_profile_id, viewer_profile_id, photo_version_id)
  where state = 'pending';

create unique index photo_reveal_one_granted
  on public.photo_reveal_requests (owner_profile_id, viewer_profile_id, photo_version_id)
  where state = 'granted';

create index photo_reveal_by_owner
  on public.photo_reveal_requests (owner_profile_id, state, requested_at desc);
create index photo_reveal_by_viewer
  on public.photo_reveal_requests (viewer_profile_id, state, requested_at desc);

create table public.photo_reveal_events (
  id               bigserial primary key,
  request_id       uuid references public.photo_reveal_requests(id) on delete set null,
  actor_profile_id uuid not null references public.profiles(id) on delete cascade,
  action           text not null
                   check (action in ('request','grant','reject','cancel','revoke','invalidate','read_original')),
  target_revision  integer,
  created_at       timestamptz not null default now()
);

create index photo_reveal_events_by_request
  on public.photo_reveal_events (request_id, created_at desc);

-- bigserial no hereda el GRANT de la tabla; service_role necesita la secuencia.
grant usage, select on sequence public.photo_reveal_events_id_seq to service_role;

alter table public.photo_reveal_requests enable row level security;
alter table public.photo_reveal_events   enable row level security;
revoke all on table public.photo_reveal_requests from public, anon, authenticated;
revoke all on table public.photo_reveal_events   from public, anon, authenticated;
grant all on table public.photo_reveal_requests to service_role;
grant all on table public.photo_reveal_events   to service_role;

create or replace function public.photo_reveal_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare v_action text;
begin
  v_action := case
    when tg_op = 'INSERT' then 'request'
    when new.state = 'granted' and old.state is distinct from 'granted' then 'grant'
    when new.state = 'rejected' and old.state is distinct from 'rejected' then 'reject'
    when new.state = 'revoked' then 'revoke'
    when new.state = 'invalidated' then 'invalidate'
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

revoke all on function public.photo_reveal_audit() from public, anon, authenticated;

drop trigger if exists photo_reveal_audit_trg on public.photo_reveal_requests;
create trigger photo_reveal_audit_trg
  after insert or update of state on public.photo_reveal_requests
  for each row execute function public.photo_reveal_audit();

-- Invalidación por REEMPLAZO — certificada en QA (OLD_GRANT_INVALIDATED
-- reason=photo_replaced). No es la invalidación por bloqueo.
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

revoke all on function public.photo_invalidate_on_version_retire() from public, anon, authenticated;

drop trigger if exists photo_invalidate_on_retire_trg on public.profile_photo_versions;
create trigger photo_invalidate_on_retire_trg
  after update of state on public.profile_photo_versions
  for each row execute function public.photo_invalidate_on_version_retire();

-- Invalidación por BLOQUEO — NOT_CERTIFIED (ver
-- BLOCK_GRANT_INVALIDATION_TEST_PLAN.md). Sólo usa public.blocks y
-- public.photo_reveal_requests, ambos P1; no depende de P2.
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

revoke all on function public.photo_invalidate_on_block() from public, anon, authenticated;

drop trigger if exists photo_invalidate_on_block_trg on public.blocks;
create trigger photo_invalidate_on_block_trg
  after insert on public.blocks
  for each row execute function public.photo_invalidate_on_block();

-- ---------------------------------------------------------------------------
-- 6 · RPC del ciclo de vida
--     Todas security definer, search_path fijo.
--     Cliente: begin_upload, activate, cancel, get_operation.
--     Servicio: set_derivative, fail (y operation_vm interna).
-- ---------------------------------------------------------------------------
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

  perform 1 from public.profiles where id = v_uid for update;
  if not found then raise exception 'NOT_FOUND: profile'; end if;

  if exists (select 1 from public.profile_photo_versions
              where profile_id = v_uid and state = 'processing') then
    raise exception 'PHOTO_IN_PROGRESS';
  end if;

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
      'canRequestReveal', false,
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

  -- Retira la versión `ready` anterior. El trigger de retiro invalida sus grants.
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

-- ---------------------------------------------------------------------------
-- 7 · Privilegios de función
--     `photo_operation_vm` queda interna: ni cliente ni service_role directo
--     por PostgREST; sólo se invoca desde las RPC security definer.
-- ---------------------------------------------------------------------------
revoke all on function public.photo_begin_upload(integer, text) from public, anon;
revoke all on function public.photo_activate(uuid, uuid, text) from public, anon;
revoke all on function public.photo_cancel(uuid, text) from public, anon;
revoke all on function public.photo_get_operation(uuid) from public, anon;
revoke all on function public.photo_set_derivative(uuid, text, integer) from public, anon, authenticated;
revoke all on function public.photo_fail(uuid, text) from public, anon, authenticated;
revoke all on function public.photo_operation_vm(public.profile_photo_versions) from public, anon, authenticated;

grant execute on function public.photo_begin_upload(integer, text) to authenticated, service_role;
grant execute on function public.photo_activate(uuid, uuid, text) to authenticated, service_role;
grant execute on function public.photo_cancel(uuid, text) to authenticated, service_role;
grant execute on function public.photo_get_operation(uuid) to authenticated, service_role;
grant execute on function public.photo_set_derivative(uuid, text, integer) to service_role;
grant execute on function public.photo_fail(uuid, text) to service_role;

-- ---------------------------------------------------------------------------
-- 8 · Postcondiciones (DENTRO de la transacción: si fallan, rollback total)
-- ---------------------------------------------------------------------------
do $$
declare
  v_fail text := '';
  v_rules jsonb;
begin
  if (select count(*) from storage.buckets
       where id in ('profile-original','profile-blurred') and public = false) <> 2 then
    v_fail := v_fail || ' buckets privados incompletos;';
  end if;
  if (select file_size_limit from storage.buckets where id='profile-original') <> 10485760 then
    v_fail := v_fail || ' limite de profile-original;';
  end if;
  if (select file_size_limit from storage.buckets where id='profile-blurred') <> 4194304 then
    v_fail := v_fail || ' limite de profile-blurred;';
  end if;

  if to_regclass('public.platform_settings')      is null then v_fail := v_fail || ' falta platform_settings;'; end if;
  if to_regclass('public.profile_photo_versions') is null then v_fail := v_fail || ' falta profile_photo_versions;'; end if;
  if to_regclass('public.photo_reveal_requests')  is null then v_fail := v_fail || ' falta photo_reveal_requests;'; end if;
  if to_regclass('public.photo_reveal_events')    is null then v_fail := v_fail || ' falta photo_reveal_events;'; end if;

  if not exists (select 1 from pg_policies
                  where schemaname='storage' and tablename='objects'
                    and policyname='profile_original_owner_insert' and cmd='INSERT') then
    v_fail := v_fail || ' falta policy INSERT;';
  end if;
  if exists (select 1 from pg_policies
              where schemaname='storage' and tablename='objects' and cmd in ('SELECT','ALL')
                and (coalesce(qual,'') like '%profile-original%' or coalesce(qual,'') like '%profile-blurred%')) then
    v_fail := v_fail || ' policy SELECT/ALL sobre buckets de foto;';
  end if;
  if exists (select 1 from pg_policies
              where schemaname='storage' and tablename='objects' and cmd in ('UPDATE','DELETE')
                and (coalesce(qual,'') like '%profile-original%' or coalesce(qual,'') like '%profile-blurred%')) then
    v_fail := v_fail || ' policy UPDATE/DELETE sobre buckets de foto;';
  end if;

  if not exists (select 1 from pg_constraint
                  where conrelid='public.profile_photo_versions'::regclass
                    and conname='ready_requires_derivative') then
    v_fail := v_fail || ' falta ready_requires_derivative;';
  end if;
  if not exists (select 1 from pg_indexes
                  where schemaname='public' and indexname='profile_photo_one_ready') then
    v_fail := v_fail || ' falta profile_photo_one_ready;';
  end if;
  if not exists (select 1 from pg_indexes
                  where schemaname='public' and indexname='profile_photo_one_inflight') then
    v_fail := v_fail || ' falta profile_photo_one_inflight;';
  end if;

  if has_function_privilege('anon','public.photo_set_derivative(uuid,text,integer)','EXECUTE')
     or has_function_privilege('authenticated','public.photo_set_derivative(uuid,text,integer)','EXECUTE') then
    v_fail := v_fail || ' photo_set_derivative ejecutable por cliente;';
  end if;
  if has_function_privilege('anon','public.photo_fail(uuid,text)','EXECUTE')
     or has_function_privilege('authenticated','public.photo_fail(uuid,text)','EXECUTE') then
    v_fail := v_fail || ' photo_fail ejecutable por cliente;';
  end if;
  if has_function_privilege('anon','public.photo_operation_vm(public.profile_photo_versions)','EXECUTE')
     or has_function_privilege('authenticated','public.photo_operation_vm(public.profile_photo_versions)','EXECUTE') then
    v_fail := v_fail || ' photo_operation_vm ejecutable por cliente;';
  end if;
  if has_function_privilege('anon','public.photo_begin_upload(integer,text)','EXECUTE')
     or has_function_privilege('anon','public.photo_activate(uuid,uuid,text)','EXECUTE')
     or has_function_privilege('anon','public.photo_cancel(uuid,text)','EXECUTE')
     or has_function_privilege('anon','public.photo_get_operation(uuid)','EXECUTE')
     or has_function_privilege('anon','public.photo_get_rules()','EXECUTE')
     or has_function_privilege('anon','public.photo_rules()','EXECUTE') then
    v_fail := v_fail || ' alguna RPC Photo ejecutable por anon;';
  end if;

  select public.photo_get_rules() into v_rules;
  if (select count(*) from jsonb_object_keys(v_rules)) <> 7 then
    v_fail := v_fail || ' photo_get_rules no expone 7 campos;';
  end if;
  if (v_rules->>'maxBytes')::int <> 10485760 then
    v_fail := v_fail || ' maxBytes inesperado;';
  end if;
  if (v_rules->>'recipeVersion') <> 'blur-v1' then
    v_fail := v_fail || ' recipeVersion inesperado;';
  end if;

  if (select count(*) from public.profile_photo_versions
       where state='ready' and blurred_path is null) <> 0 then
    v_fail := v_fail || ' hay ready sin derivado;';
  end if;

  if v_fail <> '' then
    raise exception 'PHOTO_POSTCONDITION_FAIL:%', v_fail;
  end if;
end $$;

commit;

do $$ begin raise notice 'PHOTO_P1_CANONICAL_READY'; end $$;
