-- ============================================================================
-- PRODUCTION_CANDIDATE — privilegios de columna de public.profiles
-- Gate: V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1 (2026-11-02)
--
-- NO APLICAR EN PRODUCTION DENTRO DE ESTE GATE.
-- Preparation only. Aplicar únicamente después de:
--   1. QA_REPAIR_ONEPASTE.sql aplicado en QA;
--   2. runner QA verde (0 fail);
--   3. READ_ONLY_VERIFIER.sql ejecutado en Production y guardado;
--   4. rollback ajustado a la foto real de Production.
--
-- Cierra la lectura directa de `email` por authenticated:
--   GET /rest/v1/profiles?select=id,email&id=eq.<otro>
--
-- Qué hace:
--   1. Revoca SELECT/INSERT/UPDATE/DELETE de tabla a PUBLIC, anon y authenticated.
--   2. Revoca cualquier privilegio de columna residual (incluido email).
--   3. Concede SELECT sólo de columnas públicas.
--   4. Concede UPDATE sólo de display_name, bio y city.
--   5. Conserva RLS/policies y service_role.
--
-- No toca datos, fotos, Chat/OPIN, funciones ni triggers.
-- Idempotente. Guard: aborta si detecta el marcador QA.
-- ============================================================================

begin;

do $$
begin
  if to_regclass('public.qa_r1_room_state') is not null then
    raise exception 'ABORT: QA marker detected. Use QA_REPAIR_ONEPASTE.sql, not the Production candidate.';
  end if;
end $$;

revoke all privileges on table public.profiles from public, anon, authenticated;

do $$
declare
  c record;
begin
  for c in
    select column_name
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'profiles'
  loop
    execute format('revoke select (%I) on table public.profiles from public, anon, authenticated', c.column_name);
    execute format('revoke insert (%I) on table public.profiles from public, anon, authenticated', c.column_name);
    execute format('revoke update (%I) on table public.profiles from public, anon, authenticated', c.column_name);
    execute format('revoke references (%I) on table public.profiles from public, anon, authenticated', c.column_name);
  end loop;
end $$;

alter table public.profiles enable row level security;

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

grant update (display_name, bio, city) on table public.profiles to authenticated;
grant select, insert, update, delete on table public.profiles to service_role;

do $$
begin
  if has_table_privilege('authenticated', 'public.profiles', 'SELECT') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated conserva SELECT de tabla';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'email', 'SELECT') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated conserva SELECT(email)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'is_guest', 'SELECT') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated conserva SELECT(is_guest)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'SELECT') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated conserva SELECT(access_restricted)';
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
  if not has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE') then
    raise exception 'PRODUCTION_CANDIDATE: falta UPDATE(display_name)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'bio', 'UPDATE') then
    raise exception 'PRODUCTION_CANDIDATE: falta UPDATE(bio)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'city', 'UPDATE') then
    raise exception 'PRODUCTION_CANDIDATE: falta UPDATE(city)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'email', 'UPDATE') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated conserva UPDATE(email)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'UPDATE') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated conserva UPDATE(access_restricted)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'is_guest', 'UPDATE') then
    raise exception 'PRODUCTION_CANDIDATE: authenticated conserva UPDATE(is_guest)';
  end if;
  if has_any_column_privilege('anon', 'public.profiles', 'SELECT') then
    raise exception 'PRODUCTION_CANDIDATE: anon conserva algún SELECT en profiles';
  end if;
  if not (select relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relname = 'profiles') then
    raise exception 'PRODUCTION_CANDIDATE: RLS deshabilitado en profiles';
  end if;
end $$;

commit;

notify pgrst, 'reload schema';

-- Notas:
-- * service_role es server-only; bootstrap/update de perfil siguen funcionando.
-- * person_card()/people.list no dependen de SELECT de tabla del navegador.
-- * Capturar grants reales de Production antes de aplicar y ajustar el rollback.
