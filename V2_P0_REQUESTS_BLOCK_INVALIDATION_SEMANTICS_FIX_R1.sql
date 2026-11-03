-- ============================================================================
-- V2_P0_REQUESTS_BLOCK_INVALIDATION_SEMANTICS_FIX_R1.sql
-- Gate: V2_P0_REQUESTS_BLOCK_INVALIDATION_SEMANTICS_FIX_R1
-- Destino único autorizado: QA canónico lbabocnkvdxjuddbaarn ("Chactivo QA temporal")
-- PROHIBIDO en Production uvggszuvxdrdbaaedqyr y en cualquier otro proyecto.
--
-- EL DEFECTO
--   A pide a B → A bloquea a B → la solicitud queda invalidada (status='pending',
--   reason_code='blocked') → A desbloquea → A vuelve a pedir → HTTP 409 / 23505
--   sobre private_requests_open_pair_idx. La pareja queda con el envío roto en
--   esa dirección para siempre.
--
--   Causa: la definición de «solicitud ABIERTA» estaba escrita de dos maneras
--   distintas. requests_send y el trigger de invalidación ya consideran que una
--   fila con reason_code='blocked' NO está abierta; el índice único la seguía
--   contando como pendiente y ocupaba el hueco.
--
-- QUÉ HACE (una sola cosa)
--   Sustituye private_requests_open_pair_idx por la MISMA definición de abierto
--   que ya usan el RPC y el trigger:
--       abierta  ==  status = 'pending'
--                AND reason_code IS DISTINCT FROM 'blocked'
--
-- QUÉ NO HACE
--   * No toca datos: ni borra, ni actualiza, ni resucita ninguna fila.
--   * No limpia reason_code (eso sería resucitar la solicitud vieja: prohibido).
--   * No escribe ningún valor nuevo de status → no depende de CHECK alguno.
--   * No toca funciones, triggers, RLS, policies ni privilegios.
--   * No toca Notifications, Presence, Photo, Onboarding, OPIN ni Esencias.
--   * No toca Production.
--
-- POR QUÉ ES SEGURO
--   * El índice nuevo es MÁS permisivo que el viejo: sólo deja de contar las
--     filas que el contrato ya proyecta como `invalidated`. No puede fallar por
--     duplicados que el índice viejo ya admitía (se comprueba igualmente).
--   * La protección contra DOS solicitudes realmente abiertas se mantiene: se
--     sigue exigiendo unicidad de (from_user_id, to_user_id) entre las abiertas.
--   * El historial se conserva: la fila invalidada sigue con su id, su
--     reason_code='blocked' y su revision, y sigue proyectándose como
--     'invalidated' (requests_vm mira reason_code ANTES que status).
--   * Idempotente: se puede ejecutar dos veces; la segunda deja el mismo índice.
--
-- COSTE
--   `drop index` + `create unique index` toman un ACCESS EXCLUSIVE breve sobre
--   public.private_requests. En el QA (tabla diminuta) son milisegundos. Si
--   algún día se aplica a una tabla grande en caliente, usar CONCURRENTLY y
--   partirlo en dos pasos (fuera del alcance de este gate).
--
-- ESTRUCTURA
--   CERRADURA  confirma el destino (GUC + huella del QA)
--   BLOQUE A   medición READ ONLY (sirve de verifier antes y después)
--   BLOQUE B   el fix + postcondición que ABORTA y deshace si no se logró
--   BLOQUE C   medición final para el registro
--
-- ESTADO: ENTREGADO PARA EJECUCIÓN MANUAL DEL OWNER. NO EJECUTADO CONTRA QA.
-- Validado en un PostgreSQL 17.11 local desechable: CASE 1..9, 9/9 PASS; el
-- mismo banco con el índice viejo reproduce el 23505.
-- ============================================================================


-- ============================================================================
-- CERRADURA DE DESTINO (mismo batch, obligatorio)
-- ============================================================================
set p0.confirm_target = 'lbabocnkvdxjuddbaarn';

do $$
begin
  if current_setting('p0.confirm_target', true) is distinct from 'lbabocnkvdxjuddbaarn' then
    raise exception 'P0_FIX_ABORT[interlock]: declara el destino con  set p0.confirm_target = ''lbabocnkvdxjuddbaarn'';';
  end if;

  if not exists (select 1 from storage.buckets where name = 'profile-original') then
    raise exception 'P0_FIX_ABORT[no es el QA canónico]: falta el bucket profile-original. Detente: NO ejecutes esto aquí.';
  end if;

  raise notice 'P0_FIX_INTERLOCK_OK: destino confirmado lbabocnkvdxjuddbaarn (QA)';
end $$;


-- ============================================================================
-- BLOQUE A · MEDICIÓN READ ONLY
-- ============================================================================
select
  (select indexdef
     from pg_indexes
    where schemaname = 'public' and indexname = 'private_requests_open_pair_idx') as indice_actual,
  (select count(*) from public.private_requests
    where status = 'pending' and reason_code = 'blocked')                        as filas_pending_blocked,
  (select count(*) from public.private_requests
    where status = 'pending')                                                    as filas_pending_total,
  (select count(*)
     from (select from_user_id, to_user_id
             from public.private_requests
            where status = 'pending' and reason_code is distinct from 'blocked'
            group by from_user_id, to_user_id
           having count(*) > 1) d)                                               as pares_abiertos_duplicados,
  (select count(*)
     from pg_indexes
    where schemaname = 'public'
      and tablename  = 'private_requests'
      and indexname <> 'private_requests_open_pair_idx'
      and indexdef like 'CREATE UNIQUE INDEX%'
      and indexdef like '%(from_user_id, to_user_id)%'
      and indexdef like '%WHERE%')                                               as otros_indices_unicos_del_par;

do $$
declare
  v_dup integer;
  v_otros integer;
begin
  select count(*) into v_dup
    from (select from_user_id, to_user_id
            from public.private_requests
           where status = 'pending' and reason_code is distinct from 'blocked'
           group by from_user_id, to_user_id
          having count(*) > 1) d;

  if v_dup > 0 then
    raise exception 'P0_FIX_ABORT[datos]: hay % pares con más de una solicitud abierta; el índice único no puede crearse y algo más está roto. NO continuar', v_dup;
  end if;

  select count(*) into v_otros
    from pg_indexes
   where schemaname = 'public'
     and tablename  = 'private_requests'
     and indexname <> 'private_requests_open_pair_idx'
     and indexdef like 'CREATE UNIQUE INDEX%'
     and indexdef like '%(from_user_id, to_user_id)%'
     and indexdef like '%WHERE%';

  if v_otros > 0 then
    raise exception 'P0_FIX_ABORT[índice gemelo]: hay % índice(s) único(s) parcial(es) más sobre (from_user_id,to_user_id). Mientras exista uno, el defecto sigue vivo. Medirlo antes de seguir.', v_otros;
  end if;

  if to_regclass('public.private_requests_open_pair_idx') is null then
    raise exception 'P0_FIX_ABORT[estado]: no existe private_requests_open_pair_idx. Este fix lo SUSTITUYE; si no está, no estamos donde creemos.';
  end if;

  raise notice 'P0_FIX_PREFLIGHT_OK: sin duplicados abiertos, sin índice gemelo, índice open_pair presente';
end $$;


-- ============================================================================
-- BLOQUE B · EL FIX + POSTCONDICIÓN (todo o nada)
-- ============================================================================
begin;

drop index if exists public.private_requests_open_pair_idx;

create unique index private_requests_open_pair_idx
  on public.private_requests (from_user_id, to_user_id)
  where status = 'pending' and reason_code is distinct from 'blocked';

do $$
declare
  v_def text;
  v_uni boolean;
  v_val boolean;
  v_rea boolean;
begin
  select i.indisunique, i.indisvalid, i.indisready, pg_get_indexdef(i.indexrelid)
    into v_uni, v_val, v_rea, v_def
    from pg_index i
   where i.indexrelid = to_regclass('public.private_requests_open_pair_idx');

  if v_def is null then
    raise exception 'P0_FIX_ABORT[postcondición]: el índice no existe tras el fix';
  end if;

  if not (v_uni and v_val and v_rea) then
    raise exception 'P0_FIX_ABORT[postcondición]: índice no único o no utilizable: %', v_def;
  end if;

  if v_def not ilike '%status = ''pending''%'
     or v_def not ilike '%reason_code%'
     or v_def not ilike '%distinct from%' then
    raise exception 'P0_FIX_ABORT[postcondición]: el predicado NO es el acordado: %', v_def;
  end if;

  raise notice 'P0_FIX_POSTCONDITION_OK: %', v_def;
end $$;

commit;


-- ============================================================================
-- BLOQUE C · MEDICIÓN FINAL (para el registro)
-- ============================================================================
select
  (select indexdef
     from pg_indexes
    where schemaname = 'public' and indexname = 'private_requests_open_pair_idx') as indice_final,
  (select count(*) from public.private_requests)                                  as filas_totales,
  (select count(*) from public.private_requests
    where status = 'pending' and reason_code = 'blocked')                         as filas_pending_blocked,
  (select count(*) from public.private_requests
    where status = 'pending' and reason_code is distinct from 'blocked')          as filas_abiertas;

-- ============================================================================
-- POSTRUN (no se ejecuta aquí; lo corre quien certifica, no este fichero)
--   CASE 5: como A, tras block+unblock, requests_send(B) debe devolver 200 con
--           un id NUEVO, distinto del invalidado. No debe aparecer 23505.
--   El historial: la fila invalidada debe seguir con status='pending',
--   reason_code='blocked' y proyectarse como 'invalidated'.
-- ============================================================================
