-- =====================================================================
-- V2_NOTIFICATIONS_PRODUCTION_FINAL_PREFLIGHT_R1.sql
-- Gate: V2_NOTIFICATIONS_PRODUCTION_FINAL_PREFLIGHT_BEFORE_DIFFERENTIAL_FIX_R1
-- Modo: READ_ONLY / FINAL_PREFLIGHT / NO_PRODUCTION_MUTATION
--
-- QUÉ ES ESTO
--   UN SOLO SELECT. No escribe, no inserta, no actualiza, no borra, no
--   ejecuta RPC de negocio, no ejecuta funciones de negocio. Lee catálogo
--   (`pg_*`) y hace exactamente dos `count(*)`.
--
-- DÓNDE SE EJECUTA
--   Proyecto PRODUCTION  uvggszuvxdrdbaaedqyr  (SQL Editor, como owner).
--   NO ejecutar en QA lbabocnkvdxjuddbaarn: certificaría el proyecto equivocado.
--   Antes de pegar, comprobar en la barra del SQL Editor que el proyecto
--   seleccionado es el de PRODUCTION. La primera fila de salida imprime
--   `current_user` como comprobación, pero NO puede imprimir el project-ref
--   (en Supabase serverless `current_database()` devuelve `postgres`).
--
-- GARANTÍA DURA (opcional, recomendada)
--   Si quieres que la sesión no pueda escribir ni por error:
--       begin transaction read only;
--       <pegar este SELECT>
--       rollback;
--   El SELECT funciona igual dentro de una transacción de sólo lectura.
--
-- QUÉ CIERRA
--   D1 · estado real de los 7 triggers (nombre, tabla, tgenabled, función)
--   D2 · sustrato de permisos del camino Supabase de V1 (ACL efectiva)
--   D3 · huella md5(prosrc) de los 3 cuerpos canónicos que leen `preferences`
--   D4 · columnas de public.notifications (read, notification_type y las que
--        los cuerpos canónicos necesitan), más `preferences` en user_preferences
--   D5 · count(*) de public.notifications y public.user_preferences
--   D-31 · quién puede escribir y quién pone la marca `chactivo.notification_emit`
--
--   OJO AL LEER `exception_handler`: es `true` si la función tiene AL MENOS UN
--   bloque `exception when`, no si el INSERT en notifications está protegido.
--   Medido leyendo el cuerpo desplegado: `send_private_request` tiene un
--   `exception when unique_violation` que cubre SÓLO el INSERT en
--   `private_requests`; su INSERT en `notifications` está FUERA, sin handler.
--   En `send_private_message` y `respond_private_request` no hay ningún
--   `exception when`. Consecuencia: si el INSERT en notifications falla, el
--   RPC entero aborta y el mensaje/invitación no se envía.
--
-- TRAMPAS EVITADAS (medidas en este repo, no teoría)
--   * `'public'::regclass` / `from public` / `pg_relation_size('public')` /
--     `has_table_privilege('public', …)` de 2 argumentos → 42P01. Aquí sólo se
--     usa `to_regclass`, `to_regrole` y la forma de 3 argumentos con la
--     relación cualificada.
--   * `pg_get_function_identity_arguments` mete los NOMBRES de parámetro: la
--     firma se compone por tipos con `format_type` + `string_agg`.
--   * `md5(prosrc)` identifica el CUERPO, no la firma. Se emite también el
--     conteo por `proname` para no perder sobrecargas.
--   * No se filtra por `tgenabled` en ningún sitio: el objetivo es medirlo.
--
-- SALIDA
--   6 columnas: ord | bloque | check_id | pregunta | medido | clasificacion
--   Ordene mentalmente por `ord`. Nada de la salida contiene datos personales:
--   sólo nombres de objetos, banderas de catálogo y dos conteos.
-- =====================================================================

with

-- ---------------------------------------------------------------------
-- Catálogo de lo ESPERADO (paquete canónico P0, §2–§4e)
-- ---------------------------------------------------------------------
expected(ord, tgname, tbl, fn) as (values
  (1, 'notifications_read_state',            'notifications',   'notifications_sync_read_state'),
  (2, 'notifications_writer_guard',          'notifications',   'notifications_writer_guard'),
  (3, 'notifications_private_request_created','private_requests','notifications_produce_private_request'),
  (4, 'notifications_private_request_status', 'private_requests','notifications_produce_private_request_status'),
  (5, 'notifications_private_message',       'private_messages', 'notifications_produce_private_message'),
  (6, 'notifications_opin_comment',          'opin_comments',    'notifications_produce_opin_comment'),
  (7, 'notifications_opin_reaction',         'opin_reactions',   'notifications_produce_opin_reaction')
),

rels(tbl, rel) as (values
  ('notifications',    to_regclass('public.notifications')),
  ('user_preferences', to_regclass('public.user_preferences')),
  ('private_requests', to_regclass('public.private_requests')),
  ('private_messages', to_regclass('public.private_messages')),
  ('opin_comments',    to_regclass('public.opin_comments')),
  ('opin_reactions',   to_regclass('public.opin_reactions'))
),

-- ---------------------------------------------------------------------
-- D1 · estado de los 7 triggers
--   tgenabled: O = ENABLED · D = DISABLED · R = REPLICA_ONLY · A = ALWAYS
--   tgtype:    1 ROW · 2 BEFORE · 4 INSERT · 8 DELETE · 16 UPDATE · 32 TRUNC · 64 INSTEAD
-- ---------------------------------------------------------------------
tstate as (
  select e.ord, e.tgname, e.tbl, e.fn,
         case when r.rel is null        then 'TABLE_ABSENT'
              when t.oid is null        then 'TRIGGER_MISSING'
              else case t.tgenabled
                     when 'O' then 'ENABLED'
                     when 'D' then 'DISABLED'
                     when 'R' then 'REPLICA_ONLY'
                     when 'A' then 'ALWAYS'
                     else 'UNKNOWN'
                   end
         end as state,
         coalesce(t.tgenabled::text, '-') as raw,
         coalesce(p.proname, '-')         as fn_actual,
         case when t.oid is null then '-'
              else concat_ws('|',
                     case when (t.tgtype & 64) = 64 then 'INSTEAD OF'
                          when (t.tgtype & 2)  = 2  then 'BEFORE'
                          else 'AFTER' end,
                     case when (t.tgtype & 4)  = 4  then 'INSERT' end,
                     case when (t.tgtype & 8)  = 8  then 'DELETE' end,
                     case when (t.tgtype & 16) = 16 then 'UPDATE' end,
                     case when (t.tgtype & 32) = 32 then 'TRUNCATE' end,
                     case when (t.tgtype & 1)  = 1  then 'ROW' else 'STATEMENT' end)
         end as whenev
    from expected e
    left join rels r on r.tbl = e.tbl
    left join pg_trigger t
           on t.tgname  = e.tgname
          and t.tgrelid = r.rel
          and not t.tgisinternal
    left join pg_proc p on p.oid = t.tgfoid
),

-- Triggers no internos en las 6 tablas que NO están en la lista esperada.
-- Aquí aparecería `private_request_notification_state` (el heredado que P0
-- retira) y aparecen los `*_set_updated_at`, que son legítimos.
extra as (
  select c.relname  as tbl,
         t.tgname,
         t.tgenabled::text as raw,
         coalesce(p.proname, '-') as fn_actual
    from pg_trigger t
    join pg_class     c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_proc p on p.oid = t.tgfoid
   where n.nspname = 'public'
     and not t.tgisinternal
     and c.relname in ('notifications','user_preferences','private_requests',
                       'private_messages','opin_comments','opin_reactions')
     and t.tgname not in (select tgname from expected)
),

-- ---------------------------------------------------------------------
-- D3 · huellas canónicas de los TRES cuerpos que leen `preferences`
--   Dos candidatos por función (LF / CRLF según el transporte del fichero).
--   Validado en clúster PostgreSQL 17.11 desechable, en los dos sentidos.
-- ---------------------------------------------------------------------
fps(proname, md5_lf, len_lf, md5_crlf, len_crlf) as (values
  ('notification_emit',               'b2eab7e10db02d38a9326282af48f722', 3508,
                                      'a2b3c8b145b7ee3054bb7dfc03664afc', 3603),
  ('notification_preferences_get',    '0c312b6d123f1e6937db8621986827a3',  856,
                                      'e61974a42cb5eb25fc2f2cc474bfa4ec',  880),
  ('notification_preferences_update', '485db81d0dfc6f9a41016233b26e7016', 2221,
                                      'a997128792fe636b7d3b5ff81d864ca7', 2275)
),

em as (
  select p.proname,
         md5(p.prosrc)     as m,
         length(p.prosrc)  as l
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('notification_emit','notification_preferences_get','notification_preferences_update')
),

overloads as (
  select proname, count(*) as c from em group by proname
),

-- ---------------------------------------------------------------------
-- D4 · columnas de las dos tablas
-- ---------------------------------------------------------------------
tabs(tbl) as (values ('notifications'), ('user_preferences')),

cols as (
  select t.tbl,
         a.attname,
         format_type(a.atttypid, a.atttypmod) as typ,
         a.attnotnull,
         a.atthasdef,
         coalesce(a.attidentity::text, '')  as ident,
         coalesce(a.attgenerated::text, '') as gen,
         pg_get_expr(d.adbin, d.adrelid)    as def,
         a.attnum
    from tabs t
    join pg_attribute a on a.attrelid = to_regclass('public.' || t.tbl)
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
   where a.attnum > 0
     and not a.attisdropped
),

-- Columnas que los tres cuerpos canónicos y el emisor necesitan sí o sí.
needed(col) as (values
  ('read_at'), ('is_read'), ('category'), ('intent'), ('dedupe_key'),
  ('user_id'), ('actor_id'), ('type'), ('title'), ('message'),
  ('resource_type'), ('resource_id')
),

nidx as (
  select pg_get_indexdef(i.indexrelid) as def, i.indisunique
    from pg_index i
   where i.indrelid = to_regclass('public.notifications')
),

-- ---------------------------------------------------------------------
-- D2 / D-31 · sustrato de permisos y quién pone la marca de emisión
-- ---------------------------------------------------------------------
priv(tbl, rol, prv) as (values
  ('notifications',    'authenticated', 'SELECT'),
  ('notifications',    'authenticated', 'INSERT'),
  ('notifications',    'authenticated', 'UPDATE'),
  ('notifications',    'authenticated', 'DELETE'),
  ('notifications',    'anon',          'INSERT'),
  ('notifications',    'service_role',  'INSERT'),
  ('user_preferences', 'authenticated', 'SELECT'),
  ('user_preferences', 'authenticated', 'INSERT'),
  ('user_preferences', 'authenticated', 'UPDATE'),
  ('user_preferences', 'anon',          'UPDATE')
),

rpc(proname) as (values
  ('send_private_message'),
  ('send_private_request'),
  ('respond_private_request'),
  ('notification_emit'),
  ('notifications_mark_read'),
  ('notifications_mark_all_read'),
  ('notifications_unread_count'),
  ('notification_preferences_get'),
  ('notification_preferences_update'),
  ('notifications_writer_guard')
),

fnsig as (
  select r.proname,
         p.oid,
         p.prosecdef,
         coalesce(array_to_string(p.proconfig, ','), '-') as cfg,
         coalesce((select string_agg(format_type(ty.oid, null), ',' order by u.ord)
                     from unnest(p.proargtypes::oid[]) with ordinality as u(typ, ord)
                     join pg_type ty on ty.oid = u.typ), '') as args,
         (p.prosrc ~* 'insert\s+into\s+public\.notifications') as writes_notifications,
         (p.prosrc ~  'chactivo\.notification_emit')           as mentions_emit_guc,
         (p.prosrc ~* 'exception\s+when')                      as has_handler,
         case when to_regrole('authenticated') is null then null
              else has_function_privilege('authenticated', p.oid, 'EXECUTE') end as auth_exec
    from rpc r
    join pg_proc      p on p.proname = r.proname
    join pg_namespace n on n.oid = p.pronamespace and n.nspname = 'public'
)

-- =====================================================================
-- SALIDA
-- =====================================================================
select 1 as ord, '0_CONTEXT' as bloque, 'CTX-1' as check_id,
       'proyecto / rol / versión' as pregunta,
       'db=' || current_database()
         || ' · current_user=' || current_user
         || ' · session_user=' || session_user
         || ' · ' || split_part(version(), ',', 1) as medido,
       'CONFIRMAR_QUE_ES_PRODUCTION' as clasificacion

union all
select 2, '0_CONTEXT', 'CTX-2',
       'columna public.user_preferences.preferences',
       case when exists (select 1 from cols where tbl = 'user_preferences' and attname = 'preferences')
            then 'COLUMNA_PRESENTE'
            else 'COLUMNA_AUSENTE' end,
       case when exists (select 1 from cols where tbl = 'user_preferences' and attname = 'preferences')
            then 'K01_CERRADO_YA_EXISTE'
            else 'K01_CONFIRMADO_ROTURA_VIGENTE' end

union all
select 10 + e.ord, '2_D1', 'D1-' || e.ord,
       'trigger ' || e.tgname || ' sobre ' || e.tbl,
       'tabla=' || e.tbl
         || ' · tgenabled=' || e.raw
         || ' · cuando='   || e.whenev
         || ' · funcion='  || e.fn_actual
         || ' · esperada=' || e.fn,
       e.state
  from tstate e

union all
select 30 + row_number() over (order by x.tbl, x.tgname), '2_D1', 'D1-EXTRA',
       'trigger no esperado en ' || x.tbl,
       'trigger=' || x.tgname
         || ' · tgenabled=' || x.raw
         || ' · funcion='   || x.fn_actual,
       case when x.tgname = 'private_request_notification_state'
                 then 'LEGACY_NO_RETIRADO_EXIGE_REVISION'
            when x.tgname like '%set_updated_at'
                 then 'BENIGNO_SET_UPDATED_AT'
            else 'NO_ESPERADO_EXIGE_REVISION' end
  from extra x

union all
select 300 + row_number() over (order by f.proname), '3_D3', 'D3-' || f.proname,
       'cuerpo de ' || f.proname || ' coincide con el canónico',
       'md5=' || coalesce(m.m, '-') || ' · len=' || coalesce(m.l::text, '-')
         || ' · lf=' || f.md5_lf || '/' || f.len_lf
         || ' · crlf=' || f.md5_crlf || '/' || f.len_crlf,
       case when m.m is null            then 'FUNCION_AUSENTE'
            when m.m = f.md5_lf         then 'BODY_CANONICAL_MATCH_LF'
            when m.m = f.md5_crlf       then 'BODY_CANONICAL_MATCH_CRLF'
            else 'BODY_DIFFERS' end
  from fps f
  left join em m on m.proname = f.proname

union all
select 320 + row_number() over (order by o.proname), '3_D3', 'D3-OVERLOAD',
       'nº de sobrecargas de ' || o.proname,
       'n=' || o.c,
       case when o.c = 1 then 'SIN_AMBIGUEDAD' else 'SOBRECARGA_HUELLA_AMBIGUA' end
  from overloads o

union all
select 400, '4_D4', 'D4-read',
       'public.notifications.read: puede fallar por NOT NULL sin default',
       'tipo=' || coalesce(c.typ, 'AUSENTE')
         || ' · not_null=' || coalesce(c.attnotnull::text, '-')
         || ' · default='  || coalesce(c.def, '-')
         || ' · identity=' || coalesce(nullif(c.ident, ''), '-')
         || ' · generated='|| coalesce(nullif(c.gen, ''), '-'),
       case when c.attname is null then 'COLUMNA_AUSENTE'
            when c.attnotnull and not c.atthasdef then 'RIESGO_NOT_NULL_SIN_DEFAULT'
            when c.attnotnull and c.atthasdef     then 'NOT_NULL_CON_DEFAULT_SIN_RIESGO'
            else 'NULLABLE_SIN_RIESGO' end
  from (select 1) one
  left join cols c on c.tbl = 'notifications' and c.attname = 'read'

union all
select 401, '4_D4', 'D4-notification_type',
       'public.notifications.notification_type: puede fallar por NOT NULL sin default',
       'tipo=' || coalesce(c.typ, 'AUSENTE')
         || ' · not_null=' || coalesce(c.attnotnull::text, '-')
         || ' · default='  || coalesce(c.def, '-')
         || ' · identity=' || coalesce(nullif(c.ident, ''), '-')
         || ' · generated='|| coalesce(nullif(c.gen, ''), '-'),
       case when c.attname is null then 'COLUMNA_AUSENTE'
            when c.attnotnull and not c.atthasdef then 'RIESGO_NOT_NULL_SIN_DEFAULT'
            when c.attnotnull and c.atthasdef     then 'NOT_NULL_CON_DEFAULT_SIN_RIESGO'
            else 'NULLABLE_SIN_RIESGO' end
  from (select 1) one
  left join cols c on c.tbl = 'notifications' and c.attname = 'notification_type'

union all
select 410 + row_number() over (order by n.col), '4_D4', 'D4-cols',
       'public.notifications necesita la columna ' || n.col,
       'tipo=' || coalesce(c.typ, '-')
         || ' · not_null=' || coalesce(c.attnotnull::text, '-')
         || ' · default='  || coalesce(c.def, '-'),
       case when c.attname is null then 'COLUMNA_AUSENTE_BLOQUEA_EMISOR'
            else 'PRESENTE' end
  from needed n
  left join cols c on c.tbl = 'notifications' and c.attname = n.col

union all
select 440, '4_D4', 'D4-dedupe-index',
       'existe índice único (user_id,type,dedupe_key) para el ON CONFLICT del emisor',
       coalesce((select def from nidx
                  where indisunique
                    and def like '%dedupe_key%' and def like '%type%' and def like '%user_id%'
                  limit 1), '-'),
       case when exists (select 1 from nidx
                          where indisunique
                            and def like '%dedupe_key%' and def like '%type%' and def like '%user_id%')
            then 'PRESENTE'
            else 'AUSENTE_ON_CONFLICT_FALLARA' end

union all
select 450 + row_number() over (order by c.attnum), '4_D4', 'D4-inventory',
       'inventario real de public.notifications',
       c.attname || ' ' || c.typ,
       'not_null=' || c.attnotnull::text || ' · default=' || coalesce(c.def, '-')
  from cols c
 where c.tbl = 'notifications'

union all
select 470 + row_number() over (order by c.attnum), '4_D4', 'D4-prefs',
       'inventario real de public.user_preferences',
       c.attname || ' ' || c.typ,
       'not_null=' || c.attnotnull::text || ' · default=' || coalesce(c.def, '-')
  from cols c
 where c.tbl = 'user_preferences'

union all
select 500, '5_D5', 'D5-notifications',
       'cuántas filas tiene public.notifications (sólo conteo)',
       'count=' || (select count(*)::text from public.notifications),
       case when (select count(*) from public.notifications) = 0 then 'EMPTY' else 'HAS_ROWS' end

union all
select 501, '5_D5', 'D5-user_preferences',
       'cuántas filas tiene public.user_preferences (sólo conteo)',
       'count=' || (select count(*)::text from public.user_preferences),
       case when (select count(*) from public.user_preferences) = 0 then 'EMPTY' else 'HAS_ROWS' end

union all
select 600 + row_number() over (order by p.tbl, p.rol, p.prv), '6_D31', 'D31-acl',
       'privilegio ' || p.prv || ' de ' || p.rol || ' sobre ' || p.tbl,
       'has_table_privilege=' ||
         case when to_regrole(p.rol) is null            then 'ROLE_ABSENT'
              when to_regclass('public.' || p.tbl) is null then 'TABLE_ABSENT'
              else has_table_privilege(p.rol, 'public.' || p.tbl, p.prv)::text
         end,
       case when to_regrole(p.rol) is null
                 or to_regclass('public.' || p.tbl) is null then 'NO_MEDIBLE'
            when has_table_privilege(p.rol, 'public.' || p.tbl, p.prv)
                 then 'GRANTED'
            else 'NOT_GRANTED' end
  from priv p

union all
select 650 + row_number() over (order by f.proname, f.args), '6_D31', 'D31-fn',
       'firma y cuerpo de ' || f.proname,
       'args=(' || f.args || ')'
         || ' · security_definer=' || f.prosecdef::text
         || ' · proconfig=' || f.cfg
         || ' · escribe_notifications=' || f.writes_notifications::text
         || ' · menciona_guc=' || f.mentions_emit_guc::text
         || ' · exception_handler=' || f.has_handler::text
         || ' · execute_authenticated=' || coalesce(f.auth_exec::text, 'ROLE_ABSENT'),
       case when f.proname = 'notification_emit' and f.auth_exec
                 then 'EMISOR_EJECUTABLE_POR_CLIENTE_RIESGO'
            when f.proname = 'notifications_writer_guard'
                 then case when f.mentions_emit_guc then 'GUARD_LEE_LA_MARCA' else 'GUARD_NO_LEE_LA_MARCA' end
            when f.proname like 'send\_private\_%' or f.proname = 'respond_private_request'
                 then case when f.writes_notifications and not f.mentions_emit_guc
                                then 'RPC_INSERTA_DIRECTO_SIN_MARCA_LA_GUARD_LO_BLOQUEA'
                           when f.writes_notifications and f.mentions_emit_guc
                                then 'RPC_INSERTA_CON_MARCA'
                           else 'RPC_NO_INSERTA_EN_NOTIFICATIONS' end
            when f.mentions_emit_guc then 'PONE_LA_MARCA'
            else 'NO_PONE_LA_MARCA' end
  from fnsig f

-- ---------------------------------------------------------------------
-- Veredictos
-- ---------------------------------------------------------------------
union all
select 900, '9_VERDICT', 'V-D1',
       'los 7 triggers esperados existen Y están ENABLED',
       'enabled=' || (select count(*)::text from tstate where state = 'ENABLED') || '/7'
         || ' · otros_estados=' || coalesce((select string_agg(tgname || ':' || state, ', ' order by ord)
                                               from tstate where state <> 'ENABLED'), 'ninguno'),
       case when (select count(*) from tstate where state = 'ENABLED') = 7
                 and not exists (select 1 from extra where tgname = 'private_request_notification_state')
            then 'D1_ALL_7_ENABLED'
            when (select count(*) from tstate where state = 'ENABLED') = 7
            then 'D1_ALL_7_ENABLED_BUT_LEGACY_TRIGGER_PRESENT'
            else 'D1_INCOMPLETE_SOME_TRIGGERS_NOT_ENABLED' end

union all
select 901, '9_VERDICT', 'V-D2',
       'el camino de escritura Supabase de V1 podría escribir hoy',
       'authenticated INSERT notifications='
         || coalesce((select case when to_regclass('public.notifications') is null then 'TABLE_ABSENT'
                                  else has_table_privilege('authenticated','public.notifications','INSERT')::text end), '-')
         || ' · authenticated UPDATE notifications='
         || coalesce((select case when to_regclass('public.notifications') is null then 'TABLE_ABSENT'
                                  else has_table_privilege('authenticated','public.notifications','UPDATE')::text end), '-')
         || ' · authenticated UPDATE user_preferences='
         || coalesce((select case when to_regclass('public.user_preferences') is null then 'TABLE_ABSENT'
                                  else has_table_privilege('authenticated','public.user_preferences','UPDATE')::text end), '-'),
       'EVIDENCIA_DE_ACL_PARA_D2'

union all
select 902, '9_VERDICT', 'V-D3',
       'el cuerpo de notification_emit instalado es el canónico',
       'resultado=' || coalesce((select case when m.m is null then 'FUNCION_AUSENTE'
                                             when m.m = f.md5_lf then 'MATCH_LF'
                                             when m.m = f.md5_crlf then 'MATCH_CRLF'
                                             else 'DIFFERS' end
                                   from fps f left join em m on m.proname = f.proname
                                  where f.proname = 'notification_emit'), '-'),
       case when exists (select 1 from fps f join em m on m.proname = f.proname
                          where f.proname = 'notification_emit'
                            and m.m in (f.md5_lf, f.md5_crlf))
            then 'EMITTER_BODY_CANONICAL_MATCH'
            when exists (select 1 from em where proname = 'notification_emit')
            then 'EMITTER_BODY_DIFFERS'
            else 'EMITTER_ABSENT' end

union all
select 903, '9_VERDICT', 'V-D4',
       'el camino del emisor puede fallar por NOT NULL sin default en read / notification_type',
       'read=' || coalesce((select case when attnotnull and not atthasdef then 'RISK' else 'NO_RISK' end
                             from cols where tbl = 'notifications' and attname = 'read'), 'AUSENTE')
         || ' · notification_type=' || coalesce((select case when attnotnull and not atthasdef then 'RISK' else 'NO_RISK' end
                             from cols where tbl = 'notifications' and attname = 'notification_type'), 'AUSENTE')
         || ' · columnas_necesarias_ausentes='
         || coalesce((select string_agg(n.col, ', ' order by n.col)
                        from needed n
                       where not exists (select 1 from cols c
                                          where c.tbl = 'notifications' and c.attname = n.col)), 'ninguna'),
       case when exists (select 1 from needed n
                          where not exists (select 1 from cols c
                                             where c.tbl = 'notifications' and c.attname = n.col))
            then 'D4_MAS_QUE_NOT_NULL_FALTAN_COLUMNAS'
            when exists (select 1 from cols
                          where tbl = 'notifications' and attname in ('read','notification_type')
                            and attnotnull and not atthasdef)
            then 'D4_NOT_NULL_SIN_DEFAULT'
            else 'D4_SIN_RIESGO_NOT_NULL' end

union all
select 904, '9_VERDICT', 'V-D5',
       'estado de las dos tablas (sólo conteo)',
       'notifications=' || (select count(*)::text from public.notifications)
         || ' · user_preferences=' || (select count(*)::text from public.user_preferences),
       case when (select count(*) from public.notifications) = 0
                 and (select count(*) from public.user_preferences) = 0 then 'AMBAS_EMPTY'
            when (select count(*) from public.notifications) = 0 then 'NOTIFICATIONS_EMPTY'
            when (select count(*) from public.user_preferences) = 0 then 'PREFERENCES_EMPTY'
            else 'AMBAS_HAS_ROWS' end

union all
select 905, '9_VERDICT', 'V-D31',
       'la guarda actual bloquearía a los RPC legacy que insertan directo',
       'rpcs_que_insertan_sin_marca='
         || coalesce((select string_agg(proname, ', ' order by proname)
                        from fnsig
                       where writes_notifications and not mentions_emit_guc), 'ninguno')
         || ' · rpcs_con_marca='
         || coalesce((select string_agg(proname, ', ' order by proname)
                        from fnsig
                       where writes_notifications and mentions_emit_guc), 'ninguno')
         || ' · emisor_ejecutable_por_authenticated='
         || coalesce((select auth_exec::text from fnsig where proname = 'notification_emit' limit 1), '-'),
       case when exists (select 1 from fnsig where proname = 'notification_emit' and auth_exec)
                 then 'D31_EMISOR_ABIERTO_AL_CLIENTE_MAS_CONFLICTO_LEGACY'
            when exists (select 1 from fnsig where writes_notifications and not mentions_emit_guc)
                 then 'D31_CONFLICTO_CONFIRMADO_EXIGE_DISENO'
            else 'D31_SIN_CONFLICTO' end

union all
select 906, '9_VERDICT', 'V-TOTAL',
       'las secciones de medición devolvieron dato',
       'filas_por_bloque=' || (select string_agg(b || ':' || n::text, ' ' order by b)
                                 from (select '2_D1' b, count(*) n from tstate
                                       union all select '3_D3', count(*) from fps
                                       union all select '4_D4', count(*) from cols
                                       union all select '6_D31', count(*) from fnsig) z),
       'PREFLIGHT_MEASUREMENTS_COMPLETE'

order by ord;
