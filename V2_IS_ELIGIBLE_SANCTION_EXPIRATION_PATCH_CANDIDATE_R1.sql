-- =============================================================================
-- V2 · VENCIMIENTO DE SANCIÓN Y is_eligible() — PATCH CANDIDATO
-- Archivo: V2_IS_ELIGIBLE_SANCTION_EXPIRATION_PATCH_CANDIDATE_R1.sql
-- Clasificación: PRODUCTION_CANDIDATE · PREPARED_NOT_EXECUTED
--                NO se aplica en este gate. No se ha ejecutado en QA ni en
--                Production. Listo para QA tras certificarlo en local.
--
-- PROBLEMA QUE CIERRA
--   `moderation_expire_due_sanctions()` existe, pero sólo la llama
--   `moderation_access_state()`. `is_eligible()` lee `profiles.access_restricted`
--   directamente. Consecuencia: una sanción temporal sigue restringiendo
--   después de `ends_at` hasta que algo materialice el vencimiento. El estado
--   real de la persona depende de que alguien mire, que es lo contrario de un
--   estado real.
--
-- OPCIÓN ELEGIDA: B — derivar sin materializar, con UNA sola fuente de verdad.
--
--   A) `is_eligible()` materializa antes de leer     → RECHAZADA
--      Obligaría a convertirla en VOLATILE y a que una LECTURA escriba. Un
--      `is_eligible()` dentro de una transacción de sólo lectura (verificador,
--      réplica, export) fallaría con «cannot execute UPDATE in a read-only
--      transaction». Y un predicado de elegibilidad que muta no es un
--      predicado.
--
--   B) derivar el estado efectivo en una función estable → ELEGIDA
--      El vencimiento deja de ser un evento que hay que recordar y pasa a ser
--      una propiedad de la ventana `ends_at`. Sin cron, sin job, sin mutación
--      en lectura. La proyección `profiles.access_restricted` sigue existiendo
--      como caché, pero se recalcula con EL MISMO predicado, así que no puede
--      contradecir a `is_eligible()`.
--
--   C) job/cron que materialice                        → NO RECOMENDADA
--      Depende de `pg_cron` (no habilitado), deja un hueco entre ejecuciones y
--      añade una segunda fuente de verdad temporal. Sirve como complemento de
--      mantenimiento, no como regla.
--
-- ORDEN DE APLICACIÓN (obligatorio)
--   1. V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R2.sql
--   2. V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_RPC_R2.sql
--   3. ESTE archivo
--   El archivo es defensivo: si las tablas de moderación no existen, degrada a
--   `profiles.access_restricted` y NO rompe `is_eligible()`.
--
-- LO QUE NO HACE
--   * No borra ni renombra nada.
--   * No cambia ninguna firma: `is_eligible(uuid)`, `moderation_refresh_access(uuid)`.
--   * No cambia el término de onboarding de `is_eligible()`.
--   * No toca `moderation_expire_due_sanctions()`: sigue existiendo como
--     mantenimiento y para que el estado almacenado converja.
-- =============================================================================
\set ON_ERROR_STOP on

begin;

-- ─────────────────────────────────────────────────────────────────────────────
-- 0 · PRECONDICIONES
-- ─────────────────────────────────────────────────────────────────────────────
do $pre$
begin
  if to_regprocedure('public.is_eligible(uuid)') is null then
    raise exception 'ABORT_PRECHECK: falta public.is_eligible(uuid)';
  end if;
  if to_regprocedure('public.moderation_refresh_access(uuid)') is null then
    raise exception 'ABORT_PRECHECK: falta el paquete de moderación R2 (moderation_refresh_access)';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'profiles'
                    and column_name = 'access_restricted') then
    raise exception 'ABORT_PRECHECK: falta profiles.access_restricted';
  end if;
end $pre$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 1 · EL PREDICADO ÚNICO
--     Stable, sin efectos: se puede llamar desde una lectura, desde una vista y
--     desde una transacción de sólo lectura.
--
--     Fail-closed en los tres bordes:
--       * perfil inexistente        → true (restringido)
--       * perfil sin procedencia de fuentes → manda la proyección
--       * restricción heredada      → se conserva vía moderation_access_prior
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.moderation_effective_restriction(p_uid uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_projection  boolean;
  v_has_sources boolean;
  v_prior       boolean;
  v_live        boolean;
begin
  if p_uid is null then
    return true;
  end if;

  select p.access_restricted into v_projection
    from public.profiles p where p.id = p_uid;
  if not found then
    return true;
  end if;

  select exists (select 1 from public.access_restriction_sources s
                  where s.profile_id = p_uid)
    into v_has_sources;

  -- Sin ninguna fuente registrada la proyección es la única verdad: puede ser
  -- una restricción heredada de antes del paquete. No se inventa un `false`.
  if not v_has_sources then
    return coalesce(v_projection, true);
  end if;

  -- Con fuentes: cuenta la fuente activa cuya ventana sigue viva.
  -- Una sanción caducada por reloj deja de contar AQUÍ, sin que nadie escriba.
  select exists (
    select 1
      from public.access_restriction_sources s
     where s.profile_id = p_uid
       and s.active
       and (
         s.source_kind <> 'sanction'
         or exists (select 1 from public.account_sanctions a
                     where a.id = s.source_id
                       and a.state = 'active'
                       and (a.ends_at is null or a.ends_at > now()))
       )
  ) into v_live;

  if v_live then
    return true;
  end if;

  -- Ninguna fuente viva. Si la persona ya venía restringida antes de que
  -- moderación la tocara, levantar la sanción NO la rehabilita.
  select coalesce((select x.prior_value from public.moderation_access_prior x
                    where x.profile_id = p_uid), false)
    into v_prior;

  return coalesce(v_prior, false);
end $fn$;

revoke all on function public.moderation_effective_restriction(uuid) from public, anon;
grant execute on function public.moderation_effective_restriction(uuid) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2 · LA PROYECCIÓN DEJA DE TENER SU PROPIA DEFINICIÓN DE «RESTRINGIDO»
--     Misma firma, mismo retorno, mismo `moderation_access_prior`. Cambia sólo
--     de dónde sale `v_restricted`: del predicado único. Así `is_eligible()` y
--     `profiles.access_restricted` no pueden discrepar.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.moderation_refresh_access(p_profile_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_restricted boolean;
begin
  -- El valor previo se captura ANTES de mover la proyección; el predicado ya
  -- lo tiene en cuenta cuando exista.
  insert into public.moderation_access_prior (profile_id, prior_value)
  select p.id, p.access_restricted from public.profiles p
   where p.id = p_profile_id
     and not exists (select 1 from public.moderation_access_prior x where x.profile_id = p.id);

  v_restricted := public.moderation_effective_restriction(p_profile_id);

  update public.profiles p
     set access_restricted = v_restricted
   where p.id = p_profile_id
     and p.access_restricted is distinct from v_restricted
     and exists (select 1 from public.access_restriction_sources s where s.profile_id = p.id);

  return v_restricted;
end $fn$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3 · GUARDA DE PROPIEDAD
--     `is_eligible()` pertenece al paquete de ONBOARDING, no al de moderación.
--     Esta función existe para que el paquete de onboarding no tenga que saber
--     si el de moderación está instalado. Sin moderación, idéntico a hoy.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.eligibility_access_restricted(p_uid uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $fn$
begin
  if to_regprocedure('public.moderation_effective_restriction(uuid)') is not null then
    return coalesce(public.moderation_effective_restriction(p_uid), true);
  end if;
  return coalesce((select p.access_restricted from public.profiles p where p.id = p_uid), true);
end $fn$;

revoke all on function public.eligibility_access_restricted(uuid) from public, anon;
grant execute on function public.eligibility_access_restricted(uuid) to authenticated, service_role;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4 · is_eligible() — SÓLO CAMBIA UN TÉRMINO
--     Se conserva literalmente todo lo demás: is_guest, username, display_name,
--     la proyección de requisitos y onboarding_completions. Si algo de esto se
--     moviera, el patch dejaría de ser un patch.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.is_eligible(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce((
    select true
      from public.profiles p
     where p.id = p_uid
       and p.is_guest = false
       and not public.eligibility_access_restricted(p_uid)   -- ← único cambio
       and char_length(btrim(coalesce(p.username, ''))) >= 2
       and char_length(btrim(coalesce(p.display_name, ''))) >= 2
       and not exists (
         select 1 from public.onboarding_requirement_state(p_uid) rs
          where not rs.satisfied)
       and exists (
         select 1 from public.onboarding_completions c
          where c.user_id = p_uid
            and c.policy_version = public.current_policy_version())
  ), false)
$$;

commit;

-- ─────────────────────────────────────────────────────────────────────────────
-- COMPROBACIÓN INFORMATIVA (no decide nada)
-- ─────────────────────────────────────────────────────────────────────────────
select 'predicado_unico' as check_name,
       (select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'
           and p.proname in ('moderation_effective_restriction','eligibility_access_restricted')) as observed,
       '2' as expected
union all
select 'is_eligible_sigue_stable',
       (select case when p.provolatile = 's' then 'stable' else p.provolatile::text end
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'is_eligible' limit 1),
       'stable'
union all
select 'ninguna_funcion_borrada',
       (select count(*)::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'moderation_expire_due_sanctions'),
       '1 (sigue existiendo como mantenimiento)';

-- =============================================================================
-- ROLLBACK (no se ejecuta aquí; queda escrito para que exista)
--
--   Restaura las dos funciones desde sus definiciones vigentes:
--     is_eligible()               ← V2_P0_ART05_ONBOARDING_R1.sql §6
--     moderation_refresh_access() ← V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R2.sql
--   y luego:
--     drop function if exists public.eligibility_access_restricted(uuid);
--     drop function if exists public.moderation_effective_restriction(uuid);
--
--   Revertir NO toca datos: este archivo sólo reemplaza funciones. Las filas de
--   account_sanctions, access_restriction_sources y moderation_access_prior
--   quedan exactamente como estaban.
-- =============================================================================
