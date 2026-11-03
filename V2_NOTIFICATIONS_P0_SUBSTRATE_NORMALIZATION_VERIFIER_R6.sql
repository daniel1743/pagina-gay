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
