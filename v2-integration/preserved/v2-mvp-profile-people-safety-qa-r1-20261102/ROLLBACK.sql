-- ============================================================================
-- ROLLBACK — V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CLOSURE_R1
--
-- Revierte SÓLO el candidato de privilegios de public.profiles.
-- No borra usuarios, perfiles, bloques, denuncias ni fotos.
--
-- Estado medido en QA antes del candidato:
--   * authenticated: SELECT de tabla (incluía email); UPDATE(display_name).
--   * anon: sin SELECT (401/42501).
--
-- IMPORTANTE: si Production tenía otra foto de grants, capturarla antes de
-- aplicar el candidato y ajustar este archivo a esa foto. El rollback de
-- seguridad no debe inventar privilegios que Production no tenía.
-- ============================================================================

begin;

revoke select, insert, update, delete on table public.profiles from authenticated;
revoke select, insert, update, delete on table public.profiles from anon;

-- Restaura la foto QA: lectura de tabla para authenticated y escritura del
-- único campo que el grant vivo permitía.
grant select on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;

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

-- Nota: el rollback reabre el hallazgo de privacidad (lectura directa de email
-- por authenticated). Es una medida de emergencia, no un estado recomendado.
