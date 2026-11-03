-- =====================================================================
-- V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_ROLLBACK_R1.sql
--
-- Clasificación: PRODUCTION_ROLLBACK_CANDIDATE / OWNER_RUN_ONLY / DO_NOT_EXECUTE_NOW
-- Proyecto destino: PRODUCTION  uvggszuvxdrdbaaedqyr
-- Gate:   V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1
--
-- ESTE ARCHIVO NO SE EJECUTA AHORA. Se prepara y se queda al lado del packet
-- por si la ejecución tuviera que revertirse.
--
-- QUÉ REVIERTE
--   · PIEZA 2 (guarda): vuelve a la versión PRE-fix, byte a byte:
--       security definer + mark de sesión `chactivo.notification_emit`
--       huella: abea868a467c54ea4d8deb55e7c22f75 (LF) · 7cb96f242592ed2eb32fc1ba1eba2e61 (CRLF)
--   · PIEZA 1 (columna): `alter table public.user_preferences drop column preferences`
--       **SÓLO** si se puede demostrar que no contiene información real.
--       La condición de seguridad es la de abajo, y el script la verifica solo.
--
-- ---------------------------------------------------------------------
-- CONDICIÓN DE SEGURIDAD PARA `DROP COLUMN preferences`
-- ---------------------------------------------------------------------
--   Se permite el DROP únicamente si TODAS las filas de user_preferences
--   tienen `preferences` igual a '{}'::jsonb, o si la tabla está vacía.
--   En cualquier otro caso el script NO borra: deja la columna con sus datos
--   y revierte sólo la guarda. Es deliberado.
--
--   Por qué: la columna es aditiva y el código anterior la ignora. Si ya hay
--   preferencias reales escritas por usuarios, borrarla es una pérdida de datos
--   silenciosa que no deshace nada: la guarda (pieza 2) se revierte igual sin
--   tocar la columna. Revertir la guarda y conservar la columna es el estado
--   seguro por defecto.
--
--   Si aun así hiciera falta un borrado completo con datos, primero se exporta:
--
--     -- EXPORTAR ANTES DE CUALQUIER BORRADO (ejecutar aparte, sólo lectura):
--     select user_id, preferences, updated_at
--       from public.user_preferences
--      where preferences is distinct from '{}'::jsonb
--      order by user_id;
--
--   y después se decide explícitamente con el owner. No lo hace este script.
--
-- ---------------------------------------------------------------------
-- QUÉ SIGNIFICA REVERTIR, DICHO SIN ADORNOS
-- ---------------------------------------------------------------------
--   El estado PRE-fix es el estado ROTO medido:
--     · la guarda PRE-fix bloqueaba a los 3 RPC legacy (no ponen la marca) y a
--       los 5 productores  → D-31;
--     · `notification_preferences_get/update` leen `user_preferences.preferences`,
--       que en Production no existía → fallaban en runtime.
--   Revertir devuelve exactamente eso. Es correcto como rollback, no como
--   estado deseable.
-- =====================================================================

begin;

set local lock_timeout = '5s';
set local statement_timeout = '120s';

do $pre$
declare
  v_has_col     boolean;
  v_col_type    text;
  v_guard_md5   text;
  v_guard_secdef boolean;
  v_with_data   bigint;
  v_total       bigint;
  v_safe_drop   boolean;
begin
  -- ---------------------------------------------------------------- RB-01
  -- ¿Existe la columna de la pieza 1?
  select count(*) > 0,
         max(format_type(a.atttypid, a.atttypmod))
    into v_has_col, v_col_type
    from pg_attribute a
   where a.attrelid = 'public.user_preferences'::regclass
     and a.attname = 'preferences'
     and a.attnum > 0
     and not a.attisdropped;

  -- ---------------------------------------------------------------- RB-02
  -- Estado de la guarda: ¿está aplicada la pieza 2?
  select md5(p.prosrc), p.prosecdef
    into v_guard_md5, v_guard_secdef
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname = 'notifications_writer_guard'
     and p.pronargs = 0;

  if v_guard_md5 is null then
    raise exception 'ABORT[RB-02] notifications_writer_guard() no existe: no hay nada que revertir';
  end if;

  -- Si ya es DEFINER con el cuerpo pre-fix, la pieza 2 no está aplicada.
  if v_guard_secdef and v_guard_md5 in ('abea868a467c54ea4d8deb55e7c22f75',
                                        '7cb96f242592ed2eb32fc1ba1eba2e61') then
    raise exception 'ABORT[RB-01] la guarda ya está en su forma PRE-fix (md5=%, definer=true). Este rollback no aplica.', v_guard_md5;
  end if;

  -- Si no es ni el estado post-fix ni el pre-fix, alguien tocó la función.
  if not v_guard_secdef
     and v_guard_md5 not in ('7cc90a82c845eb8d036d025a25b8f42a',   -- LF post-fix
                             'f44931b5a5e408f84426a61994a947bf')   -- CRLF post-fix
  then
    raise exception 'ABORT[RB-03] la guarda está en un estado DESCONOCIDO (md5=%, definer=%). No se revierte a ciegas.', v_guard_md5, v_guard_secdef;
  end if;

  -- ---------------------------------------------------------------- RB-04
  -- CONDICIÓN DE SEGURIDAD del DROP.
  if v_has_col then
    if v_col_type is distinct from 'jsonb' then
      raise exception 'ABORT[RB-04] user_preferences.preferences no es jsonb (tipo=%): estado inesperado, no se toca', v_col_type;
    end if;

    select count(*) filter (where preferences is distinct from '{}'::jsonb), count(*)
      into v_with_data, v_total
      from public.user_preferences;

    v_safe_drop := (v_with_data = 0);

    if v_safe_drop then
      raise notice 'RB-04: DROP permitido — 0 de % filas tienen preferences distinto de {}.', v_total;
    else
      raise notice 'RB-04: DROP DENEGADO — % de % filas tienen preferences con contenido real. Se revierte SÓLO la guarda; la columna se conserva.', v_with_data, v_total;
    end if;
  else
    v_safe_drop := false;
    raise notice 'RB-04: la columna preferences no existe; sólo se revierte la guarda.';
  end if;
end
$pre$;

-- =====================================================================
-- PIEZA 2 · restaurar la guarda PRE-fix, byte a byte
--   (idéntica al cuerpo canónico del paquete P0; huella verificada abajo)
-- =====================================================================
create or replace function public.notifications_writer_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  if current_setting('chactivo.notification_emit', true) is distinct from 'on' then
    raise exception 'NOTIFICATION_WRITER_FORBIDDEN'
      using hint = 'public.notifications sólo se escribe vía public.notification_emit().';
  end if;
  return new;
end
$fn$;

-- =====================================================================
-- PIEZA 1 · drop CONDICIONAL
--   Se hace con SQL dinámico para que la decisión se tome con la medición de
--   dentro de la misma transacción, no con una suposición del que lee el
--   fichero. Si hay datos, NO se borra.
-- =====================================================================
do $drop$
declare
  v_with_data bigint;
begin
  if not exists (select 1 from pg_attribute a
                  where a.attrelid = 'public.user_preferences'::regclass
                    and a.attname = 'preferences'
                    and a.attnum > 0 and not a.attisdropped) then
    raise notice 'PIEZA 1: preferences ya no existe, nada que borrar.';
    return;
  end if;

  select count(*) into v_with_data
    from public.user_preferences
   where preferences is distinct from '{}'::jsonb;

  if v_with_data > 0 then
    -- Condición de seguridad: no se borra información real.
    raise notice 'PIEZA 1: NO se borra preferences (% filas con datos). La columna queda, sin tocar.', v_with_data;
    return;
  end if;

  execute 'alter table public.user_preferences drop column preferences';
  raise notice 'PIEZA 1: preferences borrada (estaba vacía en todas las filas).';
end
$drop$;

-- =====================================================================
-- POST: comprobar que la reversión quedó coherente
-- =====================================================================
do $post$
declare
  v_secdef boolean;
  v_md5    text;
  v_cfg    text[];
  v_has    boolean;
  v_missing text[];
begin
  select p.prosecdef, md5(p.prosrc), p.proconfig
    into v_secdef, v_md5, v_cfg
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'notifications_writer_guard' and p.pronargs = 0;

  if v_secdef is not true then
    raise exception 'ROLLBACK[POST-01] la guarda no volvió a SECURITY DEFINER';
  end if;
  if v_md5 not in ('abea868a467c54ea4d8deb55e7c22f75','7cb96f242592ed2eb32fc1ba1eba2e61') then
    raise exception 'ROLLBACK[POST-01] el cuerpo restaurado no coincide con el PRE-fix canónico (md5=%)', v_md5;
  end if;
  if v_cfg is null or not ('search_path=public, pg_temp' = any(v_cfg)) then
    raise exception 'ROLLBACK[POST-01] la guarda no tiene search_path = public, pg_temp';
  end if;

  -- La columna: o no está, o está con sus datos (nunca a medias).
  select exists (select 1 from pg_attribute a
                  where a.attrelid = 'public.user_preferences'::regclass
                    and a.attname = 'preferences' and a.attnum > 0 and not a.attisdropped)
    into v_has;

  raise notice 'POST: guarda PRE-fix restaurada (md5=%); columna preferences %', v_md5,
    case when v_has then 'CONSERVADA' else 'AUSENTE' end;

  -- Las 8 columnas legacy nunca se tocan, ni en el rollback.
  select array_agg(e.col) into v_missing
    from (values ('user_id'),('theme'),('language'),('hidden_from_discovery'),
                 ('show_online_status'),('allow_private_requests'),('created_at'),('updated_at')) e(col)
   where not exists (select 1 from pg_attribute a
                      where a.attrelid = 'public.user_preferences'::regclass
                        and a.attname = e.col and a.attnum > 0 and not a.attisdropped);
  if v_missing is not null then
    raise exception 'ROLLBACK[POST-02] faltan columnas legacy: %', array_to_string(v_missing, ', ');
  end if;
end
$post$;

commit;

-- =====================================================================
-- Informe final: qué quedó y por qué
--   Se lee con `to_jsonb(fila)` para no referenciar la columna `preferences`
--   por nombre: así este SELECT funciona tanto si se borró como si no.
-- =====================================================================
select 'REVERSION_APLICADA' as resultado,
       (select p.prosecdef
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'notifications_writer_guard' and p.pronargs = 0) as guarda_es_definer,
       (select md5(p.prosrc)
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname = 'notifications_writer_guard' and p.pronargs = 0) as guarda_md5,
       (select exists (select 1 from pg_attribute a
                        where a.attrelid = 'public.user_preferences'::regclass
                          and a.attname = 'preferences' and a.attnum > 0 and not a.attisdropped)) as columna_preferences_presente,
       (select count(*) from public.user_preferences t
         where to_jsonb(t) ? 'preferences'
           and (to_jsonb(t) -> 'preferences') is distinct from '{}'::jsonb) as filas_con_datos,
       (select count(*) from public.user_preferences) as filas_totales;

