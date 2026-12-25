-- ============================================================================
-- PRODUCTION_CANDIDATE — privilegios de columna de public.profiles
-- Gate: V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CLOSURE_R1 (2026-11-02)
--
-- NO APLICAR EN PRODUCTION DENTRO DE ESTE GATE.
--
-- Qué cierra:
--   En QA, `authenticated` conserva SELECT a nivel de tabla sobre
--   public.profiles. Cualquier usuario con su JWT y la clave anon (pública)
--   puede llamar PostgREST directamente y leer `email` de otra fila visible:
--
--     GET /rest/v1/profiles?select=id,email&id=eq.<otro>
--     200 [{"id":"...","email":"..."}]
--
--   La operación `profile.get` del contrato NO expone ese campo (usa
--   `person_card()`), pero la tabla sí. El gate exige que la privacidad la
--   imponga el backend, no sólo la UI.
--
-- Qué hace:
--   1. Revoca SELECT de tabla a `anon` y `authenticated`.
--   2. Concede a `authenticated` SELECT sólo de las columnas públicas.
--   3. Revoca UPDATE de tabla y concede UPDATE sólo de `display_name`, `bio`
--      y `city` (el editor del contrato). `email`, `access_restricted`,
--      `is_guest`, `profile_visible`, roles, procedencia y estado de seguridad
--      quedan fuera.
--   4. Conserva RLS y sus policies: el dueño sigue viendo/actualizando sólo su
--      fila; la fila ajena devuelve 0 filas.
--
-- No toca datos, ni fotos, ni Chat/OPIN, ni funciones, ni triggers.
-- Idempotente: puede ejecutarse dos veces.
-- ============================================================================

begin;

-- 1. El rol anónimo no lee perfiles directamente. La proyección pública vive
--    en `person_card(uuid)`, que exige autenticación.
revoke select, insert, update, delete on table public.profiles from anon;

-- 2. `authenticated` deja de tener SELECT de tabla (que incluía email) y
--    recibe sólo las columnas públicas del contrato. No se concede `age`,
--    `email`, `is_guest`, `access_restricted`, `community_policy_*` ni
--    `updated_at` fuera del conjunto mínimo.
revoke select, insert, update, delete on table public.profiles from authenticated;
grant select (
  id,
  username,
  display_name,
  bio,
  city,
  profile_visible,
  created_at,
  updated_at
) on table public.profiles to authenticated;

-- 3. El editor sólo escribe los tres campos del contrato. Los campos de
--    sistema/seguridad no se conceden a ningún rol de navegador.
grant update (display_name, bio, city) on table public.profiles to authenticated;

-- 4. Postcondición fail-closed: si alguna concesión quedó abierta, la
--    transacción aborta y no se aplica nada.
do $$
begin
  if has_table_privilege('authenticated', 'public.profiles', 'SELECT') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated conserva SELECT de tabla';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'email', 'SELECT') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated conserva SELECT(email)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'display_name', 'SELECT') then
    raise exception 'PRODUCTION_CANDIDATE: falta SELECT(display_name)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'bio', 'SELECT') then
    raise exception 'PRODUCTION_CANDIDATE: falta SELECT(bio)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'city', 'SELECT') then
    raise exception 'PRODUCTION_CANDIDATE: falta SELECT(city)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'SELECT') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated lee access_restricted';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'email', 'UPDATE') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated escribe email';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'UPDATE') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated escribe access_restricted';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'is_guest', 'UPDATE') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated escribe is_guest';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE') then
    raise exception 'PRODUCTION_CANDIDATE: falta UPDATE(display_name)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'bio', 'UPDATE') then
    raise exception 'PRODUCTION_CANDIDATE: falta UPDATE(bio)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'city', 'UPDATE') then
    raise exception 'PRODUCTION_CANDIDATE: falta UPDATE(city)';
  end if;
  if has_table_privilege('anon', 'public.profiles', 'SELECT') then
    raise exception 'PRODUCTION_CANDIDATE: anon conserva SELECT de tabla';
  end if;
end $$;

commit;

-- ============================================================================
-- Notas de aplicación
-- ============================================================================
-- * `profile.updateOwn` sigue usando PATCH /api/profile/update (servidor,
--   service_role) porque en QA `bio`/`city` no estaban concedidos. Tras este
--   candidato la escritura directa del dueño también funciona para los tres
--   campos, sin abrir ninguno protegido. El endpoint se conserva como
--   superficie autorizada y probada.
-- * `profile.getOwn`/`profile.get` y `people.list` usan `person_card()`; no
--   dependen de SELECT de tabla del navegador.
-- * El bootstrap de perfil y la actualización server-side usan service_role,
--   que conserva sus privilegios.
-- * Si Production tiene hoy grants de tabla distintos, capturar antes:
--     select grantee, privilege_type, column_name
--       from information_schema.role_column_grants
--      where table_schema='public' and table_name='profiles'
--      order by grantee, privilege_type, column_name;
--   y ajustar ROLLBACK.sql a esa foto.
