-- =====================================================================
-- CHACTIVO V2 · NOTIFICACIONES · DIAGNÓSTICO QUIRÚRGICO 42P01 · R1
-- ARTIFACT_ID = V2_NOTIFICATIONS_R6_42P01_PINPOINT_DIAGNOSTIC_R1_9E6B3F27
-- Gate        : V2_NOTIFICATIONS_R6_42P01_EXACT_ROOT_CAUSE_R1
-- DESTINO     : QA lbabocnkvdxjuddbaarn    ·   NO PRODUCTION
-- MODO        : READ_ONLY / SINGLE_STATEMENT / STATELESS / NO MUTATION
-- ESTADO      : PREPARADO · NO EJECUTADO
-- =====================================================================
--
-- QUÉ HACE
--   Una sola sentencia. 34 probetas independientes, cada una dentro de
--   su propio bloque de excepción:
--     INF-1..13  instrumento y TRANSPORTE (qué texto recibió el servidor)
--     CAL-1..7   calibradores: DEBEN fallar con 42P01 y el mensaje exacto
--     NPR-1..5   contrapruebas: NO pueden producir ese mensaje
--     R6F-1..13  una probeta por familia de expresión del R6
--     R6-FULL    el texto íntegro de R6, ejecutado bajo captura
--
-- CÓMO SE LEE (dos canales, no uno)
--   1. RAISE NOTICE, una línea por probeta:
--        PINPOINT | <id> | expected=<OK|42P01|ANY> | status=<OK|SQLSTATE> | <detalle>
--   2. RAISE EXCEPTION final con el RESUMEN y SÓLO las anomalías.
--      Ese error NO es un fallo del diagnóstico: es el canal de salida
--      garantizado. Su mensaje empieza por PINPOINT_REPORT.
--   Si el editor no muestra los NOTICE, el PINPOINT_REPORT basta para
--   decidir: trae la clasificación, los contadores y las anomalías.
--
-- QUÉ NO HACE
--   No escribe filas, ni esquema, ni permisos. No crea tablas (ni
--   temporales). No depende de estado entre sentencias. No lee filas de
--   negocio: sólo catálogo y pg_stat_activity. No ejecuta funciones de
--   usuario. No toca R6 en disco: su texto va embebido como dato.
--
-- POR QUÉ CAL-1..7 FALLAN A PROPÓSITO
--   Son las siete formas medidas de escribir el nombre desnudo `public`
--   en posición de relación. Si NO fallan, el mensaje que se investiga
--   no puede venir de ninguna de ellas en esta base, y eso también es
--   un resultado (INSTRUMENT_ANOMALY).
-- =====================================================================

do $pinpoint$
declare
  r          record;
  v_val      text;
  v_st       text;
  v_msg      text;
  v_det      text;
  v_ctx      text;
  v_line     text;

  n_probe    int := 0;
  n_cal      int := 0;
  n_cal_ok   int := 0;
  n_fam      int := 0;
  n_fam_err  int := 0;
  v_anom     text := '';

  v_r6st     text;
  v_r6rows   text;
  v_r6msg    text;
  v_r6ctx    text;
  v_first     text;
  v_last      text;
  v_n6        int := 0;
  r6r         record;
  v_report   text;

  v_r6 text := $r6$
-- =====================================================================
-- CHACTIVO V2 · NOTIFICACIONES · VERIFICADOR DEL SUSTRATO P0  ·  R6
-- ARTIFACT_ID = V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42
-- Versión:     6.0
-- Gate:        V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6_NAMELESS
-- Modo:        READ_ONLY / SINGLE_STATEMENT / STATELESS / NAME_RESOLUTION_FREE
-- Destino:     QA lbabocnkvdxjuddbaarn      ·  NO PRODUCTION
--
-- ---------------------------------------------------------------------
-- QUÉ CAMBIA RESPECTO DE R5, Y QUÉ NO
-- ---------------------------------------------------------------------
-- NO cambia ninguna de las 72 invariantes lógicas: siguen siendo las de
-- R2, comprobación por comprobación. Lo único que cambia es CÓMO se leen
-- los privilegios.
--
-- CAMBIA: desaparecen las 17 llamadas a has_table_privilege y
-- has_function_privilege. Desaparecen también sha256, encode, convert_to
-- y spec_digest. No queda ningún cast ::reg*, ni to_regclass, ni
-- to_regprocedure, ni pg_relation_size, ni nextval, ni ningún helper que
-- acepte el nombre de una relación o de una función.
--
-- El fichero no contiene una sola expresión capaz de resolver un nombre
-- de objeto en runtime. Ese era el objetivo del gate.
--
-- ---------------------------------------------------------------------
-- CÓMO SE DERIVAN LOS PRIVILEGIOS SIN has_*  (pg_class.relacl / pg_proc.proacl)
-- ---------------------------------------------------------------------
-- Para una tabla:
--   relacl IS NULL      → ACL por defecto de relación = SÓLO el owner.
--                         (ningún otro rol, y PUBLIC nada)
--   relacl IS NOT NULL  → exactamente sus aclitems.  grantee = 0 es PUBLIC.
--                         Ojo: si se revocó del owner, su entrada
--                         desaparece y ya no tiene el privilegio.
--   En ambos casos, un rol con rolsuper tiene todo.
--
-- Para una función, el defecto es EL OPUESTO:
--   proacl IS NULL      → ACL por defecto de función = owner EXECUTE **y
--                         PUBLIC EXECUTE**.  Es decir: si nadie ha tocado
--                         la ACL, CUALQUIER rol puede ejecutarla.
--                         Este es el error clásico: dar por hecho que
--                         "sin ACL = sin permisos". Aquí no.
--   proacl IS NOT NULL  → sus aclitems; grantee = 0 es PUBLIC.
--
-- Herencia de roles: un rol usa también los privilegios de los roles de
-- los que es miembro, transitivamente. Cada salto exige que el rol de
-- partida herede (rolinherit; en PG 16+ manda inherit_option del propio
-- vínculo, que se lee sin romper versiones anteriores).
--
-- Privilegios de columna (pg_attribute.attacl): has_table_privilege NO
-- los tiene en cuenta al preguntar por la tabla, así que aquí tampoco.
--
-- ---------------------------------------------------------------------
-- RÉGIMEN
-- ---------------------------------------------------------------------
-- UNA sola sentencia. Sólo catálogos del sistema. No lee filas de
-- negocio, no muta, no crea, no concede, no depende de tablas temporales
-- ni de estado entre sentencias. Sin extensiones. Sin criptografía.
--
-- El token `public` aparece únicamente como comparación textual en
-- pg_namespace.nspname, pg_policies.schemaname y
-- pg_publication_tables.schemaname, como patrón sobre prosrc/proconfig,
-- o como cadena de presentación. Nunca como nombre de objeto.
--
-- Devuelve (ord | section | item | expected | status).
-- status ∈ PASS · FAIL · INFO · BLOCKED. Sólo `8_PRODUCERS` puede quedar
-- BLOCKED.
--
-- 99_OVERALL | failures cuenta TODO `FAIL` y todo `BLOCKED` fuera de
-- 8_PRODUCERS. Para certificar se exigen las dos cosas:
--      0_INTEGRITY | complete  | YES | PASS
--      99_OVERALL  | failures  | 0   | PASS
-- =====================================================================

with recursive

  -- -------------------------------------------------------------------
  -- 0. RAÍCES DEL CATÁLOGO · una sola resolución de nombre, la del
  --    esquema, y por igualdad de texto en pg_namespace: no por cast.
  -- -------------------------------------------------------------------
  ns as (
    select n.oid
      from pg_namespace n
     where n.nspname = 'public'
  ),
  rels as (
    select c.oid, c.relname, c.relrowsecurity, c.relacl, c.relowner
      from pg_class c
     where c.relnamespace = (select oid from ns)
       and c.relkind in ('r', 'p', 'v', 'm', 'f')
  ),
  atts as (
    select a.attrelid,
           a.attname,
           a.attnotnull,
           a.atthasdef,
           a.attgenerated,
           a.attidentity,
           format_type(a.atttypid, a.atttypmod) as atttype
      from pg_attribute a
     where a.attnum > 0
       and not a.attisdropped
       and a.attrelid in (select oid from rels)
  ),
  cols as (
    select r.relname as tbl, a.attname as col
      from atts a
      join rels r on r.oid = a.attrelid
  ),
  n_oid as (
    select oid from rels where relname = 'notifications'
  ),
  nrel as (
    select relacl, relowner from rels where relname = 'notifications'
  ),
  natts as (
    select attname, attnotnull, atthasdef, attgenerated, attidentity, atttype
      from atts
     where attrelid = (select oid from n_oid)
  ),
  fns0 as (
    select p.oid, p.proname, p.pronargs, p.prosecdef, p.proconfig, p.prosrc,
           p.proacl, p.proowner
      from pg_proc p
     where p.pronamespace = (select oid from ns)
  ),
  -- Una fila por (nombre, aridad): si hubiera sobrecargas, el oid menor.
  -- Evita el error 21000 (subconsulta escalar con varias filas).
  fns as (
    select distinct on (proname, pronargs)
           proname, pronargs, oid, prosecdef, proconfig, prosrc, proacl, proowner
      from fns0
     order by proname, pronargs, oid
  ),
  trgs as (
    select t.tgrelid, t.tgname
      from pg_trigger t
     where not t.tgisinternal
       and t.tgrelid in (select oid from rels)
  ),

  -- -------------------------------------------------------------------
  -- 1. PRIVILEGIOS POR LECTURA DIRECTA DE ACL · sin has_*_privilege
  -- -------------------------------------------------------------------
  pgr as (
    select oid, rolname, rolsuper, rolinherit from pg_roles
  ),
  -- Sólo los tres roles que el gate evalúa.
  aroles as (
    select oid, rolname, rolsuper
      from pgr
     where rolname in ('anon', 'authenticated', 'service_role')
  ),
  -- Cierre de pertenencia: los roles cuyos privilegios puede usar cada
  -- uno de los tres. `union` (no `union all`) corta cualquier ciclo.
  role_closure(member, roleid) as (
    select r.oid, r.oid from aroles r
    union
    select c.member, am.roleid
      from role_closure c
      join pgr g on g.oid = c.roleid
      join pg_auth_members am on am.member = c.roleid
     where coalesce((to_jsonb(am) ->> 'inherit_option')::boolean, g.rolinherit)
  ),
  -- ACL de la tabla del contrato, ya expandida. grantee = 0 es PUBLIC.
  tacl as (
    select a.grantee, a.privilege_type
      from nrel n
      cross join lateral aclexplode(n.relacl) a
  ),
  -- ACL de cada función del esquema, ya expandida.
  facl as (
    select f.oid as fnoid, a.grantee, a.privilege_type
      from fns f
      cross join lateral aclexplode(f.proacl) a
  ),
  -- Privilegio efectivo de tabla por (rol, privilegio).
  -- NULL cuando la tabla no existe — igual que devolvía has_table_privilege
  -- con un oid NULL.
  tpriv as (
    select r.rolname as role, p.priv,
           case
             when not exists (select 1 from nrel) then null
             when r.rolsuper then true
             when (select relacl from nrel) is null
               then r.oid = (select relowner from nrel)
             else exists (
                    select 1 from tacl a
                     where a.privilege_type = p.priv
                       and (a.grantee = 0
                            or a.grantee in (select roleid from role_closure
                                              where member = r.oid))
                  )
           end as allowed
      from aroles r
      cross join (values ('SELECT'), ('INSERT'), ('UPDATE'), ('DELETE')) p(priv)
  ),
  -- Privilegio efectivo de EXECUTE por (función, rol).
  fpriv as (
    select f.proname, f.pronargs, r.rolname as role,
           case
             when r.rolsuper then true
             when f.proacl is null then true          -- defecto: PUBLIC EXECUTE
             else exists (
                    select 1 from facl a
                     where a.fnoid = f.oid
                       and a.privilege_type = 'EXECUTE'
                       and (a.grantee = 0
                            or a.grantee in (select roleid from role_closure
                                              where member = r.oid))
                  )
           end as can_execute
      from fns f
      cross join aroles r
  ),

  checks as (

    -- ------------------------------------------------ 1. CONTEXTO
    select 1::int as ord, '1_CONTEXT'::text as section, 'database'::text as item,
           current_database()::text as expected, 'INFO'::text as status
    union all select 1,'1_CONTEXT','schema public',
           case when exists (select 1 from ns) then 'PRESENT' else 'ABSENT' end,
           case when exists (select 1 from ns) then 'INFO' else 'FAIL' end
    union all select 1,'1_CONTEXT','substrate_present',
           case when exists (select 1 from n_oid) then 'YES' else 'NO' end,
           case when exists (select 1 from n_oid) then 'INFO' else 'FAIL' end

    -- ------------------------------------------------ 2. COLUMNAS DEL CONTRATO
    union all select 2,'2_COLUMNS','user_id',
           'present',
           case when exists (select 1 from natts where attname = 'user_id') then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','user_id NOT NULL',
           'enforced',
           case when exists (select 1 from natts where attname = 'user_id' and attnotnull) then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','actor_id',
           'present',
           case when exists (select 1 from natts where attname = 'actor_id') then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','event (contrato)',
           'generated from type',
           case when exists (select 1 from natts where attname = 'event' and attgenerated = 's') then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','body (contrato)',
           'generated from message',
           case when exists (select 1 from natts where attname = 'body' and attgenerated = 's') then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','category',
           'present',
           case when exists (select 1 from natts where attname = 'category') then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','intent jsonb',
           'jsonb',
           case when exists (select 1 from natts where attname = 'intent' and atttype = 'jsonb') then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','entity_type / entity_id',
           'present',
           case when exists (select 1 from natts where attname = 'entity_type')
                 and exists (select 1 from natts where attname = 'entity_id')
                then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','read_at',
           'present',
           case when exists (select 1 from natts where attname = 'read_at') then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','is_read',
           'derived by trigger',
           case when exists (select 1 from natts where attname = 'is_read') then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','dedupe_key',
           'NOT NULL',
           case when exists (select 1 from natts where attname = 'dedupe_key' and attnotnull) then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','created_at',
           'present',
           case when exists (select 1 from natts where attname = 'created_at') then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','legacy content ausente',
           'absent',
           case when exists (select 1 from natts where attname = 'content') then 'FAIL' else 'PASS' end
    union all select 2,'2_COLUMNS','fuente de body no generada',
           'message es columna real',
           case when exists (select 1 from natts where attname = 'message' and attgenerated = '') then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','fuente de event no generada',
           'type es columna real',
           case when exists (select 1 from natts where attname = 'type' and attgenerated = '') then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','sin ciclo en entity_*',
           'resource_* no generada',
           case when not exists (select 1 from natts
                                  where attname in ('resource_type','resource_id')
                                    and attgenerated <> '')
                then 'PASS' else 'FAIL' end
    union all select 2,'2_COLUMNS','sin NOT NULL sin DEFAULT fuera del emisor',
           'ninguna',
           case when not exists (
                  select 1 from natts
                   where attnotnull
                     and not atthasdef
                     and attgenerated = ''
                     and attidentity = ''
                     and attname not in ('id','user_id','actor_id','type','title','message',
                                         'resource_type','resource_id','is_read','category','intent','dedupe_key')
                ) then 'PASS' else 'FAIL' end

    -- ------------------------------------------------ 3. ESTADO DE LECTURA
    union all select 3,'3_READ_STATE','trigger notifications_read_state',
           'present',
           case when exists (select 1 from trgs
                              where tgname = 'notifications_read_state'
                                and tgrelid = (select oid from n_oid)) then 'PASS' else 'FAIL' end
    union all select 3,'3_READ_STATE','una sola fuente',
           'read_at',
           case when exists (select 1 from natts where attname = 'read_at') then 'PASS' else 'FAIL' end

    -- ------------------------------------------------ 4. POLICIES
    union all select 4,'4_POLICIES','notifications_owner_select',
           'SELECT own-only',
           case when exists (select 1 from pg_policies
                              where schemaname = 'public' and tablename = 'notifications'
                                and policyname = 'notifications_owner_select'
                                and cmd = 'SELECT' and qual like '%auth.uid()%') then 'PASS' else 'FAIL' end
    union all select 4,'4_POLICIES','sin policies INSERT/UPDATE/DELETE',
           'ninguna',
           case when not exists (select 1 from pg_policies
                                  where schemaname = 'public' and tablename = 'notifications'
                                    and cmd in ('INSERT','UPDATE','DELETE')) then 'PASS' else 'FAIL' end
    union all select 4,'4_POLICIES','sin policies duplicadas de SELECT',
           'exactamente 1',
           case when (select count(*) from pg_policies
                       where schemaname = 'public' and tablename = 'notifications'
                         and cmd = 'SELECT') = 1 then 'PASS' else 'FAIL' end
    union all select 4,'4_POLICIES','total de policies',
           (select count(*)::text from pg_policies
             where schemaname = 'public' and tablename = 'notifications'),
           'INFO'
    union all select 4,'4_POLICIES','rls_enabled',
           'ENABLED',
           case when coalesce((select relrowsecurity from rels where relname = 'notifications'), false)
                then 'PASS' else 'FAIL' end

    -- ------------------------------------------------ 5. GRANTS  (ACL directa)
    union all select 5,'5_GRANTS','anon SELECT',
           case when not exists (select 1 from aroles where rolname = 'anon') then 'role-missing'
                when coalesce((select allowed from tpriv
                                where role = 'anon' and priv = 'SELECT'), false) then 'true'
                else 'false' end,
           'INFO'
    union all select 5,'5_GRANTS','anon sin escritura',
           'INSERT/UPDATE/DELETE false',
           case when not exists (select 1 from nrel) then 'FAIL'
                when not exists (select 1 from aroles where rolname = 'anon') then 'PASS'
                when coalesce((select allowed from tpriv where role = 'anon' and priv = 'INSERT'), false)
                  or coalesce((select allowed from tpriv where role = 'anon' and priv = 'UPDATE'), false)
                  or coalesce((select allowed from tpriv where role = 'anon' and priv = 'DELETE'), false) then 'FAIL'
                else 'PASS' end
    union all select 5,'5_GRANTS','authenticated SELECT',
           'true',
           case when not exists (select 1 from aroles where rolname = 'authenticated') then 'FAIL'
                when coalesce((select allowed from tpriv
                                where role = 'authenticated' and priv = 'SELECT'), false)
                then 'PASS' else 'FAIL' end
    union all select 5,'5_GRANTS','authenticated INSERT',
           'false',
           case when not exists (select 1 from nrel) then 'FAIL'
                when not exists (select 1 from aroles where rolname = 'authenticated') then 'PASS'
                when coalesce((select allowed from tpriv
                                where role = 'authenticated' and priv = 'INSERT'), false)
                then 'FAIL' else 'PASS' end
    union all select 5,'5_GRANTS','authenticated UPDATE',
           'false',
           case when not exists (select 1 from nrel) then 'FAIL'
                when not exists (select 1 from aroles where rolname = 'authenticated') then 'PASS'
                when coalesce((select allowed from tpriv
                                where role = 'authenticated' and priv = 'UPDATE'), false)
                then 'FAIL' else 'PASS' end
    union all select 5,'5_GRANTS','authenticated DELETE',
           'false',
           case when not exists (select 1 from nrel) then 'FAIL'
                when not exists (select 1 from aroles where rolname = 'authenticated') then 'PASS'
                when coalesce((select allowed from tpriv
                                where role = 'authenticated' and priv = 'DELETE'), false)
                then 'FAIL' else 'PASS' end
    union all select 5,'5_GRANTS','service_role INSERT en tabla',
           case when not exists (select 1 from aroles where rolname = 'service_role') then 'role-missing'
                when coalesce((select allowed from tpriv
                                where role = 'service_role' and priv = 'INSERT'), false) then 'true'
                else 'false' end,
           'INFO'

    -- ------------------------------------------------ 6. EMISOR ÚNICO
    union all select 6,'6_EMITTER','notification_emit',
           'present',
           case when exists (select 1 from fns where proname = 'notification_emit' and pronargs = 10)
                then 'PASS' else 'FAIL' end
    union all select 6,'6_EMITTER','emit SECURITY DEFINER',
           'true',
           case when coalesce((select prosecdef from fns
                                where proname = 'notification_emit' and pronargs = 10), false)
                then 'PASS' else 'FAIL' end
    union all select 6,'6_EMITTER','emit search_path fijado',
           'public, pg_temp',
           case when (select array_to_string(proconfig, ',') from fns
                       where proname = 'notification_emit' and pronargs = 10)
                     like '%search_path=public, pg_temp%'
                then 'PASS' else 'FAIL' end
    union all select 6,'6_EMITTER','emit NO ejecutable por authenticated',
           'false',
           case when not exists (select 1 from aroles where rolname = 'authenticated') then 'PASS'
                when coalesce((select can_execute from fpriv
                                where proname = 'notification_emit' and pronargs = 10
                                  and role = 'authenticated'), false) then 'FAIL'
                else 'PASS' end
    union all select 6,'6_EMITTER','emit NO ejecutable por anon',
           'false',
           case when not exists (select 1 from aroles where rolname = 'anon') then 'PASS'
                when coalesce((select can_execute from fpriv
                                where proname = 'notification_emit' and pronargs = 10
                                  and role = 'anon'), false) then 'FAIL'
                else 'PASS' end
    union all select 6,'6_EMITTER','emit ejecutable por service_role',
           'true',
           case when not exists (select 1 from aroles where rolname = 'service_role') then 'FAIL'
                when coalesce((select can_execute from fpriv
                                where proname = 'notification_emit' and pronargs = 10
                                  and role = 'service_role'), false) then 'PASS'
                else 'FAIL' end
    union all select 6,'6_EMITTER','emit no escribe columnas generadas',
           'sin body/event/entity_* en el INSERT',
           case when not exists (select 1 from fns where proname = 'notification_emit' and pronargs = 10)
                then 'FAIL'
                when coalesce(substring(
                       (select prosrc from fns where proname = 'notification_emit' and pronargs = 10),
                       'insert into public\.notifications\s*\(([^)]*)\)'), '')
                     ~ '\m(body|event|entity_type|entity_id)\M'
                then 'FAIL'
                else 'PASS' end
    union all select 6,'6_EMITTER','guarda de escritor',
           'present',
           case when exists (select 1 from trgs
                              where tgname = 'notifications_writer_guard'
                                and tgrelid = (select oid from n_oid)) then 'PASS' else 'FAIL' end
    union all select 6,'6_EMITTER','vocabulario de eventos cerrado',
           'allowlist en emit',
           case when (select prosrc from fns
                       where proname = 'notification_emit' and pronargs = 10)
                     like '%NOTIFICATION_EVENT_NOT_ALLOWED%'
                then 'PASS' else 'FAIL' end
    union all select 6,'6_EMITTER','intent cerrado',
           'allowlist en emit',
           case when (select prosrc from fns
                       where proname = 'notification_emit' and pronargs = 10)
                     like '%NOTIFICATION_INTENT_KIND_NOT_ALLOWED%'
                then 'PASS' else 'FAIL' end
    union all select 6,'6_EMITTER','bloqueos respetados',
           'blocks check en emit',
           case when (select prosrc from fns
                       where proname = 'notification_emit' and pronargs = 10)
                     like '%public.blocks%'
                then 'PASS' else 'FAIL' end
    union all select 6,'6_EMITTER','idempotencia (índice único)',
           'user_id,type,dedupe_key',
           case when exists (select 1 from pg_class i
                              where i.relnamespace = (select oid from ns)
                                and i.relname = 'notifications_dedupe_uidx'
                                and i.relkind = 'i') then 'PASS' else 'FAIL' end
    union all select 6,'6_EMITTER','índice de no leídos',
           'notifications_user_unread_p0_idx',
           case when exists (select 1 from pg_class i
                              where i.relnamespace = (select oid from ns)
                                and i.relname = 'notifications_user_unread_p0_idx'
                                and i.relkind = 'i') then 'PASS' else 'FAIL' end

    -- ------------------------------------------------ 7. API DE LECTURA  (ACL directa)
    union all select 7,'7_READ_API','notifications_mark_read',
           'present + granted',
           case when exists (select 1 from fns where proname = 'notifications_mark_read' and pronargs = 1)
                 and coalesce((select can_execute from fpriv
                                where proname = 'notifications_mark_read' and pronargs = 1
                                  and role = 'authenticated'), false)
                then 'PASS' else 'FAIL' end
    union all select 7,'7_READ_API','notifications_mark_all_read',
           'present + granted',
           case when exists (select 1 from fns where proname = 'notifications_mark_all_read' and pronargs = 0)
                 and coalesce((select can_execute from fpriv
                                where proname = 'notifications_mark_all_read' and pronargs = 0
                                  and role = 'authenticated'), false)
                then 'PASS' else 'FAIL' end
    union all select 7,'7_READ_API','notifications_unread_count',
           'present + granted',
           case when exists (select 1 from fns where proname = 'notifications_unread_count' and pronargs = 0)
                 and coalesce((select can_execute from fpriv
                                where proname = 'notifications_unread_count' and pronargs = 0
                                  and role = 'authenticated'), false)
                then 'PASS' else 'FAIL' end
    union all select 7,'7_READ_API','mark_read filtra por auth.uid()',
           'own-only',
           case when (select prosrc from fns
                       where proname = 'notifications_mark_read' and pronargs = 1)
                     like '%user_id = v_uid%'
                then 'PASS' else 'FAIL' end
    union all select 7,'7_READ_API','mark_read NO escribe columnas de contenido',
           'sólo read_at',
           case when coalesce((select prosrc from fns
                                where proname = 'notifications_mark_read' and pronargs = 1), '') not like '%intent%'
                 and coalesce((select prosrc from fns
                                where proname = 'notifications_mark_read' and pronargs = 1), '') not like '%category%'
                then 'PASS' else 'FAIL' end
    union all select 7,'7_READ_API','RPC de lectura son SECURITY DEFINER',
           'definer + search_path fijado (los 3)',
           case when (select count(*) from fns
                       where (proname = 'notifications_mark_read'     and pronargs = 1)
                          or (proname = 'notifications_mark_all_read' and pronargs = 0)
                          or (proname = 'notifications_unread_count'  and pronargs = 0)) = 3
                 and (select bool_and(prosecdef) from fns
                       where (proname = 'notifications_mark_read'     and pronargs = 1)
                          or (proname = 'notifications_mark_all_read' and pronargs = 0)
                          or (proname = 'notifications_unread_count'  and pronargs = 0))
                 and (select bool_and(array_to_string(proconfig, ',') like '%search_path=public, pg_temp%') from fns
                       where (proname = 'notifications_mark_read'     and pronargs = 1)
                          or (proname = 'notifications_mark_all_read' and pronargs = 0)
                          or (proname = 'notifications_unread_count'  and pronargs = 0))
                then 'PASS' else 'FAIL' end

    -- ------------------------------------------------ 8. PRODUCTORES
    union all select 8,'8_PRODUCERS','private_message',
           'trigger adjunto',
           case when exists (select 1 from trgs
                              where tgname = 'notifications_private_message'
                                and tgrelid in (select oid from rels where relname = 'private_messages'))
                then 'PASS'
                when not exists (select 1 from rels where relname = 'private_messages') then 'BLOCKED'
                else 'FAIL' end
    union all select 8,'8_PRODUCERS','private_message sin contenido íntegro',
           'sin new.content',
           case when not exists (select 1 from fns
                                  where proname = 'notifications_produce_private_message' and pronargs = 0)
                then 'FAIL'
                when coalesce((select prosrc from fns
                                where proname = 'notifications_produce_private_message' and pronargs = 0), '')
                     like '%new.content%'
                then 'FAIL'
                else 'PASS' end
    union all select 8,'8_PRODUCERS','private_request_received',
           'trigger adjunto',
           case when exists (select 1 from trgs
                              where tgname = 'notifications_private_request_created'
                                and tgrelid in (select oid from rels where relname = 'private_requests'))
                then 'PASS'
                when not exists (select 1 from rels where relname = 'private_requests') then 'BLOCKED'
                else 'FAIL' end
    union all select 8,'8_PRODUCERS','private_request_accepted',
           'trigger adjunto',
           case when exists (select 1 from trgs
                              where tgname = 'notifications_private_request_status'
                                and tgrelid in (select oid from rels where relname = 'private_requests'))
                then 'PASS'
                when not exists (select 1 from rels where relname = 'private_requests') then 'BLOCKED'
                else 'FAIL' end
    union all select 8,'8_PRODUCERS','opin_comment',
           'trigger adjunto',
           case when exists (select 1 from trgs
                              where tgname = 'notifications_opin_comment'
                                and tgrelid in (select oid from rels where relname = 'opin_comments'))
                then 'PASS'
                when not exists (select 1 from rels where relname = 'opin_comments') then 'BLOCKED'
                else 'FAIL' end
    union all select 8,'8_PRODUCERS','opin_reaction',
           'trigger adjunto',
           case when exists (select 1 from trgs
                              where tgname = 'notifications_opin_reaction'
                                and tgrelid in (select oid from rels where relname = 'opin_reactions'))
                then 'PASS'
                when not exists (select 1 from rels where relname = 'opin_reactions') then 'BLOCKED'
                else 'FAIL' end
    union all select 8,'8_PRODUCERS','private_request_status exige status',
           'columna presente si el trigger existe',
           case when exists (select 1 from trgs
                              where tgname = 'notifications_private_request_status'
                                and tgrelid in (select oid from rels where relname = 'private_requests'))
                 and not exists (select 1 from cols where tbl = 'private_requests' and col = 'status')
                then 'FAIL' else 'PASS' end
    union all select 8,'8_PRODUCERS','private_request_status · conversation_id',
           'referenciada sólo si la columna existe',
           case when not exists (select 1 from rels where relname = 'private_requests') then 'BLOCKED'
                when not exists (select 1 from fns
                                  where proname = 'notifications_produce_private_request_status' and pronargs = 0)
                then 'FAIL'
                when coalesce((select prosrc from fns
                                where proname = 'notifications_produce_private_request_status' and pronargs = 0), '')
                     like '%conversation_id%'
                 and not exists (select 1 from cols where tbl = 'private_requests' and col = 'conversation_id')
                then 'FAIL'
                else 'PASS' end
    union all select 8,'8_PRODUCERS','productores no insertan directo',
           'sólo vía notification_emit',
           case when exists (select 1 from fns0
                              where proname like 'notifications\_produce\_%'
                                and prosrc ~* 'insert\s+into\s+public\.notifications')
                then 'FAIL' else 'PASS' end
    union all select 8,'8_PRODUCERS','opin_reply',
           'BLOCKED sólo si falta parent_id',
           case when exists (select 1 from cols where tbl = 'opin_comments' and col = 'parent_id')
                then 'FAIL'
                else 'BLOCKED' end
    union all select 8,'8_PRODUCERS','essence_reply / like / repost',
           'BLOCKED sólo si no hay tablas de interacción',
           case when not exists (select 1 from rels where relname = 'essence_reactions')
                 and not exists (select 1 from rels where relname = 'essence_replies')
                 and not exists (select 1 from rels where relname = 'essence_comments')
                then 'BLOCKED' else 'FAIL' end
    union all select 8,'8_PRODUCERS','trigger heredado 202608270034',
           'ausente',
           case when exists (select 1 from trgs
                              where tgname = 'private_request_notification_state'
                                and tgrelid in (select oid from rels where relname = 'private_requests'))
                then 'FAIL' else 'PASS' end

    -- ------------------------------------------------ 9. PREFERENCIAS  (ACL directa)
    union all select 9,'9_PREFERENCES','user_preferences',
           'present',
           case when exists (select 1 from rels where relname = 'user_preferences')
                then 'PASS' else 'FAIL' end
    union all select 9,'9_PREFERENCES','notification_preferences_get',
           'present + granted',
           case when exists (select 1 from fns where proname = 'notification_preferences_get' and pronargs = 0)
                 and coalesce((select can_execute from fpriv
                                where proname = 'notification_preferences_get' and pronargs = 0
                                  and role = 'authenticated'), false)
                then 'PASS' else 'FAIL' end
    union all select 9,'9_PREFERENCES','notification_preferences_update',
           'present + granted',
           case when exists (select 1 from fns where proname = 'notification_preferences_update' and pronargs = 1)
                 and coalesce((select can_execute from fpriv
                                where proname = 'notification_preferences_update' and pronargs = 1
                                  and role = 'authenticated'), false)
                then 'PASS' else 'FAIL' end
    union all select 9,'9_PREFERENCES','push rechazado en P0',
           'PREFERENCE_KEY_NOT_SUPPORTED_IN_P0',
           case when (select prosrc from fns
                       where proname = 'notification_preferences_update' and pronargs = 1)
                     like '%PREFERENCE_KEY_NOT_SUPPORTED_IN_P0%'
                then 'PASS' else 'FAIL' end
    union all select 9,'9_PREFERENCES','profile_private_settings.push_notifications',
           case when exists (select 1 from cols
                              where tbl = 'profile_private_settings' and col = 'push_notifications')
                then 'PRESENT' else 'ABSENT' end,
           'INFO'

    -- ------------------------------------------------ 10. REALTIME
    union all select 10,'10_REALTIME','publicación supabase_realtime',
           'incluye notifications',
           case when exists (select 1 from pg_publication_tables
                              where pubname = 'supabase_realtime'
                                and schemaname = 'public' and tablename = 'notifications')
                then 'PASS' else 'FAIL' end
    union all select 10,'10_REALTIME','realtime own-only',
           'depende de RLS own-only',
           case when exists (select 1 from pg_policies
                              where schemaname = 'public' and tablename = 'notifications'
                                and cmd = 'SELECT' and qual like '%auth.uid()%')
                 and not exists (select 1 from pg_policies
                                  where schemaname = 'public' and tablename = 'notifications'
                                    and cmd <> 'SELECT')
                then 'PASS' else 'FAIL' end
  ),

  -- -------------------------------------------------------------------
  -- Las 72 comprobaciones + los 3 resúmenes.
  -- -------------------------------------------------------------------
  report as (
    select * from checks
    union all
    select 99,'99_OVERALL','failures',
           -- Un BLOCKED sólo es honesto en 8_PRODUCERS (sustrato ausente). Un
           -- BLOCKED en cualquier otra sección cuenta como fallo: así
           -- failures = 0 exige que TODAS las invariantes requeridas pasen.
           (select (count(*) filter (where status = 'FAIL')
                  + count(*) filter (where status = 'BLOCKED' and section <> '8_PRODUCERS'))::text
              from checks),
           case when exists (select 1 from checks
                              where status = 'FAIL'
                                 or (status = 'BLOCKED' and section <> '8_PRODUCERS'))
                then 'FAIL' else 'PASS' end
    union all
    select 99,'99_OVERALL','blocked',
           (select string_agg(item, ' | ') from checks where status = 'BLOCKED'),
           'INFO'
    union all
    select 99,'99_OVERALL','bloqueos fuera de productores',
           (select count(*)::text from checks where status = 'BLOCKED' and section <> '8_PRODUCERS'),
           'INFO'
  )

-- ---------------------------------------------------------------------
-- 0_INTEGRITY · va primero. Si el `artifact_id` no es
-- V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42, el texto ejecutado
-- no era este artefacto y el resto de la salida no certifica nada.
-- ---------------------------------------------------------------------
select * from (
  select 0::int as ord, '0_INTEGRITY'::text as section, 'artifact_id'::text as item,
         'V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42'::text as expected, 'INFO'::text as status
  union all select 0,'0_INTEGRITY','checks_expected','72','INFO'
  union all select 0,'0_INTEGRITY','checks_emitted',
         (select count(*)::text from checks), 'INFO'
  union all select 0,'0_INTEGRITY','complete',
         case when (select count(*) from checks) = 72 then 'YES' else 'NO' end,
         case when (select count(*) from checks) = 72 then 'PASS' else 'FAIL' end
  union all select * from report
) s
order by 1, 2, 3;
$r6$;

begin
  -- =================================================================
  -- PROBETAS · cada una aislada en su propio bloque de excepción
  -- =================================================================
  for r in
    select * from (values

      -- ------------------------------------------------ INF · instrumento y transporte
      ( 1, 'INF-1', 'ANY', $q$select 'CHACTIVO_PINPOINT_c4d7d1'::text$q$),
      ( 2, 'INF-2', 'ANY', $q$select current_database()::text || ' | ' || current_user::text$q$),
      ( 3, 'INF-3', 'ANY', $q$select current_setting('server_version')$q$),
      ( 4, 'INF-4', 'ANY', $q$select current_setting('search_path')$q$),
      ( 5, 'INF-5', 'ANY', $q$select current_setting('track_activity_query_size')$q$),
      ( 6, 'INF-6', 'ANY', $q$select coalesce((select length(query)::text || ' bytes | md5=' || md5(query) from pg_stat_activity where pid = pg_backend_pid()), 'UNAVAILABLE')$q$),
      ( 7, 'INF-7', 'ANY', $q$select coalesce((select left(replace(query, chr(10), ' '), 200) from pg_stat_activity where pid = pg_backend_pid()), 'UNAVAILABLE')$q$),
      ( 8, 'INF-8', 'ANY', $q$select coalesce((select string_agg(pid::text || ' [' || coalesce(state,'?') || '] ' || left(replace(query, chr(10), ' '), 120), ' || ' order by pid) from pg_stat_activity where pid <> pg_backend_pid() and query is not null and (query ilike '%VERIFIER_R6%' or query ilike '%VERIFIER_R5%' or query ilike '%DIAGNOSTIC_R3%' or query ilike '%DIAGNOSTIC_R4%' or query ilike '%PINPOINT%' or query ilike '%with recursive%')), 'NINGUN_OTRO_BACKEND')$q$),
      ( 9, 'INF-9', 'ANY', $q$select coalesce((select relkind::text from pg_class where relname = 'public' limit 1), 'NO_RELATION_NAMED_public')$q$),
      (10, 'INF-10','ANY', $q$select coalesce((select oid::text from pg_namespace where nspname = 'public'), 'ABSENT')$q$),
      (11, 'INF-11','ANY', $q$select coalesce((select c.relkind::text from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'notifications' limit 1), 'ABSENT')$q$),
      (12, 'INF-12','ANY', $q$select coalesce((select 'relkind=' || c.relkind::text || ' preferences_col=' || case when exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'preferences' and a.attnum > 0) then 'YES' else 'NO' end from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'user_preferences' limit 1), 'ABSENT')$q$),
      (13, 'INF-13','ANY', $q$select coalesce((select count(*)::text from pg_stat_statements), 'NONE')$q$),

      -- ------------------------------------------------ CAL · calibradores: DEBEN dar 42P01
      (14, 'CAL-1', '42P01', $q$select 'public'::regclass::text$q$),
      (15, 'CAL-2', '42P01', $q$select 1 from public limit 0$q$),
      (16, 'CAL-3', '42P01', $q$select pg_relation_size('public')::text$q$),
      (17, 'CAL-4', '42P01', $q$select pg_total_relation_size('public')::text$q$),
      (18, 'CAL-5', '42P01', $q$select has_table_privilege('public','SELECT')::text$q$),
      (19, 'CAL-6', '42P01', $q$select has_table_privilege('anon','public','SELECT')::text$q$),
      (20, 'CAL-7', '42P01', $q$select nextval('public')::text$q$),

      -- ------------------------------------------------ NPR · contrapruebas: NO dan 42P01
      (21, 'NPR-1', 'ANY', $q$select coalesce(to_regclass('public')::text, 'NULL_SIN_ERROR')$q$),
      (22, 'NPR-2', 'ANY', $q$select 'public'::regnamespace::text$q$),
      (23, 'NPR-3', 'ANY', $q$select 'public'::regtype::text$q$),
      (24, 'NPR-4', 'ANY', $q$select has_schema_privilege('public','USAGE')::text$q$),
      (25, 'NPR-5', 'ANY', $q$select has_function_privilege('public','EXECUTE')::text$q$),

      -- ------------------------------------------------ R6F · una por familia de R6
      (26, 'R6F-1',  'OK', $q$select coalesce((select oid::text from pg_namespace where nspname = 'public'), 'ABSENT')$q$),
      (27, 'R6F-2',  'OK', $q$select count(*)::text from pg_class c where c.relnamespace = (select oid from pg_namespace where nspname = 'public') and c.relkind in ('r','p','v','m','f')$q$),
      (28, 'R6F-3',  'OK', $q$select coalesce((select format_type(a.atttypid, a.atttypmod) from pg_attribute a where a.attname = 'intent' and a.attrelid = (select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'notifications') limit 1), 'ABSENT')$q$),
      (29, 'R6F-4',  'OK', $q$select coalesce((select count(*)::text from aclexplode((select c.relacl from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relname = 'notifications' limit 1))), '0_ROWS')$q$),
      (30, 'R6F-5',  'OK', $q$select count(*)::text from pg_auth_members am where coalesce((to_jsonb(am) ->> 'inherit_option')::boolean, true)$q$),
      (31, 'R6F-6',  'OK', $q$select count(*)::text from pg_policies where schemaname = 'public' and tablename = 'notifications'$q$),
      (32, 'R6F-7',  'OK', $q$select count(*)::text from pg_publication_tables where schemaname = 'public'$q$),
      (33, 'R6F-8',  'OK', $q$select coalesce((select substring(prosrc, 'insert into public\.notifications\s*\(([^)]*)\)') from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'notification_emit' and p.pronargs = 10 limit 1), 'NONE')$q$),
      (34, 'R6F-9',  'OK', $q$select coalesce((select (prosrc ~* 'insert\s+into\s+public\.notifications')::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'notifications_produce_private_message' limit 1), 'NONE')$q$),
      (35, 'R6F-10', 'OK', $q$select coalesce((select (array_to_string(proconfig, ',') like '%search_path=public, pg_temp%')::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = 'notification_emit' and p.pronargs = 10 limit 1), 'NONE')$q$),
      (36, 'R6F-11', 'OK', $q$select count(*)::text from (select distinct on (p.proname, p.pronargs) p.proname, p.pronargs from pg_proc p where p.pronamespace = (select oid from pg_namespace where nspname = 'public') order by p.proname, p.pronargs, p.oid) s$q$),
      (37, 'R6F-12', 'OK', $q$select count(*)::text from pg_trigger t where not t.tgisinternal$q$),
      (38, 'R6F-13', 'OK', $q$select (count(*) filter (where status = 'FAIL') + count(*) filter (where status = 'BLOCKED' and section <> '8_PRODUCERS'))::text from (select 1::int as ord, 'A'::text as section, 'x'::text as item, 'y'::text as expected, 'PASS'::text as status union all select 2, '8_PRODUCERS', 'y', 'z', 'BLOCKED') c$q$)

    ) v(ord, pid, exp, q)
    order by ord
  loop
    n_probe := n_probe + 1;
    v_val := null; v_st := null; v_msg := null; v_det := null; v_ctx := null;

    begin
      execute r.q into v_val;
      v_st := 'OK';
    exception when others then
      get stacked diagnostics v_st  = returned_sqlstate,
                            v_msg = message_text,
                            v_det = pg_exception_detail,
                            v_ctx = pg_exception_context;
      v_val := coalesce(v_msg, '') || case when coalesce(v_det, '') = '' then '' else ' det=' || v_det end;
    end;

    v_line := 'PINPOINT | ' || r.pid || ' | expected=' || r.exp
              || ' | status=' || v_st
              || ' | ' || coalesce(left(v_val, 220), '<null>');
    raise notice '%', v_line;

    if r.exp = '42P01' then
      n_cal := n_cal + 1;
      if v_st = '42P01' and coalesce(v_val, '') like '%relation "public" does not exist%' then
        n_cal_ok := n_cal_ok + 1;
      else
        v_anom := v_anom || ' CAL_MISS:' || r.pid || '=' || coalesce(v_st, '?');
      end if;
    elsif left(r.pid, 4) = 'R6F-' then
      n_fam := n_fam + 1;
      if v_st <> 'OK' then
        n_fam_err := n_fam_err + 1;
        v_anom := v_anom || ' R6F_ERR:' || r.pid || '=' || coalesce(v_st, '?');
      end if;
    end if;
  end loop;

  -- =================================================================
  -- PROBETA FINAL · el texto INTEGRO de R6, bajo captura, como dato
  -- =================================================================
  v_r6st := null; v_r6rows := null; v_r6msg := null; v_r6ctx := null;
  v_first := null; v_last := null; v_n6 := 0;
  begin
    -- Se ejecuta TAL CUAL, con su punto y coma final: no se envuelve en una
    -- subconsulta, porque su texto contiene `;` dentro de comentarios que un
    -- envoltorio convertiría en terminadores.
    for r6r in execute v_r6 loop
      v_n6 := v_n6 + 1;
      if v_n6 = 1 then
        v_first := left(replace(r6r::text, chr(10), ' '), 120);
      end if;
      v_last := left(replace(r6r::text, chr(10), ' '), 120);
    end loop;
    v_r6st := 'OK';
    v_r6rows := v_n6::text;
  exception when others then
    get stacked diagnostics v_r6st  = returned_sqlstate,
                          v_r6msg = message_text,
                          v_r6ctx = pg_exception_context;
    v_r6rows := coalesce(v_r6msg, '');
  end;

  raise notice '%', 'PINPOINT | R6-FULL | expected=OK | status=' || coalesce(v_r6st, '?')
                    || ' | rows=' || coalesce(v_r6rows, '<null>')
                    || ' | first=' || coalesce(left(v_first, 90), '-')
                    || ' | last=' || coalesce(left(v_last, 90), '-')
                    || ' | ctx=' || coalesce(left(v_r6ctx, 140), '-');

  -- =================================================================
  -- CLASIFICACION
  -- =================================================================
  if n_cal_ok < n_cal then
    v_report := 'INSTRUMENT_ANOMALY__calibradores_no_reproducen';
  elsif v_r6st = '42P01' then
    v_report := 'ROOT_CAUSE_IN_R6_TEXT__42P01_REPRODUCED';
  elsif v_r6st <> 'OK' then
    v_report := 'R6_TEXT_FALLA_CON_OTRO_ERROR__NO_ES_EL_42P01_BUSCADO';
  elsif n_fam_err > 0 then
    v_report := 'ROOT_CAUSE_ISOLATED_IN_FAMILY';
  else
    v_report := 'R6_TEXT_CLEAN__PRODUCTOR_FUERA_DEL_TEXTO_R6';
  end if;

  raise exception '%',
      'PINPOINT_REPORT | classification=' || v_report
      || ' | probes=' || n_probe::text
      || ' | calibrators_42P01=' || n_cal_ok::text || '/' || n_cal::text
      || ' | r6_families_err=' || n_fam_err::text || '/' || n_fam::text
      || ' | r6_full_text=' || coalesce(v_r6st, '?')
      || ' rows=' || coalesce(left(v_r6rows, 60), '<null>')
      || ' | anomalies=[' || coalesce(nullif(v_anom, ''), 'NINGUNA') || ']';
end $pinpoint$;
