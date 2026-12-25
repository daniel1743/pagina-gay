-- ============================================================================
-- V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R2
-- ============================================================================
-- STATUS              = READ_ONLY_NOT_EXECUTED
-- TARGET_PROJECT_REF  = uvggszuvxdrdbaaedqyr
-- GATE_ID             = V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_SEAL_R2
-- FECHA               = 2026-10-30
-- ROL                 = AGENTE 2 MORADO — SUPABASE / PRODUCTION PREFLIGHT GOVERNANCE
-- MODO                = READ_ONLY ARTIFACT PREPARATION ONLY
--
-- LINAJE Y ALCANCE DE ESTA REVISIÓN
--   R1 (`V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R1.sql`, SHA-256
--   86cfe2e68e0757468a31e5128b1dc0129c582aeac8c952b3040d079fd00d24e3) queda
--   SUPERSEDED_DO_NOT_EXECUTE: no se modifica, no se sobrescribe y su hash no se
--   reutiliza. Esta R2 es una copia byte a byte de R1 con TRES cambios y ninguno
--   más:
--     1. esta cabecera de identidad y linaje;
--     2. el defecto PREFLIGHT_GUARD_DEFECT_R1 en el bloque 0b: la acumulación de
--        motivos usaba `faltantes || 'texto'` sobre un `text[]` inicializado con
--        `array[]::text[]`. En PostgreSQL 17 eso no concatena: resuelve como
--        `anyarray || anyarray` e intenta parsear el escalar como literal de
--        array, y aborta con `malformed array literal`. Se sustituye por
--        `array_append(...)`, que no depende de la dimensionalidad del array.
--     3. el defecto PREFLIGHT_INDEX_PREDICATE_DEFECT_R1 en el bloque 1:
--        `coalesce(x.indpred, '(sin predicado)')` trata `pg_index.indpred` como
--        texto, pero su tipo es `pg_node_tree`: PostgreSQL aborta con
--        `cannot accept a value of type pg_node_tree`, y al abortar dentro de la
--        transacción read-only **se pierden los 15 bloques restantes**. El fallo
--        se reprodujo en PG 17.11 sobre un target simulado CORRECTO, es decir, no
--        depende del target. Se sustituye por `pg_get_expr(x.indpred, x.indrelid)`,
--        que es la misma expresión renderizada como texto: misma columna, mismo
--        significado, sólo se corrige la conversión.
--   Todo lo demás —transacción read-only, guard de target por invariantes, los 16
--   bloques de medición, O-01 PRESERVE_UNTOUCHED, ausencia de `auth.users`,
--   `prosrc` nunca impreso, ROLLBACK final— es idéntico a R1.
--
--   La corrección del guard NO cambia el veredicto en ningún caso: en un target
--   correcto el defecto estaba dormido (el guard no acumulaba nada) y en un target
--   equivocado abortaba igual, pero con un mensaje de error de sintaxis en vez de
--   TARGET_PROOF_FAILED. R2 conserva el aborto y recupera el diagnóstico.
--   La corrección del índice tampoco cambia el alcance: no añade ni quita ninguna
--   medición, sólo permite que el bloque 1 se imprima y que los bloques 2..14
--   lleguen a ejecutarse.
--
-- OBJETIVO
--   Medir, sin ejecutar, el estado estructural real de Production antes de
--   construir cualquier candidato de identity cutover. Cierra los huecos que el
--   recon y el diseño declararon UNKNOWN: índices, claves foráneas y su acción,
--   RLS, políticas, grants, default ACL, triggers, firmas y huellas de funciones,
--   publicación de Realtime, buckets y políticas de Storage, y extensiones.
--
--   Regla de lectura: NINGÚN bloque emite "PASS". Emite lo OBSERVADO. La ausencia
--   se imprime como ausencia. Un catálogo que no se puede leer no se convierte en
--   aprobado: se declara UNKNOWN en la entrega.
--
-- PROHIBICIONES DE ESTE ARTEFACTO
--   1. Ninguna sentencia de escritura, de definición ni de control de acceso.
--   2. No se ejecuta aquí: se entrega sellado, con SHA-256, para autorización
--      explícita del owner (mismo formato que B01 y A5.2).
--   3. No se tocan usuarios de Auth: ni alta, ni baja, ni metadata, ni password,
--      ni sesión. Los usuarios preexistentes quedan PRESERVE_UNTOUCHED (O-01).
--   4. No se imprime ningún secreto: ni claves, ni JWT, ni tokens, ni passwords.
--      Sólo metadatos de catálogo. `pg_proc.prosrc` nunca se imprime: sólo su
--      huella md5 y su longitud.
--   5. No se leen filas de dominio. No hay SELECT sobre tablas de negocio: sólo
--      catálogos del sistema y metadatos de Storage (`storage.buckets`, sin
--      objetos, sin contenido, sin rutas).
--   6. No se invoca ninguna función de la aplicación. No hay RPC con efectos.
--
-- CÓMO SE GARANTIZA QUE NO MUTA
--   (a) La transacción se declara READ ONLY como PRIMERA sentencia de la primera
--       transacción. En ese modo el servidor RECHAZA cualquier escritura que se
--       colara en el archivo, antes de tocar nada.
--   (b) El archivo termina en descarte explícito: ROLLBACK.
--   (c) Auditoría estática: no hay sentencias mutantes. Las palabras reservadas
--       sólo aparecen, si aparecen, dentro de comentarios como este.
--
-- CÓMO SE GARANTIZA EL TARGET
--   Bloque 0 imprime las invariantes estructurales que sólo tiene este proyecto
--   (Production: advisor_sessions, tarot_cards, user_migration_map,
--   auth_identity_links, r25_safe_top_participants, bucket user-media) y las que
--   hoy sólo tiene QA (platform_settings, product_rules). Después, un guard
--   ABORTA la transacción si falta cualquier invariante o si aparece un marcador
--   de QA. Aborta ANTES de la primera medición.
--
-- NOTA DE EJECUCIÓN (para el owner, cuando autorice)
--   Ejecutar en una sesión NUEVA del editor SQL de Production, el archivo entero
--   de una sola vez. Si el cliente ya abrió una transacción propia, la sentencia
--   de modo read-only avisará y puede rechazar: en ese caso, abrir otra sesión.
--   Con el guard abortando, el resto del archivo no se ejecuta y no se mide nada.
--
-- FIJACIÓN DE INTEGRIDAD
--   Antes de ejecutar, el owner debe autorizar con el SHA-256 de ESTE archivo.
--   Si el archivo cambia, cambia el hash: se declara uno nuevo y no se reutiliza
--   la autorización anterior.
-- ============================================================================

begin;

-- Garantía dura: si alguna sentencia de este archivo intentara escribir, el
-- servidor la rechaza aquí y no en un rollback posterior.
set transaction read only;

-- ============================================================================
-- BLOQUE 0 · TARGET_PROOF (evidencia) — no aborta, sólo muestra
-- ============================================================================
select '0_TARGET_PROOF' as bloque,
       i.invariante,
       i.esperado,
       i.observado,
       case when i.observado = i.esperado then 'SI' else 'NO' end as coincide
from (
  select 'public.advisor_sessions existe'          as invariante, true  as esperado,
         (to_regclass('public.advisor_sessions') is not null)   as observado
  union all
  select 'public.tarot_cards existe', true,
         (to_regclass('public.tarot_cards') is not null)
  union all
  select 'public.user_migration_map existe', true,
         (to_regclass('public.user_migration_map') is not null)
  union all
  select 'public.auth_identity_links existe', true,
         (to_regclass('public.auth_identity_links') is not null)
  union all
  select 'public.advisor_session_create existe', true,
         exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'advisor_session_create')
  union all
  select 'public.r25_safe_top_participants existe', true,
         exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'r25_safe_top_participants')
  union all
  select 'bucket user-media existe', true,
         exists (select 1 from storage.buckets where name = 'user-media')
  union all
  select 'marcador de QA public.platform_settings ausente', false,
         (to_regclass('public.platform_settings') is not null)
  union all
  select 'marcador de QA public.product_rules ausente', false,
         (to_regclass('public.product_rules') is not null)
  union all
  select 'marcador de QA public.profile_photo_versions ausente', false,
         (to_regclass('public.profile_photo_versions') is not null)
) i;

-- ============================================================================
-- BLOQUE 0b · GUARD — aborta si el target no queda demostrado
-- ============================================================================
do $guard$
declare
  faltantes text[] := array[]::text[];
  marcadores text[] := array[]::text[];
begin
  if to_regclass('public.advisor_sessions')    is null then faltantes := array_append(faltantes, 'public.advisor_sessions'); end if;
  if to_regclass('public.tarot_cards')         is null then faltantes := array_append(faltantes, 'public.tarot_cards'); end if;
  if to_regclass('public.user_migration_map')  is null then faltantes := array_append(faltantes, 'public.user_migration_map'); end if;
  if to_regclass('public.auth_identity_links') is null then faltantes := array_append(faltantes, 'public.auth_identity_links'); end if;
  if not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname in ('advisor_session_create','r25_safe_top_participants')
                 group by 1 having count(*) = 2) then
    faltantes := array_append(faltantes, 'funciones advisor_session_create / r25_safe_top_participants');
  end if;
  if not exists (select 1 from storage.buckets where name = 'user-media') then
    faltantes := array_append(faltantes, 'bucket user-media');
  end if;

  if array_length(faltantes, 1) is not null then
    raise exception 'TARGET_PROOF_FAILED: no se reconoce uvggszuvxdrdbaaedqyr. Faltan invariantes: %',
      array_to_string(faltantes, ' | ')
      using hint = 'NO CONTINUAR. El preflight se aborto antes de medir. No se leyo ningun dato de negocio.';
  end if;

  if to_regclass('public.platform_settings')       is not null then marcadores := array_append(marcadores, 'public.platform_settings'); end if;
  if to_regclass('public.product_rules')           is not null then marcadores := array_append(marcadores, 'public.product_rules'); end if;
  if to_regclass('public.profile_photo_versions')  is not null then marcadores := array_append(marcadores, 'public.profile_photo_versions'); end if;

  if array_length(marcadores, 1) is not null then
    raise exception 'TARGET_PROOF_FAILED: aparecen objetos que hoy solo existen en QA (%). Este artefacto esta sellado para el estado PRE-CUTOVER de Production.',
      array_to_string(marcadores, ' | ')
      using hint = 'Si el candidato ya se aplico, este preflight esta vencido: corresponde el verificador post-cutover, no este archivo.';
  end if;

  raise notice 'TARGET_PROOF_OK: invariantes de Production presentes y sin marcadores de QA. Se puede medir.';
end
$guard$;

-- ============================================================================
-- BLOQUE 1 · INDEXES
-- ============================================================================
select '1_INDEXES' as bloque,
       n.nspname  as esquema,
       t.relname  as tabla,
       i.relname  as indice,
       x.indisunique                                     as es_unico,
       x.indisprimary                                    as es_pk,
       x.indisvalid                                      as es_valido,
       x.indisready                                      as esta_listo,
       pg_get_indexdef(x.indexrelid)                     as definicion,
       coalesce(pg_get_expr(x.indpred, x.indrelid),
                '(sin predicado)')                      as predicado
from pg_index x
join pg_class i on i.oid = x.indexrelid
join pg_class t on t.oid = x.indrelid
join pg_namespace n on n.oid = t.relnamespace
where n.nspname in ('public', 'storage')
order by n.nspname, t.relname, i.relname;

-- ============================================================================
-- BLOQUE 2 · FOREIGN KEYS + ON DELETE
-- ============================================================================
select '2_FOREIGN_KEYS' as bloque,
       n.nspname  as esquema,
       t.relname  as tabla,
       c.conname  as restriccion,
       a.attname  as columna,
       rn.nspname as ref_esquema,
       rt.relname as ref_tabla,
       ra.attname as ref_columna,
       case c.confdeltype when 'a' then 'NO ACTION'
                          when 'r' then 'RESTRICT'
                          when 'c' then 'CASCADE'
                          when 'n' then 'SET NULL'
                          when 'd' then 'SET DEFAULT'
                          else c.confdeltype::text end as on_delete,
       case c.confupdtype when 'a' then 'NO ACTION'
                          when 'r' then 'RESTRICT'
                          when 'c' then 'CASCADE'
                          when 'n' then 'SET NULL'
                          when 'd' then 'SET DEFAULT'
                          else c.confupdtype::text end as on_update,
       c.condeferrable as diferible,
       pg_get_constraintdef(c.oid) as definicion
from pg_constraint c
join pg_class t      on t.oid  = c.conrelid
join pg_namespace n  on n.oid  = t.relnamespace
join pg_class rt     on rt.oid = c.confrelid
join pg_namespace rn on rn.oid = rt.relnamespace
join lateral unnest(c.conkey)  with ordinality k(attnum, ord) on true
join lateral unnest(c.confkey) with ordinality f(attnum, ord) on f.ord = k.ord
join pg_attribute a  on a.attrelid  = c.conrelid  and a.attnum  = k.attnum
join pg_attribute ra on ra.attrelid = c.confrelid and ra.attnum = f.attnum
where c.contype = 'f'
  and (n.nspname in ('public','storage') or rn.nspname in ('auth','storage'))
order by esquema, tabla, c.conname;

-- ============================================================================
-- BLOQUE 3 · RLS ENABLED
-- ============================================================================
select '3_RLS_ENABLED' as bloque,
       n.nspname            as esquema,
       c.relname            as tabla,
       c.relkind            as tipo,
       c.relrowsecurity     as rls_activo,
       c.relforcerowsecurity as rls_forzado,
       c.relreplident       as replica_identity,
       case c.relreplident when 'd' then 'DEFAULT (PK)'
                            when 'n' then 'NOTHING'
                            when 'f' then 'FULL'
                            when 'i' then 'INDEX' end as replica_identity_desc
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r','p') and n.nspname in ('public','storage')
order by n.nspname, c.relname;

-- ============================================================================
-- BLOQUE 4 · POLICIES
-- ============================================================================
select '4_POLICIES' as bloque,
       p.schemaname  as esquema,
       p.tablename   as tabla,
       p.policyname  as politica,
       p.permissive  as tipo,
       p.roles       as roles,
       p.cmd         as comando,
       p.qual        as using_expr,
       p.with_check  as with_check_expr
from pg_policies p
where p.schemaname in ('public','storage')
order by p.schemaname, p.tablename, p.policyname;

-- ============================================================================
-- BLOQUE 5 · GRANTS — tablas, particiones, vistas y secuencias
-- ============================================================================
select '5_GRANTS_RELATIONS' as bloque,
       n.nspname                        as esquema,
       c.relname                        as objeto,
       c.relkind                        as tipo,
       coalesce(r.rolname, 'PUBLIC')    as rol,
       x.privilege_type                 as privilegio,
       x.is_grantable                   as concedible,
       case when c.relacl is null then 'DEFAULT_ACL' else 'ACL_EXPLICITA' end as origen_acl
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) x
left join pg_roles r on r.oid = x.grantee
where n.nspname in ('public','storage')
  and c.relkind in ('r','p','v','m','S','f')
order by esquema, objeto, rol, privilegio;

-- ============================================================================
-- BLOQUE 6 · GRANTS — esquemas (USAGE / CREATE)
-- ============================================================================
select '6_GRANTS_SCHEMAS' as bloque,
       n.nspname                      as esquema,
       coalesce(r.rolname, 'PUBLIC')  as rol,
       x.privilege_type               as privilegio,
       x.is_grantable                 as concedible,
       case when n.nspacl is null then 'DEFAULT_ACL' else 'ACL_EXPLICITA' end as origen_acl
from pg_namespace n
cross join lateral aclexplode(coalesce(n.nspacl, acldefault('n', n.nspowner))) x
left join pg_roles r on r.oid = x.grantee
where n.nspname in ('public','storage','auth')
order by esquema, rol, privilegio;

-- ============================================================================
-- BLOQUE 7 · DEFAULT PRIVILEGES (default ACL) — la trampa de B4-G3
--   Los objetos nuevos heredan de aquí. `defaclnamespace = 0` es la fila global.
--   Base medida en A5.2: el default de `public` deja nacer tablas y funciones
--   abiertas a los roles de API. Aquí sólo se observa; no se corrige nada.
-- ============================================================================
select '7_DEFAULT_PRIVILEGES' as bloque,
       coalesce(n.nspname, '(GLOBAL)')  as esquema,
       case d.defaclobjtype when 'r' then 'TABLE'
                            when 'S' then 'SEQUENCE'
                            when 'f' then 'FUNCTION'
                            when 'T' then 'TYPE'
                            when 'n' then 'SCHEMA'
                            else d.defaclobjtype::text end as tipo_objeto,
       coalesce(owner.rolname, '(desconocido)') as propietario_que_define,
       coalesce(r.rolname, 'PUBLIC')    as rol,
       x.privilege_type                 as privilegio,
       x.is_grantable                   as concedible
from pg_default_acl d
left join pg_namespace n   on n.oid = d.defaclnamespace
left join pg_roles owner   on owner.oid = d.defaclrole
cross join lateral aclexplode(d.defaclacl) x
left join pg_roles r       on r.oid = x.grantee
order by esquema, tipo_objeto, rol, privilegio;

-- ============================================================================
-- BLOQUE 8 · TRIGGERS
--   Incluye `auth` a propósito: `on_auth_user_created_profile` sobre auth.users
--   es el que crea la fila de `profiles` en el alta. Su estado (`tgenabled`) es
--   la mitad del contrato de registro.
-- ============================================================================
select '8_TRIGGERS' as bloque,
       n.nspname       as esquema,
       t.relname       as tabla,
       tr.tgname       as trigger,
       case tr.tgenabled when 'O' then 'ORIGIN (activo)'
                         when 'D' then 'DESACTIVADO'
                         when 'R' then 'REPLICA'
                         when 'A' then 'ALWAYS' end as estado,
       tr.tgisinternal as es_interno,
       pg_get_triggerdef(tr.oid) as definicion
from pg_trigger tr
join pg_class t     on t.oid = tr.tgrelid
join pg_namespace n on n.oid = t.relnamespace
where not tr.tgisinternal
  and n.nspname in ('public','storage','auth')
order by esquema, tabla, tr.tgname;

-- ============================================================================
-- BLOQUE 9 · FUNCTION SIGNATURES
--   Trampa registrada: `identity_arguments` incluye NOMBRES de parámetro, así
--   que no sirve como clave de comparación. La firma canónica sin nombres es
--   `p.oid::regprocedure`. Se imprimen las dos, cada una rotulada.
-- ============================================================================
select '9_FUNCTION_SIGNATURES' as bloque,
       n.nspname                                as esquema,
       p.proname                                as funcion,
       p.oid::regprocedure::text                as firma_canonica,
       pg_get_function_identity_arguments(p.oid) as argumentos_con_nombres,
       case p.prokind when 'f' then 'funcion'
                      when 'p' then 'procedimiento'
                      when 'a' then 'agregado'
                      when 'w' then 'window' end  as clase,
       p.prosecdef                              as security_definer,
       p.provolatile                            as volatilidad,
       coalesce(array_to_string(p.proconfig, ','), '(sin proconfig)') as config_sesion,
       p.proacl is null                         as usa_default_acl,
       coalesce(owner.rolname, '(desconocido)') as propietario
from pg_proc p
join pg_namespace n   on n.oid = p.pronamespace
left join pg_roles owner on owner.oid = p.proowner
where n.nspname in ('public','auth','storage')
  and p.prokind in ('f','p')
order by esquema, funcion, firma_canonica;

-- ============================================================================
-- BLOQUE 10 · FUNCTION BODY FINGERPRINTS
--   Nunca se imprime `prosrc`. Sólo su huella y su tamaño.
--   `md5(prosrc)` es huella del CUERPO; `md5(pg_get_functiondef())` incluye
--   firma y comentarios, y por eso se mueve si cambian los nombres de parámetro.
--   Las dos se imprimen rotuladas para que nadie compare peras con manzanas.
-- ============================================================================
select '10_FUNCTION_FINGERPRINTS' as bloque,
       n.nspname                   as esquema,
       p.proname                   as funcion,
       p.oid::regprocedure::text   as firma_canonica,
       md5(p.prosrc)               as cuerpo_md5,
       length(p.prosrc)            as cuerpo_caracteres,
       md5(pg_get_functiondef(p.oid)) as definicion_completa_md5,
       p.prosecdef                 as security_definer
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('public','auth','storage')
  and p.prokind in ('f','p')
order by esquema, funcion, firma_canonica;

-- ============================================================================
-- BLOQUE 11 · SUPABASE REALTIME PUBLICATION
-- ============================================================================
select '11_PUBLICATIONS' as bloque,
       pubname     as publicacion,
       pubowner::regrole::text as propietario,
       puballtables as todas_las_tablas,
       pubinsert   as publica_insert,
       pubupdate   as publica_update,
       pubdelete   as publica_delete,
       pubtruncate as publica_truncate
from pg_publication
order by pubname;

select '11_PUBLICATION_TABLES' as bloque,
       schemaname as esquema,
       tablename  as tabla,
       pubname    as publicacion
from pg_publication_tables
where schemaname in ('public','storage')
order by publicacion, esquema, tabla;

-- ============================================================================
-- BLOQUE 12 · STORAGE — buckets (sólo metadatos) y políticas
--   No se listan objetos, ni rutas, ni contenido. La columna `public` es la del
--   bucket, no una política.
-- ============================================================================
select '12_STORAGE_BUCKETS' as bloque,
       b.id                as bucket_id,
       b.name              as bucket,
       b.public            as es_publico,
       b.file_size_limit   as limite_bytes,
       b.allowed_mime_types as mime_permitidos,
       b.created_at        as creado
from storage.buckets b
order by b.name;

select '12_STORAGE_POLICIES' as bloque,
       p.schemaname as esquema,
       p.tablename  as tabla,
       p.policyname as politica,
       p.permissive as tipo,
       p.roles      as roles,
       p.cmd        as comando,
       p.qual       as using_expr,
       p.with_check as with_check_expr
from pg_policies p
where p.schemaname = 'storage'
order by p.tablename, p.policyname;

-- ============================================================================
-- BLOQUE 13 · EXTENSIONS
--   Relevantes para el candidato: generación de UUID, criptografía de columnas,
--   jobs programados y vault. Se observa versión; no se instala nada.
-- ============================================================================
select '13_EXTENSIONS' as bloque,
       e.extname   as extension,
       e.extversion as version,
       n.nspname   as esquema,
       e.extrelocatable as relocalizable
from pg_extension e
join pg_namespace n on n.oid = e.extnamespace
order by e.extname;

-- ============================================================================
-- BLOQUE 14 · SUMMARY (OBSERVADO — no es un veredicto)
--   Conteos para comparar con el recon del 2026-10-30:
--   31 tablas en public, 25 funciones, 1 bucket (`user-media`).
--   Si un conteo difiere, la diferencia se explica en la entrega como UNKNOWN o
--   como cambio de estado; nunca como aprobación.
-- ============================================================================
select '14_SUMMARY' as bloque,
       (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r')                as tablas_public,
       (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public')                                    as funciones_public,
       (select count(*) from pg_policies where schemaname = 'public')  as politicas_public,
       (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity) as tablas_con_rls,
       (select count(*) from storage.buckets)                          as buckets,
       (select count(*) from pg_policies where schemaname = 'storage') as politicas_storage,
       (select count(*) from pg_trigger tr join pg_class t on t.oid = tr.tgrelid
        join pg_namespace n on n.oid = t.relnamespace
        where not tr.tgisinternal and n.nspname in ('public','storage','auth')) as triggers,
       (select count(*) from pg_publication_tables where schemaname = 'public') as tablas_en_publicacion;

-- ============================================================================
-- FIN
--   Ninguna sentencia anterior escribe. La transacción se descarta aquí.
--   Si el guard abortó, el archivo no llegó a medir nada.
-- ============================================================================
rollback;
