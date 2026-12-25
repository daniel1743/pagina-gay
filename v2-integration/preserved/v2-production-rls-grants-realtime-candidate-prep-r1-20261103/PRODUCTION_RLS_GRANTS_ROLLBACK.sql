-- ============================================================================
-- CHACTIVO V2 — PRODUCTION RLS / GRANTS ROLLBACK
-- GATE: V2_PRODUCTION_RLS_GRANTS_REALTIME_CANDIDATE_PREP_R1
-- STEP: P04 ROLLBACK
--
-- CLASIFICACIÓN:
--   POLICIES      = MANUAL_REVIEW_REQUIRED
--   GRANTS        = NO_AUTOMATIC_ROLLBACK
--   RLS_ENABLED   = SE MANTIENE (fail-closed)
--
-- POR QUÉ NO ES AUTOMÁTICO
--   - Quitar las policies deja RLS habilitado sin policy: todo se deniega.
--     Es seguro desde confidencialidad, pero rompe disponibilidad. Requiere
--     ventana y decisión del Owner.
--   - Los grants previos de `rooms`/`messages` no se capturaron en este gate.
--     Restaurarlos a ciegas podría reabrir anon/PUBLIC. No se restauran.
--   - `profiles` no se toca aquí: sus grants son de PPS-01 y su rollback es
--     PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES + ROLLBACK_PROFILE_PRIVILEGES.
--
-- GUARDA DE EJECUCIÓN
--   El script exige:
--     set local v2.rollback_confirmation = 'AUTHORIZED_BY_OWNER';
--   dentro de la misma transacción. Sin esa variable, ABORTA sin cambios.
--
-- NO hace: DROP TABLE, DISABLE ROW LEVEL SECURITY, GRANT a anon/PUBLIC,
--          tocar Storage, tocar Photo, tocar QA, tocar Production por sí solo.
-- ============================================================================

begin;

do $$
begin
  if current_setting('v2.rollback_confirmation', true) is distinct from 'AUTHORIZED_BY_OWNER' then
    raise exception 'P04_ROLLBACK_ABORT[set v2.rollback_confirmation = AUTHORIZED_BY_OWNER]';
  end if;
end $$;

-- Sólo se retiran las policies creadas por el candidato P04.
-- No se restauran grants; no se deshabilita RLS.
drop policy if exists messages_insert_author          on public.messages;
drop policy if exists messages_select_public          on public.messages;
drop policy if exists rooms_select_active             on public.rooms;
drop policy if exists profiles_update_self            on public.profiles;
drop policy if exists profiles_select_self_or_visible on public.profiles;

commit;

-- ============================================================================
-- POST-ROLLBACK ESPERADO
--   profiles / rooms / messages: RLS=true, sin policies del candidato.
--   Consecuencia: acceso de cliente denegado (fail-closed) hasta que el Owner
--   autorice reaplicar P04 o una alternativa revisada.
--   GRANTS = NO_AUTOMATIC_ROLLBACK: la restauración exacta exige el catálogo
--   P00 y una decisión explícita; no se incluye SQL que reabra anon/PUBLIC.
-- ============================================================================
