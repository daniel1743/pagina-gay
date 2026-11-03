-- ============================================================================
-- V2_P0_EXISTING_QA_ACL_SINGLE_FIX_R1_1.sql
-- Gate: V2_P0_EXISTING_QA_ACL_SINGLE_FIX_R1_1
-- Destino único autorizado: QA canónico lbabocnkvdxjuddbaarn ("Chactivo QA temporal")
-- PROHIBIDO en Production uvggszuvxdrdbaaedqyr y en cualquier otro proyecto.
--
-- DELTA RESPECTO DE R1 (una sola línea de SQL ejecutable)
--   R1 abortó en el BLOQUE A con:
--     ERROR 42725: operator is not unique: unknown || "char"
--   `pg_default_acl.defaclobjtype` es del tipo interno "char": al concatenarlo
--   con un literal hay dos operadores candidatos y Postgres no elige.
--   R1_1 lo castea:  'DEFAULT_ACL.' || d.defaclobjtype::text
--   El fix ACL es exactamente el mismo: sólo cambia la lectura del BLOQUE A.
--   Validado extremo a extremo en un PostgreSQL 17.11 local desechable.
--
-- QUÉ ARREGLA
--   Un único FAIL del verifier: `public.private_requests` deja a `anon` con
--   privilegio SELECT a nivel ACL. RLS lo neutraliza en la práctica (devuelve 0
--   filas), pero el contrato P0 exige además que el ACL no lo conceda.
--
-- POR QUÉ PASA
--   ART07 (V2_P0_ART07_REQUESTS_R1.sql:590) revoca SÓLO insert/update/delete:
--       revoke insert, update, delete on table public.private_requests
--         from public, anon, authenticated;
--   El SELECT no se revoca nunca. La tabla, al crearse, recibe los privilegios
--   por defecto de Supabase (`grant all on tables to anon, authenticated,
--   service_role`), y ese GRANT a anon sobrevive. Los otros siete artefactos no
--   tienen el problema porque usan `revoke all ... from public, anon, authenticated`.
--
-- QUÉ NO HACE
--   * No toca ninguna otra tabla.
--   * No toca RLS ni policies (ni las desactiva, ni las recrea).
--   * No toca funciones, triggers, ni el dominio Notifications.
--   * No hace DROP, TRUNCATE ni DELETE. No cambia datos.
--   * No toca Production.
--
-- ESTRUCTURA
--   BLOQUE A  medición READ ONLY (sólo SELECT): ACL, owner, RLS, policy y fuente
--   BLOQUE B  fix, condicionado a lo que revele el ACL real
--   BLOQUE C  postcondición: si algo falla, ABORTA y deshace el fix
--
-- ESTADO: ENTREGADO PARA EJECUCIÓN MANUAL DEL OWNER. NO EJECUTADO.
-- ============================================================================


-- ============================================================================
-- CERRADURA DE DESTINO
-- Debe ir SIEMPRE en el mismo batch que el resto. Si falta, el fix aborta.
-- ============================================================================
set p0.confirm_target = 'lbabocnkvdxjuddbaarn';

do $$
begin
  if current_setting('p0.confirm_target', true) is distinct from 'lbabocnkvdxjuddbaarn' then
    raise exception 'P0_ACL_ABORT[interlock]: declara el destino con  set p0.confirm_target = ''lbabocnkvdxjuddbaarn'';';
  end if;

  -- No-Production (misma heurística ya verificada en el paquete del diferencial):
  -- Production no tiene el bucket `profile-original`; el QA canónico sí.
  if not exists (select 1 from storage.buckets where name = 'profile-original') then
    raise exception 'P0_ACL_ABORT[no es el QA canónico]: falta el bucket profile-original. Detente: NO ejecutes esto aquí.';
  end if;

  raise notice 'P0_ACL_INTERLOCK_OK: destino confirmado lbabocnkvdxjuddbaarn (QA)';
end $$;


-- ============================================================================
-- BLOQUE A · MEDICIÓN READ ONLY
-- Sólo SELECT. Produce UNA tabla de resultados: (bloque, item, valor).
-- Copia esta salida completa: de aquí sale PRIVATE_REQUESTS_ANON_SELECT_SOURCE.
-- ============================================================================
with c as (
  select co.relowner, co.relacl, co.relrowsecurity
    from pg_class co
   where co.oid = 'public.private_requests'::regclass
),
eff as (
  select x.grantee, x.privilege_type, x.is_grantable
    from c, lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) x
),
anon_oid as (select oid from pg_roles where rolname = 'anon')
select 'A' as bloque, 'TABLA.owner' as item,
       c.relowner::regrole::text as valor
  from c

union all
select 'A', 'TABLA.relacl_es_null', (c.relacl is null)::text from c

union all
select 'A',
       'ACL.' || case when e.grantee = 0 then 'PUBLIC' else e.grantee::regrole::text end
              || '.' || e.privilege_type,
       case when e.is_grantable then 'GRANTED (with grant option)' else 'GRANTED' end
  from eff e

union all
select 'A', 'PRIV.anon',
       'select=' || has_table_privilege('anon', 'public.private_requests', 'SELECT')
    || ' insert=' || has_table_privilege('anon', 'public.private_requests', 'INSERT')
    || ' update=' || has_table_privilege('anon', 'public.private_requests', 'UPDATE')
    || ' delete=' || has_table_privilege('anon', 'public.private_requests', 'DELETE')

union all
select 'A', 'PRIV.authenticated',
       'select=' || has_table_privilege('authenticated', 'public.private_requests', 'SELECT')
    || ' insert=' || has_table_privilege('authenticated', 'public.private_requests', 'INSERT')
    || ' update=' || has_table_privilege('authenticated', 'public.private_requests', 'UPDATE')
    || ' delete=' || has_table_privilege('authenticated', 'public.private_requests', 'DELETE')

union all
select 'A', 'PRIV.service_role',
       'select=' || has_table_privilege('service_role', 'public.private_requests', 'SELECT')
    || ' insert=' || has_table_privilege('service_role', 'public.private_requests', 'INSERT')
    || ' update=' || has_table_privilege('service_role', 'public.private_requests', 'UPDATE')
    || ' delete=' || has_table_privilege('service_role', 'public.private_requests', 'DELETE')

union all
select 'A', 'RLS.enabled', c.relrowsecurity::text from c

union all
select 'A', 'POLICY.' || p.policyname,
       'cmd=' || p.cmd || ' roles=' || array_to_string(p.roles, ',')
    || ' using=' || coalesce(p.qual, '(sin qual)')
  from pg_policies p
 where p.schemaname = 'public' and p.tablename = 'private_requests'

union all
select 'A', 'DEFAULT_ACL.' || d.defaclobjtype::text,
       'owner=' || d.defaclrole::regrole::text
    || ' grants=' || coalesce((
         select string_agg(
                  case when x.grantee = 0 then 'PUBLIC' else x.grantee::regrole::text end
                  || ':' || x.privilege_type, ', ' order by x.privilege_type)
           from aclexplode(d.defaclacl) x), '(ninguno)')
  from pg_default_acl d
 where d.defaclnamespace = 'public'::regnamespace and d.defaclobjtype = 'r'

union all
select 'A', 'PRIVATE_REQUESTS_ANON_SELECT_SOURCE',
  case
    when not has_table_privilege('anon', 'public.private_requests', 'SELECT')
      then 'NONE_ALREADY_DENIED'
    when exists (select 1 from eff e
                  where e.grantee = (select oid from anon_oid) and e.privilege_type = 'SELECT')
      then 'DIRECT_GRANT_TO_ANON (privilegios por defecto de Supabase al crear la tabla; ART07 nunca revoca SELECT)'
    when exists (select 1 from eff e where e.grantee = 0 and e.privilege_type = 'SELECT')
      then 'PUBLIC_GRANT (anon hereda el SELECT por pertenecer a PUBLIC)'
    else 'UNKNOWN'
  end

order by 2, 3;


-- ============================================================================
-- BLOQUE B · FIX
-- Mínimo y condicionado: primero intenta el REVOKE sólo a anon. Si el SELECT
-- sigue vivo es que venía de PUBLIC: entonces se revoca de PUBLIC y se
-- devuelve el SELECT a authenticated (y service_role) para no romper el contrato.
-- ============================================================================
do $$
declare
  v_before_anon  boolean := has_table_privilege('anon',          'public.private_requests', 'SELECT');
  v_before_auth  boolean := has_table_privilege('authenticated', 'public.private_requests', 'SELECT');
  v_direct_anon  boolean;
  v_public       boolean;
  v_branch       text;
begin
  select bool_or(e.grantee = (select oid from pg_roles where rolname = 'anon')),
         bool_or(e.grantee = 0)
    into v_direct_anon, v_public
    from pg_class c,
         lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) e
   where c.oid = 'public.private_requests'::regclass
     and e.privilege_type = 'SELECT';

  raise notice 'P0_ACL_BEFORE: anon_select=% authenticated_select=% direct_anon=% public=%',
               v_before_anon, v_before_auth, coalesce(v_direct_anon, false), coalesce(v_public, false);

  if not v_before_anon then
    v_branch := 'NO_OP_ALREADY_DENIED';
  else
    -- Paso 1: el caso esperado (GRANT directo a anon).
    revoke select on table public.private_requests from anon;

    if has_table_privilege('anon', 'public.private_requests', 'SELECT') then
      -- Paso 2: el SELECT venía de PUBLIC. Se quita y se devuelve a los roles
      -- del contrato, para que authenticated no pierda nada.
      revoke select on table public.private_requests from public;
      grant  select on table public.private_requests to authenticated, service_role;
      v_branch := 'REVOKED_FROM_PUBLIC_REGRANTED_TO_AUTHENTICATED';
    else
      v_branch := 'REVOKED_FROM_ANON';
    end if;
  end if;

  -- Guarda: si el fix hubiera dejado a authenticated sin el SELECT que tenía,
  -- se restaura explícitamente. No cambia nada cuando el fix fue limpio.
  if v_before_auth and not has_table_privilege('authenticated', 'public.private_requests', 'SELECT') then
    grant select on table public.private_requests to authenticated;
    raise notice 'P0_ACL_GUARD: se restauró el SELECT de authenticated';
  end if;

  raise notice 'P0_ACL_BRANCH: %', v_branch;
end $$;

-- PostgREST cachea el esquema por rol: se le pide recargar para que el cambio
-- se vea por API sin esperar. Inocuo si el proyecto ya recarga por event trigger.
notify pgrst, 'reload schema';


-- ============================================================================
-- BLOQUE C · POSTCONDICIÓN
-- Si algo falla, lanza excepción: el editor ejecuta todo en una transacción,
-- así que el fix se deshace y el ACL queda como estaba.
-- ============================================================================
do $$
declare
  v_fail text[] := '{}';
begin
  if has_table_privilege('anon', 'public.private_requests', 'SELECT') then v_fail := v_fail || 'anon conserva SELECT'; end if;
  if has_table_privilege('anon', 'public.private_requests', 'INSERT') then v_fail := v_fail || 'anon tiene INSERT';  end if;
  if has_table_privilege('anon', 'public.private_requests', 'UPDATE') then v_fail := v_fail || 'anon tiene UPDATE';  end if;
  if has_table_privilege('anon', 'public.private_requests', 'DELETE') then v_fail := v_fail || 'anon tiene DELETE';  end if;

  if not has_table_privilege('authenticated', 'public.private_requests', 'SELECT') then
    v_fail := v_fail || 'authenticated perdió SELECT (lo exige el contrato)';
  end if;
  -- Desviación preexistente, no causada por este fix: se reporta, no se usa
  -- para abortar (abortar aquí desharía un arreglo correcto por un defecto ajeno).
  if has_table_privilege('authenticated', 'public.private_requests', 'INSERT')
     or has_table_privilege('authenticated', 'public.private_requests', 'UPDATE')
     or has_table_privilege('authenticated', 'public.private_requests', 'DELETE') then
    raise notice 'P0_ACL_OBS: authenticated conserva escritura directa (el contrato escribe por RPC). No lo cambia este fix.';
  end if;

  if not (select relrowsecurity from pg_class where oid = 'public.private_requests'::regclass) then
    v_fail := v_fail || 'RLS desactivada';
  end if;

  if not exists (select 1 from pg_policies
                  where schemaname = 'public' and tablename = 'private_requests'
                    and policyname = 'private_requests_participant_read') then
    v_fail := v_fail || 'la policy private_requests_participant_read desapareció';
  end if;

  if array_length(v_fail, 1) > 0 then
    raise exception 'P0_ACL_POSTCONDICIONES_FALLAN: %', array_to_string(v_fail, ' | ');
  end if;

  raise notice 'P0_ACL_POSTCONDICIONES_OK';
end $$;


-- ============================================================================
-- ACL RESULTANTE (sólo SELECT): para adjuntar como evidencia del fix.
-- ============================================================================
with c as (
  select co.relowner, co.relacl
    from pg_class co
   where co.oid = 'public.private_requests'::regclass
)
select case when e.grantee = 0 then 'PUBLIC' else e.grantee::regrole::text end as grantee,
       e.privilege_type
  from c, lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) e
 order by 1, 2;

-- ============================================================================
-- FIN
-- Después de esto, volver a correr V2_P0_EXISTING_QA_DIFFERENTIAL_VERIFIER_R1.sql
-- (READ ONLY) y confirmar que la fila A de private_requests pasa a PASS y que
-- ZZ_TOTAL queda con FAIL = 0.
-- ============================================================================
