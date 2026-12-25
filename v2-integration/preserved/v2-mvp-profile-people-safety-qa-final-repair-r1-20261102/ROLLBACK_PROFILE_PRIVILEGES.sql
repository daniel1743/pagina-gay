-- ============================================================================
-- ROLLBACK — PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql
-- Gate: V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1
--
-- ADVERTENCIA: antes de aplicar el candidato en Production, capturar la foto
-- real de grants con READ_ONLY_VERIFIER.sql y ajustar este archivo.
--
-- Este rollback restaura la foto medida en QA antes del repair:
--   authenticated: SELECT de tabla (incluía email) + UPDATE(display_name)
--   anon: sin SELECT
-- Reabre la fuga de privacidad. Es una medida de emergencia.
-- ============================================================================

begin;

do $$
begin
  if to_regclass('public.qa_r1_room_state') is not null then
    raise exception 'ABORT: QA marker detected. Use QA_ROLLBACK_REPAIR.sql for QA.';
  end if;
end $$;

revoke all privileges on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;
grant select, insert, update, delete on table public.profiles to service_role;

do $$
begin
  if not has_table_privilege('authenticated', 'public.profiles', 'SELECT') then
    raise exception 'ROLLBACK: no se restauró SELECT de tabla para authenticated';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE') then
    raise exception 'ROLLBACK: no se restauró UPDATE(display_name)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'UPDATE') then
    raise exception 'ROLLBACK: access_restricted quedó escribible';
  end if;
end $$;

commit;

notify pgrst, 'reload schema';
