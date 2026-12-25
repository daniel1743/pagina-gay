-- =====================================================================
-- CHACTIVO · V2 · NOTIFICACIONES · PRODUCTION · user_preferences · READ_ONLY
-- Gate        : preparado en V2_NOTIFICATIONS_USER_PREFERENCES_QA_FINAL_AUDIT_R1
-- ARTIFACT_ID = V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1_2F9A64B3
-- =====================================================================
--
-- PROYECTO    : PRODUCTION  —  Chactivo V2
-- PROJECT REF : uvggszuvxdrdbaaedqyr
-- DESTINO     : Production uvggszuvxdrdbaaedqyr
-- MODO        : READ_ONLY / PRODUCTION ONLY / NO DATA ROWS / NO MUTATION
-- ESTADO      : PREPARADO · NO EJECUTADO
--
-- QUÉ VERIFICA (una sola sentencia `select`)
--   Únicamente tres cosas, sobre PUBLIC.USER_PREFERENCES y las dos funciones
--   de preferencias que el incidente pudo dejar en Production:
--     1_CONTEXT    dónde estoy, si la tabla y las dos funciones existen
--     2_COLUMNS    columnas REALES de public.user_preferences
--                  (¿existe `preferences`? ¿de qué tipo?)
--     3_FUNCTIONS  cuerpo de notification_preferences_get/update:
--                  firma, SECURITY, md5(prosrc), cuántas veces nombran
--                  `preferences` y en qué líneas
--     4_VERDICT    clasificación derivada
--
--   Clasificación que se busca confirmar:
--     POTENTIAL_RUNTIME_BREAKAGE / READ_ONLY_VERIFICATION_REQUIRED
--   o bien
--     NO_BREAKAGE_DETECTED
--
-- ---------------------------------------------------------------------
-- AVISO: NO EJECUTAR EN QA lbabocnkvdxjuddbaarn
-- ---------------------------------------------------------------------
-- El destino es Production y sólo Production. Es READ_ONLY y por tanto
-- incapaz de mutar, pero su lectura está calibrada contra el estado de
-- Production. La consulta de QA es QUERY A:
--     V2_NOTIFICATIONS_QA_PREFLIGHT_QUERY_A_R1.sql
--
-- No hay detección de project ref dentro del SQL y no se finge que la
-- haya: la comprobación es leer 1_CONTEXT y 4_VERDICT.
--
-- Contenido: NINGUNA escritura. NINGUNA lectura de filas de negocio.
-- Sólo catálogo: pg_class, pg_namespace, pg_attribute, pg_attrdef, pg_proc.
-- Sin `::regclass`, sin to_regclass, sin has_*_privilege, sin
-- information_schema. `md5(prosrc)` es `md5` del núcleo, no pgcrypto.
-- `pg_get_function_identity_arguments(oid)` / `pg_get_function_result(oid)`
-- son OID-based y no resuelven nombres.
--
-- POR QUÉ NO SE ARREGLA NADA AQUÍ
--   El incidente dejó en Production dos funciones (§6 del paquete) que
--   probablemente referencian una columna que la tabla de Production no
--   tiene. Corregir sin medir sería inventar. Primero se mide; la eventual
--   corrección es decisión del owner en otro gate.
-- =====================================================================

with
ns as (
  select oid from pg_namespace where nspname = 'public'
),
rel as (
  select c.oid, c.relkind::text as kind
    from pg_class c
    join ns on ns.oid = c.relnamespace
   where c.relname = 'user_preferences'
),
cols as (
  select a.attname,
         format_type(a.atttypid, a.atttypmod) as typ,
         a.attnotnull,
         pg_get_expr(d.adbin, d.adrelid) as def,
         a.attnum
    from pg_attribute a
    join rel r on r.oid = a.attrelid
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
   where a.attnum > 0
     and not a.attisdropped
),
col_list as (
  select string_agg(attname || ' ' || typ, ', ' order by attnum) as actual,
         count(*)::text as n
    from cols
),
fns as (
  select p.oid,
         p.proname,
         p.pronargs,
         p.prosecdef,
         coalesce(p.prosrc, '') as prosrc,
         pg_get_function_identity_arguments(p.oid) as args,
         pg_get_function_result(p.oid)          as ret
    from pg_proc p
    join ns on ns.oid = p.pronamespace
   where p.proname in ('notification_preferences_get', 'notification_preferences_update')
),
fns_o as (
  -- ord determinista sin funciones de ventana: cuántas firmas menores hay
  select f.*,
         (select count(*)
            from fns g
           where (g.proname, g.pronargs) < (f.proname, f.pronargs)) as o,
         (length(f.prosrc) - length(replace(f.prosrc, 'preferences', '')))
           / length('preferences') as refs_count,
         array_to_string(
           (select array_agg(m[1])
              from regexp_matches(f.prosrc, '[^\n]*preferences[^\n]*', 'g') m),
           ' | ') as refs_lines
    from fns f
),
expected_cols(colname, o) as (
  values ('user_id',     1),
         ('locale',      2),
         ('timezone',    3),
         ('preferences', 4),
         ('updated_at',  5)
),
rows_all as (
  -- ---------------------------------------------------------------- 1
  select round(1.0,  2) as ord, '1_CONTEXT' as section, 'database' as item,
         current_database()::text as value
  union all
  select round(1.05, 2), '1_CONTEXT', 'current_user', current_user::text
  union all
  select round(1.1,  2), '1_CONTEXT', 'public.user_preferences',
         case when not exists (select 1 from rel) then 'ABSENT'
              else 'PRESENT · relkind=' || (select kind from rel) end
  union all
  select round(1.2,  2), '1_CONTEXT', 'notification_preferences_get',
         case when exists (select 1 from fns where proname = 'notification_preferences_get')
              then 'PRESENT' else 'ABSENT' end
  union all
  select round(1.3,  2), '1_CONTEXT', 'notification_preferences_update',
         case when exists (select 1 from fns where proname = 'notification_preferences_update')
              then 'PRESENT' else 'ABSENT' end

  -- ---------------------------------------------------------------- 2
  union all
  select round(2.0 + e.o / 10.0, 2), '2_COLUMNS', 'esperada · ' || e.colname,
         case
           when not exists (select 1 from rel) then 'ABSENT · tabla ausente'
           when not exists (select 1 from cols c where c.attname = e.colname)
             then 'ABSENT'
           else 'PRESENT · ' || (select typ from cols c where c.attname = e.colname)
                || case when (select attnotnull from cols c where c.attname = e.colname)
                        then ' NOT NULL' else ' NULL' end
                || case when (select def from cols c where c.attname = e.colname) is null
                        then ' · sin default'
                        else ' · default ' || (select def from cols c where c.attname = e.colname) end
         end
    from expected_cols e
  union all
  select round(2.6, 2), '2_COLUMNS', 'columnas_reales',
         coalesce((select actual from col_list), '(tabla ausente)')
  union all
  select round(2.7, 2), '2_COLUMNS', 'column_count',
         coalesce((select n from col_list), '0')
  union all
  select round(2.8, 2), '2_COLUMNS', 'preferences_present',
         case when not exists (select 1 from rel) then 'TABLE_ABSENT'
              when exists (select 1 from cols where attname = 'preferences') then 'YES'
              else 'NO' end

  -- ---------------------------------------------------------------- 3
  union all
  select round(3.0, 2), '3_FUNCTIONS', 'funciones_encontradas',
         coalesce((select string_agg(proname || '(' || args || ')', ', ' order by proname, args)
                     from fns),
                  '(ninguna)')
  union all
  select round(3.1 + f.o / 10.0, 2), '3_FUNCTIONS', f.proname || ' · signature',
         f.proname || '(' || f.args || ') → ' || f.ret
         || case when f.prosecdef then ' [SECURITY DEFINER]' else ' [SECURITY INVOKER]' end
    from fns_o f
  union all
  select round(3.3 + f.o / 10.0, 2), '3_FUNCTIONS', f.proname || ' · definition_id',
         'md5(prosrc)=' || md5(f.prosrc) || ' · len=' || length(f.prosrc)
    from fns_o f
  union all
  select round(3.5 + f.o / 10.0, 2), '3_FUNCTIONS', f.proname || ' · refs_preferences',
         case when f.refs_count > 0 then 'YES · ' || f.refs_count::text || ' ocurrencias'
              else 'NO' end
    from fns_o f
  union all
  select round(3.7 + f.o / 10.0, 2), '3_FUNCTIONS', f.proname || ' · lines_with_preferences',
         coalesce(left(f.refs_lines, 700), '(ninguna)')
    from fns_o f
  union all
  select round(3.9, 2), '3_FUNCTIONS', 'esperado',
         'si la columna preferences no existe, ninguna función debe nombrarla'
  union all
  select round(3.95, 2), '3_FUNCTIONS', 'NOTA',
         'production_present NO significa promovido: ver V2_PRODUCTION_PROMOTION_MANIFEST_R1.md'

  -- ---------------------------------------------------------------- 4
  union all
  select round(4.0, 2), '4_VERDICT', 'tabla_presente',
         case when not exists (select 1 from rel) then 'NO' else 'YES' end
  union all
  select round(4.1, 2), '4_VERDICT', 'preferences_column',
         case when not exists (select 1 from rel) then 'TABLE_ABSENT'
              when exists (select 1 from cols where attname = 'preferences') then 'PRESENT'
              else 'ABSENT' end
  union all
  select round(4.2, 2), '4_VERDICT', 'funciones_que_referencian_preferences',
         (select count(*)::text from fns_o where refs_count > 0)
  union all
  select round(4.3, 2), '4_VERDICT', 'runtime_breakage_expected',
         case
           when not exists (select 1 from rel) then 'NOT_APPLICABLE · tabla ausente'
           when exists (select 1 from cols where attname = 'preferences') then 'NO'
           when (select count(*) from fns_o where refs_count > 0) > 0 then 'YES'
           else 'NO'
         end
  union all
  select round(4.4, 2), '4_VERDICT', 'classification',
         case
           when not exists (select 1 from rel) then 'TABLE_ABSENT · nada que clasificar'
           when exists (select 1 from cols where attname = 'preferences') then 'NO_BREAKAGE_DETECTED'
           when (select count(*) from fns_o where refs_count > 0) > 0
             then 'POTENTIAL_RUNTIME_BREAKAGE / READ_ONLY_VERIFICATION_REQUIRED'
           else 'NO_BREAKAGE_DETECTED'
         end
)
select ord, section, item, value
  from rows_all
 order by ord, section, item;
