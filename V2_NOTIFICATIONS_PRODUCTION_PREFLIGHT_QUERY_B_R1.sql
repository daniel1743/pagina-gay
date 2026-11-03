-- =====================================================================
-- CHACTIVO · V2 · NOTIFICACIONES · PREFLIGHT · QUERY B
-- ARTIFACT_ID = V2_NOTIFICATIONS_PRODUCTION_PREFLIGHT_QUERY_B_R1_63A0C5D8
-- =====================================================================
--
-- PROYECTO    : PRODUCTION  —  Chactivo V2
-- PROJECT REF : uvggszuvxdrdbaaedqyr
-- DESTINO     : Production uvggszuvxdrdbaaedqyr
-- MODO        : READ_ONLY / PRODUCTION ONLY / NO DATA ROWS / NO MUTATION
--
-- QUÉ RESPONDE (una sola sentencia `select`):
--   Si las 13 funciones canónicas de notificaciones existen en este
--   proyecto, con qué firma, con qué definición y con qué estado.
--   Columnas:
--     canonical_function   nombre canónico esperado
--     production_present   YES / NO
--     signature            firma REAL (args + retorno + DEFINER/INVOKER),
--                          o la esperada marcada «ausente»
--     definition_id        md5(prosrc) — identifica la DEFINICIÓN, no el
--                          objeto. Se entrega; no se interpreta aquí.
--     status               ABSENT_IN_PRODUCTION
--                          PRESENT · SIGNATURE_MATCH
--                          PRESENT · SIGNATURE_DIFFERS
--                          PRESENT · NOT_IN_CANONICAL   (fila 99)
--                          PRESENT · OVERLOAD_IN_PRODUCTION (fila 98)
--
--   SIGNATURE_MATCH / SIGNATURE_DIFFERS comparan SOLO TIPOS, en el orden
--   declarado y sin espacios. Los NOMBRES de parámetro no se comparan: son
--   irrelevantes para la identidad de una función y PostgreSQL los incluye
--   en pg_get_function_identity_arguments(), de modo que compararlos
--   producía DIFFERS falsos. Los nombres se siguen viendo en la columna
--   `signature`, que es la firma real y sirve para leer la definición.
--
--   Resuelve una única pregunta: el recon agregado cuenta 11 funciones
--   frente a las 13 canónicas, y hay que saber CUÁLES. No reabre las
--   columnas `read` / `notification_type` ni la policy
--   `user_preferences.user_preferences_own_all`: ya están identificadas.
--
-- ---------------------------------------------------------------------
-- AVISO: NO EJECUTAR EN QA lbabocnkvdxjuddbaarn
-- ---------------------------------------------------------------------
-- El destino es Production y sólo Production. El preflight de QA es
-- QUERY A:  V2_NOTIFICATIONS_QA_PREFLIGHT_QUERY_A_R1.sql
--
-- No hay detección de project ref dentro del SQL, y no se finge que la
-- haya: PostgreSQL no expone el ref del proyecto de forma fiable en el
-- SQL Editor. La comprobación es el selector de proyecto de la consola y
-- la lectura del resultado.
--
-- AVISO DE LECTURA (actualizado 2026-10-28): cuando esta cabecera se
-- escribió, QA no tenía funciones de notificaciones y «casi todo ABSENT»
-- servía para detectar QA. YA NO SIRVE: tras aplicar el sustrato, QA tiene
-- estas funciones y su salida sería mayoritariamente PRESENT. El
-- discriminador fiable es el artefacto de preferencias
-- (V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql):
-- en Production, `2_COLUMNS.columnas_reales` muestra las 8 columnas legacy
-- y `preferences_present = NO`; en QA la tabla es la canónica de 5
-- columnas con `preferences_present = YES`.
--
-- Contenido: NINGUNA escritura. NINGUNA lectura de filas de negocio.
-- Sólo catálogo: pg_proc, pg_namespace. Sin `::regclass`, sin
-- to_regclass, sin has_*_privilege, sin information_schema.
-- `md5(prosrc)` es `md5` del núcleo, no pgcrypto.
--
-- Procedencia: cuerpo extraído SIN CAMBIOS de
--   V2_NOTIFICATIONS_QA_RECONCILIATION_PREFLIGHT_R1.sql
--   SHA-256 beb605f7561c10b3e4bdea00c44c4743c885a9d493652cde08e0e8ddeb757bf1
--   líneas 441-518 de ese archivo. Sólo la cabecera es nueva.
-- Validado en PostgreSQL 17.11 desechable en el gate anterior; este
-- archivo no se ha vuelto a ejecutar.
--
-- REVISIÓN R1.1 (2026-10-28) — DEFECTO CORREGIDO
--   La comparación de firma usaba pg_get_function_identity_arguments(),
--   que INCLUYE los nombres de parámetro, contra un valor esperado que sólo
--   contiene tipos. Resultado: toda función con argumentos y parámetros
--   nombrados salía PRESENT · SIGNATURE_DIFFERS aunque sus tipos
--   coincidieran exactamente. Medido en réplica 17.11: 3 de 3 funciones con
--   argumentos (notification_emit, notification_preferences_update,
--   notifications_mark_read) daban DIFFERS con los tipos correctos.
--   Corrección: se compara format_type() sobre proargtypes — sólo tipos, en
--   orden, con coalesce a '' para las funciones sin argumentos.
--   La salida es idéntica en columnas y filas; sólo cambia el valor de
--   `status` cuando la única diferencia eran los nombres.
--   SHA-256 anterior `075d1e70…` queda SUPERADO; el nuevo SHA se registra
--   en el paquete de ejecución, porque un fichero no puede contener su
--   propio hash.
--   ARTIFACT_ID se mantiene sin cambios a propósito: identifica el gate y
--   la pregunta, no los bytes. La identidad de bytes es el SHA-256.
--   Re-validado en PostgreSQL 17.11 desechable después del cambio, con dos
--   controles: tipos correctos con nombres (MATCH) y tipo distinto
--   (DIFFERS), más función sin argumentos (MATCH, no NULL).
-- =====================================================================

-- ---------------------------------------------------------------------
-- QUERY B · Production uvggszuvxdrdbaaedqyr · funciones · READ_ONLY
-- ---------------------------------------------------------------------
with
nsp as (
  select oid from pg_namespace where nspname = 'public'
),
expected(canonical_function, signature) as (
  values
    ('notification_emit',                          'uuid,uuid,text,text,text,text,jsonb,text,uuid,text'),
    ('notifications_sync_read_state',              ''),
    ('notifications_writer_guard',                 ''),
    ('notifications_produce_private_message',      ''),
    ('notifications_produce_opin_comment',         ''),
    ('notifications_produce_opin_reaction',        ''),
    ('notifications_produce_private_request',      ''),
    ('notifications_produce_private_request_status',''),
    ('notifications_mark_read',                    'uuid'),
    ('notifications_mark_all_read',                ''),
    ('notifications_unread_count',                 ''),
    ('notification_preferences_get',               ''),
    ('notification_preferences_update',            'jsonb')
),
allf as (
  select p.proname,
         p.oid,
         -- Sólo TIPOS, en orden de declaración, sin nombres de parámetro
         -- (ver REVISIÓN R1.1 en la cabecera). coalesce porque string_agg
         -- devuelve NULL cuando la función no tiene argumentos y la firma
         -- esperada de esas funciones es la cadena vacía, no NULL.
         coalesce(regexp_replace((select string_agg(format_type(t.t, null), ',' order by t.ord)
                                    from unnest(p.proargtypes::oid[]) with ordinality as t(t, ord)),
                                 '\s+', '', 'g'), '') as sig,
         pg_get_function_identity_arguments(p.oid) as sig_pretty,
         pg_get_function_result(p.oid) as ret,
         p.prosecdef,
         md5(p.prosrc) as def_id
    from pg_proc p
    join nsp on nsp.oid = p.pronamespace
   where p.prokind = 'f'
     and p.proname like 'notification%'
),
found as (
  select distinct on (proname) * from allf order by proname, oid
),
dups as (
  select proname, count(*) as n from allf group by proname having count(*) > 1
)
select * from (
  select round(90 + row_number() over (order by e.canonical_function) / 1000.0, 3) as ord,
         e.canonical_function,
         case when f.proname is null then 'NO' else 'YES' end as production_present,
         case when f.proname is null
              then e.canonical_function || '(' || e.signature || ') · esperada, ausente'
              else f.proname || '(' || f.sig_pretty || ') · ' || f.ret
                   || case when f.prosecdef then ' [SECURITY DEFINER]' else ' [SECURITY INVOKER]' end
         end as signature,
         coalesce(f.def_id, '-') as definition_id,
         case
           when f.proname is null
             then 'ABSENT_IN_PRODUCTION'
           when f.sig = e.signature
             then 'PRESENT · SIGNATURE_MATCH'
           else 'PRESENT · SIGNATURE_DIFFERS'
         end as status
    from expected e
    left join found f on f.proname = e.canonical_function
  union all
  select 99.0,
         f.proname,
         'YES' as production_present,
         f.proname || '(' || f.sig_pretty || ') · ' || f.ret
           || case when f.prosecdef then ' [SECURITY DEFINER]' else ' [SECURITY INVOKER]' end,
         f.def_id,
         'PRESENT · NOT_IN_CANONICAL' as status
    from found f
   where not exists (select 1 from expected e where e.canonical_function = f.proname)
  union all
  select 98.0,
         d.proname,
         'YES' as production_present,
         'sobrecarga: ' || d.n || ' funciones con el mismo nombre',
         '-',
         'PRESENT · OVERLOAD_IN_PRODUCTION' as status
    from dups d
) s
order by 1, 2;
