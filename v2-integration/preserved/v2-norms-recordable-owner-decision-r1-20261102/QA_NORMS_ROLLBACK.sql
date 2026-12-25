-- ============================================================================
-- V2_NORMS_RECORDABLE_QA_CLOSURE_R1 — ROLLBACK QA
-- Proyecto objetivo: lbabocnkvdxjuddbaarn (QA). NUNCA Production.
--
-- Restaura EXACTAMENTE las funciones de V2_P0_ART05_ONBOARDING_R1 y elimina
-- los objetos añadidos por QA_NORMS_RECORDABLE_ONEPASTE.sql.
--
-- ADVERTENCIA: elimina la tabla de recibos de Normas y sus filas. Es un
-- rollback de QA; no existe equivalente en Production porque el candidato no
-- se aplicó allí.
-- ============================================================================

begin;

-- 1. Restaurar la proyección de requisitos original (4 claves).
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
  select 'photo'::text,
         exists (select 1 from public.profile_photo_versions v
                  where v.profile_id = p_uid and v.state = 'ready'),
         null::text;
$$;

-- 2. Restaurar onboarding_get_state original (sin etapa norms).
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

-- 3. Eliminar la RPC nueva y su tabla.
drop function if exists public.onboarding_accept_norms(text, text);
drop table if exists public.onboarding_norms_receipts;
drop function if exists public.current_norms_version();

-- 4. Eliminar el setting de versión.
delete from public.platform_settings where key = 'norms';

-- 5. Reafirmar permisos originales.
revoke all on function public.onboarding_requirement_state(uuid) from public, anon;
revoke all on function public.onboarding_get_state() from public, anon;
grant execute on function public.onboarding_requirement_state(uuid) to authenticated, service_role;
grant execute on function public.onboarding_get_state() to authenticated, service_role;

notify pgrst, 'reload schema';

commit;

-- Postcondición: 4 claves (auth_confirmation, age, policy, photo), sin tabla
-- onboarding_norms_receipts, sin setting 'norms'.
