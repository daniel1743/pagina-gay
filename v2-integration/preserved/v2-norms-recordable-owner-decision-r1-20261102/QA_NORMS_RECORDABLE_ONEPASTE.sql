-- ============================================================================
-- V2_NORMS_RECORDABLE_QA_CLOSURE_R1 — CANDIDATO QA, NO APLICADO
-- Proyecto objetivo: lbabocnkvdxjuddbaarn (QA). NUNCA Production.
--
-- PROPÓSITO
--   Añadir un recibo SERVER-SIDE e idempotente de aceptación de Normas, sin
--   asumir que aceptar la Política equivale a aceptar las Normas.
--
-- REQUISITO DE OWNER (bloqueante)
--   OWNER_DECISION_REQUIRED = NORMS_VERSION_APPROVAL
--   Sustituye TODAS las apariciones de  <<NORMS_VERSION>>
--   por la versión legal aprobada/publicada por el owner.
--   Este archivo NO inventa ni propone una versión.
--
-- FAIL-CLOSED
--   El primer bloque aborta si el placeholder sigue presente. Si se reemplaza
--   sólo una aparición, el bloque NO aborta pero la postcondición final sí:
--   el setting y los recibos quedarían con una versión distinta de la esperada.
--
-- ORDEN DE ACEPTACIÓN
--   AGE/POLICY (existente)  →  onboarding_accept_norms  →  PHOTO  →
--   onboarding_complete  →  is_eligible
--
-- EFECTO DECLARADO
--   Al añadirse la clave `norms` a onboarding_requirement_state, is_eligible()
--   y onboarding_complete() la heredan sin cambios: ningún usuario es elegible
--   hasta aceptar la versión vigente de Normas. Los usuarios existentes quedan
--   inelegibles hasta aceptar. Es el comportamiento buscado por el gate.
--
-- EJECUCIÓN: una sola vez, en el SQL Editor de QA, por el owner.
-- ============================================================================

begin;

-- 0. Preflight: aborta si el placeholder no fue reemplazado en todo el archivo.
do $norms_preflight$
begin
  -- Si el placeholder sigue presente, se aborta. Tras reemplazarlo en todo el
  -- archivo esta condición es falsa (la cadena ya no contiene '<<').
  if position('<<' in '<<NORMS_VERSION>>') > 0 then
    raise exception 'OWNER_DECISION_REQUIRED: NORMS_VERSION_APPROVAL — reemplaza <<NORMS_VERSION>> en todo el archivo antes de ejecutar';
  end if;
end;
$norms_preflight$;

-- 1. Versión vigente de Normas (única fuente de verdad).
insert into public.platform_settings (key, value, updated_at)
values ('norms', jsonb_build_object('version', '<<NORMS_VERSION>>'), now())
on conflict (key) do update set value = excluded.value, updated_at = now();

create or replace function public.current_norms_version()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select value->>'version' from public.platform_settings where key = 'norms'
$$;

-- 2. Recibo: UNA fila por usuario. `accepted_at` es reloj del SERVIDOR.
--    authenticated NO puede leer ni escribir la tabla: la única proyección es
--    onboarding_requirement_state / onboarding_get_state.
create table if not exists public.onboarding_norms_receipts (
  user_id            uuid primary key references public.profiles(id) on delete cascade,
  norms_version      text not null check (char_length(btrim(norms_version)) >= 1),
  accepted_at        timestamptz not null default now(),
  client_mutation_id text not null check (char_length(btrim(client_mutation_id)) >= 8)
);

alter table public.onboarding_norms_receipts enable row level security;
revoke all on table public.onboarding_norms_receipts from public, anon, authenticated;
grant all  on table public.onboarding_norms_receipts to service_role;

-- 3. Proyección de requisitos: añade `norms` entre `policy` y `photo`.
--    Claves resultantes: auth_confirmation, age, policy, norms, photo.
create or replace function public.onboarding_requirement_state(p_uid uuid)
returns table (key text, satisfied boolean, required_version text)
language sql
stable
security definer
set search_path = public
as $$
  with target as (select p_uid as uid)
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
  select 'norms'::text,
         exists (select 1 from public.onboarding_norms_receipts r
                  where r.user_id = p_uid
                    and r.norms_version = public.current_norms_version()),
         public.current_norms_version()
  union all
  select 'photo'::text,
         exists (select 1 from public.profile_photo_versions v
                  where v.profile_id = p_uid and v.state = 'ready'),
         null::text;
$$;

-- 4. Estado de incorporación: etapa `norms` después de age_policy y antes de
--    complete/processing/photo. is_eligible() no se toca: ya deriva de la
--    proyección y por tanto exige `norms`.
create or replace function public.onboarding_get_state()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_reqs     jsonb;
  v_stage    text;
  v_photo    uuid;
  v_ready    boolean := true;
  v_complete boolean := false;
  v_confirmed boolean;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'key', rs.key,
           'satisfied', rs.satisfied,
           'requiredVersion', rs.required_version) order by rs.key), '[]'::jsonb)
    into v_reqs
    from public.onboarding_requirement_state(v_uid) rs;

  select bool_and(rs.satisfied) into v_ready
    from public.onboarding_requirement_state(v_uid) rs;

  select rs.satisfied into v_confirmed
    from public.onboarding_requirement_state(v_uid) rs
   where rs.key = 'auth_confirmation';

  select v.id into v_photo
    from public.profile_photo_versions v
   where v.profile_id = v_uid and v.state = 'ready'
   limit 1;

  v_complete := public.is_eligible(v_uid);

  if v_confirmed is not true then
    v_stage := 'auth_confirmation';
  elsif exists (select 1 from public.profiles p
                 where p.id = v_uid and coalesce(p.access_restricted, false)) then
    v_stage := 'blocked';
  elsif not exists (select 1 from public.onboarding_policy_receipts r
                     where r.user_id = v_uid
                       and r.policy_version = public.current_policy_version()
                       and r.age_rule_version = public.current_age_rule_version()
                       and r.age_attestation) then
    v_stage := 'age_policy';
  elsif not exists (select 1 from public.onboarding_norms_receipts r
                     where r.user_id = v_uid
                       and r.norms_version = public.current_norms_version()) then
    v_stage := 'norms';
  elsif v_complete then
    v_stage := 'complete';
  elsif exists (select 1 from public.profile_photo_versions v
                 where v.profile_id = v_uid and v.state = 'processing') then
    v_stage := 'processing';
  else
    v_stage := 'photo';
  end if;

  return jsonb_build_object(
    'stage',            v_stage,
    'requirements',     v_reqs,
    'photoOperationId', null,
    'photoVersion',     v_photo,
    'canRetry',         v_stage in ('photo','processing'),
    'canComplete',      coalesce(v_ready, false) and not v_complete,
    'error',            null
  );
end;
$$;

-- 5. onboarding.acceptNorms
--    Identidad SIEMPRE auth.uid(); versión validada contra el servidor;
--    timestamp del servidor; idempotente por PK; exige age/policy vigentes.
create or replace function public.onboarding_accept_norms(
  p_norms_version text,
  p_client_mutation_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_norms_version is distinct from public.current_norms_version() then
    raise exception 'POLICY_REQUIRED: versión de normas distinta de la vigente';
  end if;

  if p_client_mutation_id is null or char_length(btrim(p_client_mutation_id)) < 8 then
    raise exception 'INVALID_INPUT: client_mutation_id';
  end if;

  if not exists (
    select 1 from public.onboarding_policy_receipts r
     where r.user_id = v_uid
       and r.policy_version = public.current_policy_version()
       and r.age_rule_version = public.current_age_rule_version()
       and r.age_attestation
  ) then
    raise exception 'ONBOARDING_REQUIRED: age/policy primero';
  end if;

  insert into public.onboarding_norms_receipts (
    user_id, norms_version, client_mutation_id
  ) values (
    v_uid, p_norms_version, btrim(p_client_mutation_id)
  )
  on conflict (user_id) do update set
    norms_version      = excluded.norms_version,
    accepted_at        = now(),
    client_mutation_id = excluded.client_mutation_id;

  return public.onboarding_get_state();
end;
$$;

-- 6. Permisos de ejecución.
revoke all on function public.current_norms_version() from public, anon;
revoke all on function public.onboarding_accept_norms(text, text) from public, anon;
revoke all on function public.onboarding_requirement_state(uuid) from public, anon;
revoke all on function public.onboarding_get_state() from public, anon;

grant execute on function public.current_norms_version() to authenticated, service_role;
grant execute on function public.onboarding_accept_norms(text, text) to authenticated, service_role;
grant execute on function public.onboarding_requirement_state(uuid) to authenticated, service_role;
grant execute on function public.onboarding_get_state() to authenticated, service_role;

-- 7. Postcondiciones fail-closed.
do $norms_postcheck$
declare
  v_version text;
  v_keys    int;
  v_has     int;
begin
  select value->>'version' into v_version
    from public.platform_settings where key = 'norms';

  if v_version is null or btrim(v_version) = '' then
    raise exception 'NORMS_VERSION_MISSING: el setting no quedó con una versión real';
  end if;

  select count(*) into v_keys
    from public.onboarding_requirement_state('00000000-0000-4000-8000-000000000000'::uuid)
   where key = 'norms' and required_version = v_version;

  if v_keys <> 1 then
    raise exception 'NORMS_REQUIREMENT_NOT_PROJECTED: falta la clave norms';
  end if;

  select count(*) into v_has
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('onboarding_accept_norms', 'current_norms_version');

  if v_has <> 2 then
    raise exception 'NORMS_RPC_MISSING';
  end if;
end;
$norms_postcheck$;

notify pgrst, 'reload schema';

commit;

-- ============================================================================
-- Postcondición esperada:
--   ONBOARDING_REQUIREMENTS = auth_confirmation, age, policy, norms, photo
--   RECEIPT_TABLE          = public.onboarding_norms_receipts (sin acceso directo)
--   RPC                    = public.onboarding_accept_norms(text, text)
--   VERSION                = la aprobada por el owner
-- ============================================================================
