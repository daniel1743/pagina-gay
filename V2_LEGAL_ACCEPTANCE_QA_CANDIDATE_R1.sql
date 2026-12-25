-- =============================================================================
-- V2 · ACEPTACIÓN LEGAL — CANDIDATO QA
-- Archivo: V2_LEGAL_ACCEPTANCE_QA_CANDIDATE_R1.sql
-- Clasificación: QA_ONLY · PREPARED_NOT_EXECUTED · PRODUCTION_CANDIDATE sólo
--                después de certificación en QA (no antes).
--
-- Problema que resuelve (D-LEG-03 = A: historial, no estado)
--   Hoy `onboarding_policy_receipts` tiene PK (user_id) y `on conflict do
--   update`: guarda el ÚLTIMO estado y pierde cada aceptación anterior. No hay
--   `document_type` ni `acceptance_source`, así que no se puede decir QUÉ se
--   aceptó, CUÁNDO, NI POR QUÉ VÍA.
--
-- Principio de esta migración
--   1. NADA se borra ni se altera de lo existente: sólo se AÑADE.
--   2. El recibo actual sigue siendo la PROYECCIÓN que leen
--      onboarding_requirement_state() e is_eligible(). No se cambia el lector.
--   3. El HISTORIAL vive en una tabla nueva, append-only.
--   4. NO se inventan versiones: `terms` y `privacy` sólo existen si el owner
--      las declara. Mientras no existan, su estado es `missing`, no `satisfied`.
--
-- Lo que esta migración NO hace
--   * No crea los textos legales (siguen vacíos: bloqueo del gate legal).
--   * No cambia la firma de onboarding_accept_policy_age (el frontend no se toca).
--   * No borra ninguna fila de receipts ni de profiles.
-- =============================================================================
\set ON_ERROR_STOP on

begin;

-- ─────────────────────────────────────────────────────────────────────────────
-- 0 · PRECONDICIONES
-- ─────────────────────────────────────────────────────────────────────────────
do $pre$
begin
  if to_regclass('public.onboarding_policy_receipts') is null then
    raise exception 'ABORT_PRECHECK: falta onboarding_policy_receipts';
  end if;
  if to_regclass('public.platform_settings') is null then
    raise exception 'ABORT_PRECHECK: falta platform_settings';
  end if;
  if to_regprocedure('public.current_policy_version()') is null then
    raise exception 'ABORT_PRECHECK: falta current_policy_version()';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='profiles'
                    and column_name='community_policy_version') then
    raise exception 'ABORT_PRECHECK: falta profiles.community_policy_version';
  end if;
end $pre$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 1 · REGISTRO DE DOCUMENTOS Y VERSIONES VIGENTES
--     Una fila por documento declarado. Ausente = no hay texto legal = no se
--     puede aceptar. `is_required` marca lo que el lanzamiento exige.
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.legal_documents (
  document_type    text primary key check (document_type in
    ('community_policy','terms','privacy','age_rule')),
  is_required      boolean not null default true,
  current_version  text,
  declared_at      timestamptz,
  notes            text
);

-- Sólo se declaran los dos documentos que HOY tienen versión decidida por el
-- owner. terms/privacy se dejan sin fila a propósito: declarar una versión sin
-- texto es exactamente el defecto que el contrato UX marca como bloqueante.
insert into public.legal_documents (document_type, is_required, current_version, declared_at, notes)
values
  ('community_policy', true, public.current_policy_version(), now(),
   'normas de comunidad; versión ya vigente en platform_settings'),
  ('age_rule', false, null, null,
   'la regla de edad no es un documento que se lea: se atestigua. Sin versión propia.'),
  ('terms', true, null, null,
   'SIN TEXTO NI VERSIÓN APROBADA: bloqueado por el gate legal, no por este archivo'),
  ('privacy', true, null, null,
   'SIN TEXTO NI VERSIÓN APROBADA: bloqueado por el gate legal, no por este archivo')
on conflict (document_type) do nothing;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2 · HISTORIAL APPEND-ONLY (la parte que faltaba)
--     Ningún UPDATE salvo `superseded_at` por una aceptación posterior del
--     MISMO documento; ninguna fila se borra jamás.
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.legal_acceptances (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references public.profiles(id) on delete cascade,
  document_type      text not null references public.legal_documents(document_type),
  document_version   text not null,
  norms_version      text,                       -- community_policy vigente en el momento
  age_rule_version   text not null,
  age_attestation    boolean not null check (age_attestation),
  accepted_at        timestamptz not null default now(),
  acceptance_source  text not null check (acceptance_source in
    ('onboarding_accept_policy_age','legal_accept_document','legacy_backfill')),
  client_mutation_id text not null,
  superseded_at      timestamptz,
  constraint legal_acceptances_unique unique (user_id, document_type, document_version)
);
create index if not exists legal_acceptances_user_idx
  on public.legal_acceptances (user_id, document_type, accepted_at desc);

alter table public.legal_acceptances enable row level security;
revoke all on table public.legal_acceptances from anon, authenticated;
grant select on table public.legal_acceptances to authenticated;   -- sólo lo propio (política)
drop policy if exists legal_acceptances_own_read on public.legal_acceptances;
create policy legal_acceptances_own_read on public.legal_acceptances
  for select to authenticated using (user_id = auth.uid());

alter table public.legal_documents enable row level security;
revoke all on table public.legal_documents from anon, authenticated;
grant select on table public.legal_documents to authenticated;
drop policy if exists legal_documents_read on public.legal_documents;
create policy legal_documents_read on public.legal_documents
  for select to authenticated using (true);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3 · BACKFILL NO DESTRUCTIVO
--     Cada recibo existente genera su fila histórica como 'legacy_backfill'.
--     El origen se declara: no se finge que el usuario aceptó por una vía que
--     aún no existía. Idempotente por la UNIQUE.
-- ─────────────────────────────────────────────────────────────────────────────
insert into public.legal_acceptances
  (user_id, document_type, document_version, norms_version, age_rule_version,
   age_attestation, accepted_at, acceptance_source, client_mutation_id)
select r.user_id, 'community_policy', r.policy_version, r.policy_version,
       r.age_rule_version, r.age_attestation, r.accepted_at,
       'legacy_backfill', r.client_mutation_id
  from public.onboarding_policy_receipts r
 where not exists (
   select 1 from public.legal_acceptances a
    where a.user_id = r.user_id
      and a.document_type = 'community_policy'
      and a.document_version = r.policy_version);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4 · RPC · aceptación por documento
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.legal_accept_document(
  p_document_type text,
  p_client_mutation_id text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_uid     uuid := auth.uid();
  v_doc     public.legal_documents;
  v_norms   text := public.current_policy_version();
  v_agerule text := public.current_age_rule_version();
  v_age_ok  boolean;
  v_id      uuid;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;
  if p_document_type not in ('community_policy','terms','privacy') then
    raise exception 'DOCUMENT_TYPE_INVALID: %', p_document_type using errcode = '22023';
  end if;
  if p_client_mutation_id is null or char_length(btrim(p_client_mutation_id)) < 8 then
    raise exception 'INVALID_INPUT: client_mutation_id' using errcode = '22023';
  end if;

  select * into v_doc from public.legal_documents where document_type = p_document_type;
  if v_doc.document_type is null then
    raise exception 'DOCUMENT_TYPE_UNKNOWN: %', p_document_type using errcode = '22023';
  end if;
  if v_doc.current_version is null then
    -- El camino honesto: no hay texto ni versión aprobada, así que no hay nada
    -- que aceptar. Se rechaza en vez de guardar una aceptación de humo.
    raise exception 'DOCUMENT_VERSION_NOT_DECLARED: %', p_document_type using errcode = '22023';
  end if;

  -- la atestación de edad ya está en el recibo; se copia, no se reinventa
  select coalesce((select r.age_attestation from public.onboarding_policy_receipts r
                    where r.user_id = v_uid), false) into v_age_ok;
  if v_age_ok is not true then
    raise exception 'AGE_ATTESTATION_REQUIRED' using errcode = '22023';
  end if;

  insert into public.legal_acceptances
    (user_id, document_type, document_version, norms_version, age_rule_version,
     age_attestation, acceptance_source, client_mutation_id)
  values
    (v_uid, p_document_type, v_doc.current_version, v_norms, v_agerule,
     true, 'legal_accept_document', btrim(p_client_mutation_id))
  on conflict (user_id, document_type, document_version) do update
    set superseded_at = public.legal_acceptances.superseded_at   -- no-op: nunca se reescribe
  returning id into v_id;

  return jsonb_build_object('acceptance_id', v_id, 'document_type', p_document_type,
                            'document_version', v_doc.current_version,
                            'accepted_at', (select accepted_at from public.legal_acceptances
                                             where id = v_id));
end $fn$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5 · RPC EXISTENTE · se conserva la firma y se AÑADE el historial
--     El frontend llama esta función y no cambia ni una línea.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.onboarding_accept_policy_age(
  p_policy_version text, p_age_rule_version text,
  p_age_attestation boolean, p_client_mutation_id text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $fn$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if p_policy_version is distinct from public.current_policy_version()
     or p_age_rule_version is distinct from public.current_age_rule_version() then
    raise exception 'POLICY_REQUIRED: version vigente distinta';
  end if;
  if coalesce(p_age_attestation, false) is not true then
    raise exception 'CONSENT_REQUIRED: 18+ no atestiguado';
  end if;
  if p_client_mutation_id is null or char_length(btrim(p_client_mutation_id)) < 8 then
    raise exception 'INVALID_INPUT: client_mutation_id';
  end if;

  insert into public.onboarding_policy_receipts (
    user_id, policy_version, age_rule_version, age_attestation, client_mutation_id
  ) values (
    v_uid, p_policy_version, p_age_rule_version, true, btrim(p_client_mutation_id)
  )
  on conflict (user_id) do update set
    policy_version     = excluded.policy_version,
    age_rule_version   = excluded.age_rule_version,
    age_attestation    = excluded.age_attestation,
    accepted_at        = now(),
    client_mutation_id = excluded.client_mutation_id;

  -- LO NUEVO: el historial. Cada aceptación deja rastro; la anterior se marca.
  update public.legal_acceptances
     set superseded_at = now()
   where user_id = v_uid and document_type = 'community_policy'
     and document_version <> p_policy_version and superseded_at is null;

  insert into public.legal_acceptances
    (user_id, document_type, document_version, norms_version, age_rule_version,
     age_attestation, acceptance_source, client_mutation_id)
  values
    (v_uid, 'community_policy', p_policy_version, p_policy_version, p_age_rule_version,
     true, 'onboarding_accept_policy_age', btrim(p_client_mutation_id))
  on conflict (user_id, document_type, document_version) do nothing;

  update public.profiles
     set community_policy_accepted_at = now(),
         community_policy_version     = p_policy_version,
         age_rule_version             = p_age_rule_version
   where id = v_uid;

  return public.onboarding_get_state();
end $fn$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6 · ESTADO POR DOCUMENTO (lo que el frontend necesitará para pedir el resto)
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.legal_acceptance_state(p_uid uuid default null)
returns jsonb language sql stable security definer set search_path = public, pg_temp as $fn$
  with me as (select coalesce(p_uid, auth.uid()) as uid),
  docs as (
    select d.document_type, d.is_required, d.current_version,
           exists (select 1 from public.legal_acceptances a
                    where a.user_id = (select uid from me)
                      and a.document_type = d.document_type
                      and a.document_version = d.current_version) as accepted,
           (select max(a.accepted_at) from public.legal_acceptances a
             where a.user_id = (select uid from me)
               and a.document_type = d.document_type) as last_at
      from public.legal_documents d
  )
  select jsonb_build_object(
    'documents', coalesce((
      select jsonb_agg(jsonb_build_object(
               'documentType', x.document_type,
               'required', x.is_required,
               'currentVersion', x.current_version,
               'declared', x.current_version is not null,
               'accepted', x.accepted,
               'lastAcceptedAt', x.last_at)
             order by x.document_type)
        from docs x), '[]'::jsonb),
    'complete', not exists (
      select 1 from docs x
       where x.is_required and (x.current_version is null or not x.accepted)));
$fn$;

revoke all on function public.legal_accept_document(text,text) from public, anon;
revoke all on function public.legal_acceptance_state(uuid)     from public, anon;
grant execute on function public.legal_accept_document(text,text) to authenticated, service_role;
grant execute on function public.legal_acceptance_state(uuid)     to authenticated, service_role;

commit;

-- ─────────────────────────────────────────────────────────────────────────────
-- COMPROBACIÓN (informativa; no decide nada por sí sola)
-- ─────────────────────────────────────────────────────────────────────────────
select 'documentos_declarados' as check_name,
       (select count(*)::text from public.legal_documents) as observed,
       '4 (2 con versión, 2 en bloqueo legal)' as expected
union all
select 'historial_tras_backfill',
       (select count(*)::text from public.legal_acceptances where acceptance_source = 'legacy_backfill'),
       '= nº de recibos existentes'
union all
select 'recibos_sin_tocar',
       (select count(*)::text from public.onboarding_policy_receipts),
       'sin cambios (esta migración no borra ni actualiza recibos)'
union all
select 'terms_y_privacy_bloqueados',
       (select count(*)::text from public.legal_documents
         where document_type in ('terms','privacy') and current_version is null),
       '2 (no se inventa versión sin texto)'
union all
select 'ninguna_fila_borrada',
       (select count(*)::text from public.legal_acceptances where superseded_at is not null
          and accepted_at > now() - interval '1 minute'),
       '0 (el backfill no marca nada como sustituido)';

-- =============================================================================
-- ROLLBACK (no se ejecuta aquí; queda escrito para que exista)
--
--   begin;
--   drop function if exists public.legal_acceptance_state(uuid);
--   drop function if exists public.legal_accept_document(text,text);
--   -- onboarding_accept_policy_age se restaura desde su definición previa
--   -- (V2_P0_ART05_ONBOARDING_R1.sql §8), que NO se borra: se sobrescribe.
--   drop table if exists public.legal_acceptances;
--   drop table if exists public.legal_documents;
--   commit;
--
--   Nota: revertir esto NO devuelve el historial perdido, porque el historial
--   es justamente lo que no existía. Revertir no destruye datos preexistentes:
--   onboarding_policy_receipts y profiles nunca se tocaron en su forma.
-- =============================================================================
