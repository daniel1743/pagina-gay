-- =====================================================================
-- V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_VERIFIER_R1.sql
--
-- Clasificación: READ_ONLY / OWNER_RUN_ONLY
-- Proyecto destino: PRODUCTION  uvggszuvxdrdbaaedqyr
-- Gate:   V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1
--
-- Se ejecuta DESPUÉS del packet, en el mismo proyecto. No muta nada: la
-- transacción es READ ONLY, así que el servidor rechazaría cualquier escritura.
-- No ejecuta RPC reales, ni llama a notification_emit, ni lee ni escribe filas
-- de negocio (sólo count(*) de dos tablas, para decidir la condición de rollback).
--
-- CUBRE los 8 puntos exigidos:
--   1. preferences existe / jsonb / NOT NULL / default {}
--   2. las 8 columnas legacy
--   3. la guarda: SECURITY state, search_path, cuerpo y huella
--   4. el cliente sigue sin INSERT (ni UPDATE, ni DELETE)
--   5. notification_emit sigue sin EXECUTE para authenticated
--   6. los 3 RPC legacy siguen presentes, definer y con el owner correcto
--   7. columnas e índices de notifications intactos
--   8. pre-requisitos de R6, para que R6 vuelva a dar complete YES / failures 0
--      (R6 se ejecuta aparte: este fichero no lo sustituye)
--
-- Devuelve (ord | bloque | check_id | esperado | medido | estado).
-- estado ∈ PASS · FAIL · INFO.
-- La última fila es 99_VERDICT.
-- =====================================================================

begin;

set transaction read only;
set local statement_timeout = '60s';

with
  ns as (
    select 'public'::regnamespace as oid
  ),
  -- ------------------------------------------------------------------
  -- Relaciones por OID (sin casts que puedan lanzar 42P01)
  -- ------------------------------------------------------------------
  su as (
    select c.oid, c.relacl, c.relowner, c.relname
      from pg_class c, ns
     where c.relnamespace = ns.oid
       and c.relname = 'user_preferences'
       and c.relkind in ('r','p')
  ),
  sn as (
    select c.oid, c.relacl, c.relowner, c.relname
      from pg_class c, ns
     where c.relnamespace = ns.oid
       and c.relname = 'notifications'
       and c.relkind in ('r','p')
  ),
  uatts as (
    select a.attname,
           format_type(a.atttypid, a.atttypmod) as atttype,
           a.attnotnull, a.attnum, a.attisdropped,
           pg_get_expr(d.adbin, d.adrelid) as attdef
      from pg_attribute a
      left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
     where a.attrelid = (select oid from su)
       and a.attnum > 0
  ),
  natts as (
    select a.attname,
           format_type(a.atttypid, a.atttypmod) as atttype,
           a.attnotnull, a.attgenerated, a.attisdropped
      from pg_attribute a
     where a.attrelid = (select oid from sn)
       and a.attnum > 0
  ),
  -- ------------------------------------------------------------------
  -- Funciones relevantes (una fila por nombre; sin sobrecargas ambiguas)
  -- ------------------------------------------------------------------
  fns as (
    select p.oid, p.proname, p.pronargs, p.prosecdef, p.proconfig, p.prosrc,
           p.proowner, p.proacl,
           md5(p.prosrc) as md5,
           pg_get_userbyid(p.proowner) as owner_name,
           pg_get_function_identity_arguments(p.oid) as idargs
      from pg_proc p, ns
     where p.pronamespace = ns.oid
       and p.proname in ('notifications_writer_guard',
                         'notification_emit',
                         'notification_preferences_get',
                         'notification_preferences_update',
                         'send_private_message',
                         'send_private_request',
                         'respond_private_request',
                         'notifications_mark_read',
                         'notifications_mark_all_read',
                         'notifications_unread_count')
  ),
  guard as (
    select * from fns where proname = 'notifications_writer_guard' and pronargs = 0
  ),
  emit as (
    select * from fns where proname = 'notification_emit' and pronargs = 10
  ),
  pget as (
    select * from fns where proname = 'notification_preferences_get' and pronargs = 0
  ),
  pupd as (
    select * from fns where proname = 'notification_preferences_update' and pronargs = 1
  ),
  -- Los 3 RPC legacy, emparejados por aridad (firmas medidas)
  rpc3 as (
    select * from fns
     where (proname = 'send_private_message'      and pronargs = 9)
        or (proname = 'send_private_request'      and pronargs = 2)
        or (proname = 'respond_private_request'   and pronargs = 2)
  ),
  -- ------------------------------------------------------------------
  -- Privilegios: LATERAL sobre la relación/ función, de modo que si el objeto
  -- no existe la expresión no se evalúa y no hay 42P01. Sin `has_*` no hay
  -- error, pero se pierde la verificación; por eso el LATERAL.
  -- ------------------------------------------------------------------
  tpriv as (
    select r.rol, v.priv, v.allowed
      from sn
     cross join lateral (values ('anon'), ('authenticated'), ('service_role')) r(rol)
     cross join lateral (values
        ('SELECT', has_table_privilege(r.rol, 'public.notifications', 'SELECT')),
        ('INSERT', has_table_privilege(r.rol, 'public.notifications', 'INSERT')),
        ('UPDATE', has_table_privilege(r.rol, 'public.notifications', 'UPDATE')),
        ('DELETE', has_table_privilege(r.rol, 'public.notifications', 'DELETE'))
     ) v(priv, allowed)
  ),
  -- EXECUTE por función y rol, sólo para filas que existen
  fpriv as (
    select r.rol, f.proname, f.pronargs, f.idargs,
           has_function_privilege(r.rol, f.oid, 'EXECUTE') as allowed
      from fns f
     cross join lateral (values ('anon'), ('authenticated'), ('service_role')) r(rol)
  ),
  -- ------------------------------------------------------------------
  -- Índices de notifications exigidos por R6 6_EMITTER
  -- ------------------------------------------------------------------
  nidx as (
    select i.relname, ind.indisunique,
           (select array_agg(a.attname::text order by a.attname)
              from unnest(ind.indkey::int[]) k
              join pg_attribute a on a.attrelid = ind.indrelid and a.attnum = k) as cols
      from pg_index ind
      join pg_class i on i.oid = ind.indexrelid
     where ind.indrelid = (select oid from sn)
  ),
  trgs as (
    select t.tgname, t.tgrelid, t.tgenabled
      from pg_trigger t, ns
     where not t.tgisinternal
       and t.tgrelid in (select oid from pg_class where relnamespace = ns.oid)
  ),
  trg_exp as (
    select * from (values
      ('notifications_read_state','notifications'),
      ('notifications_writer_guard','notifications'),
      ('notifications_private_request_created','private_requests'),
      ('notifications_private_request_status','private_requests'),
      ('notifications_private_message','private_messages'),
      ('notifications_opin_comment','opin_comments'),
      ('notifications_opin_reaction','opin_reactions')
    ) v(tgname, tbl)
  ),
  trg_missing as (
    select e.tgname || ' @ ' || e.tbl as falta
      from trg_exp e
     where not exists (
             select 1 from trgs t
              where t.tgname = e.tgname
                and t.tgrelid = (select c.oid from pg_class c, ns
                                  where c.relnamespace = ns.oid and c.relname = e.tbl)
                and t.tgenabled = 'O')
  ),
  -- Escritores de notifications ejecutables por authenticated (para el
  -- invariante de D-31)
  writers_auth as (
    select f.proname
      from fns f
     where f.prosecdef
       and f.prosrc ~* 'insert\s+into\s+public\.notifications'
       and exists (select 1 from fpriv p
                    where p.proname = f.proname and p.pronargs = f.pronargs
                      and p.rol = 'authenticated' and p.allowed)
  ),
  policies_bad as (
    select count(*)::int as n
      from pg_policies
     where schemaname = 'public' and tablename = 'notifications'
       and cmd in ('INSERT','UPDATE','DELETE')
  )

, check_rows as (
  -- ============================ 1 · PREFERENCIAS ============================
  select 1 as ord, '1_PREFERENCES'::text as bloque, '1.1 user_preferences existe'::text as check_id,
         'PRESENT'::text as esperado,
         case when exists (select 1 from su) then 'PRESENT' else 'ABSENT' end as medido,
         case when exists (select 1 from su) then 'PASS' else 'FAIL' end::text as estado
  union all select 1,'1_PREFERENCES','1.2 preferences · tipo','jsonb',
         coalesce((select atttype from uatts where attname='preferences' and not attisdropped),'AUSENTE'),
         case when exists (select 1 from uatts where attname='preferences' and not attisdropped and atttype='jsonb') then 'PASS' else 'FAIL' end
  union all select 1,'1_PREFERENCES','1.3 preferences · NOT NULL','true',
         coalesce((select attnotnull::text from uatts where attname='preferences' and not attisdropped),'AUSENTE'),
         case when exists (select 1 from uatts where attname='preferences' and not attisdropped and attnotnull) then 'PASS' else 'FAIL' end
  union all select 1,'1_PREFERENCES','1.4 preferences · default','''{}''::jsonb',
         coalesce((select attdef from uatts where attname='preferences' and not attisdropped),'AUSENTE'),
         case when exists (select 1 from uatts
                            where attname='preferences' and not attisdropped
                              and lower(btrim(coalesce(attdef,''))) = '''{}''::jsonb')
              then 'PASS' else 'FAIL' end

  -- ============================ 2 · LEGACY =================================
  union all select 2,'2_LEGACY','2.1 user_id','uuid',
         coalesce((select atttype from uatts where attname='user_id' and not attisdropped),'AUSENTE'),
         case when exists (select 1 from uatts where attname='user_id' and atttype='uuid' and not attisdropped) then 'PASS' else 'FAIL' end
  union all select 2,'2_LEGACY','2.2 theme','text',
         coalesce((select atttype from uatts where attname='theme' and not attisdropped),'AUSENTE'),
         case when exists (select 1 from uatts where attname='theme' and atttype='text' and not attisdropped) then 'PASS' else 'FAIL' end
  union all select 2,'2_LEGACY','2.3 language','text',
         coalesce((select atttype from uatts where attname='language' and not attisdropped),'AUSENTE'),
         case when exists (select 1 from uatts where attname='language' and atttype='text' and not attisdropped) then 'PASS' else 'FAIL' end
  union all select 2,'2_LEGACY','2.4 hidden_from_discovery','boolean',
         coalesce((select atttype from uatts where attname='hidden_from_discovery' and not attisdropped),'AUSENTE'),
         case when exists (select 1 from uatts where attname='hidden_from_discovery' and atttype='boolean' and not attisdropped) then 'PASS' else 'FAIL' end
  union all select 2,'2_LEGACY','2.5 show_online_status','boolean',
         coalesce((select atttype from uatts where attname='show_online_status' and not attisdropped),'AUSENTE'),
         case when exists (select 1 from uatts where attname='show_online_status' and atttype='boolean' and not attisdropped) then 'PASS' else 'FAIL' end
  union all select 2,'2_LEGACY','2.6 allow_private_requests','boolean',
         coalesce((select atttype from uatts where attname='allow_private_requests' and not attisdropped),'AUSENTE'),
         case when exists (select 1 from uatts where attname='allow_private_requests' and atttype='boolean' and not attisdropped) then 'PASS' else 'FAIL' end
  union all select 2,'2_LEGACY','2.7 created_at','timestamp with time zone',
         coalesce((select atttype from uatts where attname='created_at' and not attisdropped),'AUSENTE'),
         case when exists (select 1 from uatts where attname='created_at' and atttype='timestamp with time zone' and not attisdropped) then 'PASS' else 'FAIL' end
  union all select 2,'2_LEGACY','2.8 updated_at','timestamp with time zone',
         coalesce((select atttype from uatts where attname='updated_at' and not attisdropped),'AUSENTE'),
         case when exists (select 1 from uatts where attname='updated_at' and atttype='timestamp with time zone' and not attisdropped) then 'PASS' else 'FAIL' end
  union all select 2,'2_LEGACY','2.9 PK','1',
         (select count(*)::text from pg_constraint
           where conrelid = (select oid from su) and contype = 'p'),
         case when exists (select 1 from pg_constraint
                            where conrelid = (select oid from su) and contype = 'p') then 'PASS' else 'FAIL' end
  union all select 2,'2_LEGACY','2.10 FK a auth.users','1',
         (select count(*)::text from pg_constraint
           where conrelid = (select oid from su) and contype = 'f'
             and confrelid = to_regclass('auth.users')),
         case when exists (select 1 from pg_constraint
                            where conrelid = (select oid from su) and contype = 'f'
                              and confrelid = to_regclass('auth.users')) then 'PASS' else 'FAIL' end
  union all select 2,'2_LEGACY','2.11 columnas dropeadas','0',
         (select count(*)::text from uatts where attisdropped),
         case when (select count(*) from uatts where attisdropped) = 0 then 'PASS' else 'FAIL' end
  union all select 2,'2_LEGACY','2.12 filas en user_preferences','(info)',
         (select count(*)::text from public.user_preferences),
         'INFO'

  -- ============================ 3 · GUARDA =================================
  union all select 3,'3_GUARD','3.1 notifications_writer_guard() existe','PRESENT',
         case when exists (select 1 from guard) then 'PRESENT' else 'ABSENT' end,
         case when exists (select 1 from guard) then 'PASS' else 'FAIL' end
  union all select 3,'3_GUARD','3.2 SECURITY INVOKER','f',
         coalesce((select prosecdef::text from guard),'AUSENTE'),
         case when (select prosecdef from guard) is false then 'PASS' else 'FAIL' end
  union all select 3,'3_GUARD','3.3 search_path fijado','search_path=pg_catalog, pg_temp',
         coalesce((select array_to_string(proconfig, ',') from guard),'NULL'),
         case when exists (select 1 from guard where proconfig @> array['search_path=pg_catalog, pg_temp']) then 'PASS' else 'FAIL' end
  union all select 3,'3_GUARD','3.4 ya NO lee la marca de sesión','sin current_setting(chactivo.notification_emit)',
         case when exists (select 1 from guard
                            where prosrc ~ 'current_setting\s*\(\s*''chactivo\.notification_emit''')
              then 'LO_LEE_TODAVIA' else 'NO_LA_LEE' end,
         case when exists (select 1 from guard)
               and not exists (select 1 from guard
                                where prosrc ~ 'current_setting\s*\(\s*''chactivo\.notification_emit''')
              then 'PASS' else 'FAIL' end
  union all select 3,'3_GUARD','3.5 decide por rol del owner','usa tg_relid + current_user',
         case when exists (select 1 from guard where prosrc like '%tg_relid%' and prosrc like '%current_user%')
              then 'tg_relid + current_user' else 'OTRA_FORMA' end,
         case when exists (select 1 from guard where prosrc like '%tg_relid%' and prosrc like '%current_user%') then 'PASS' else 'FAIL' end
  union all select 3,'3_GUARD','3.6 huella del cuerpo','7cc90a82…(LF) | f44931b5…(CRLF)',
         coalesce((select md5 from guard),'AUSENTE'),
         case when exists (select 1 from guard
                            where md5 in ('7cc90a82c845eb8d036d025a25b8f42a',
                                          'f44931b5a5e408f84426a61994a947bf'))
              then 'PASS' else 'FAIL' end
  union all select 3,'3_GUARD','3.7 trigger adjunto y habilitado','notifications_writer_guard @ notifications, O',
         (select t.tgname || ' @ ' || c.relname || ', ' || t.tgenabled::text
            from trgs t join pg_class c on c.oid = t.tgrelid
           where t.tgname = 'notifications_writer_guard' limit 1),
         case when exists (select 1 from trgs t
                            where t.tgname = 'notifications_writer_guard'
                              and t.tgenabled = 'O'
                              and t.tgrelid = (select oid from sn))
              then 'PASS' else 'FAIL' end

  -- ============================ 4 · ACL ====================================
  union all select 4,'4_ACL','4.1 authenticated INSERT','false',
         coalesce((select allowed::text from tpriv where rol='authenticated' and priv='INSERT'),'NO_MEDIBLE'),
         case when (select allowed from tpriv where rol='authenticated' and priv='INSERT') is false then 'PASS' else 'FAIL' end
  union all select 4,'4_ACL','4.2 authenticated UPDATE','false',
         coalesce((select allowed::text from tpriv where rol='authenticated' and priv='UPDATE'),'NO_MEDIBLE'),
         case when (select allowed from tpriv where rol='authenticated' and priv='UPDATE') is false then 'PASS' else 'FAIL' end
  union all select 4,'4_ACL','4.3 authenticated DELETE','false',
         coalesce((select allowed::text from tpriv where rol='authenticated' and priv='DELETE'),'NO_MEDIBLE'),
         case when (select allowed from tpriv where rol='authenticated' and priv='DELETE') is false then 'PASS' else 'FAIL' end
  union all select 4,'4_ACL','4.4 anon INSERT','false',
         coalesce((select allowed::text from tpriv where rol='anon' and priv='INSERT'),'NO_MEDIBLE'),
         case when (select allowed from tpriv where rol='anon' and priv='INSERT') is false then 'PASS' else 'FAIL' end
  union all select 4,'4_ACL','4.5 authenticated SELECT (sin cambios)','true',
         coalesce((select allowed::text from tpriv where rol='authenticated' and priv='SELECT'),'NO_MEDIBLE'),
         case when (select allowed from tpriv where rol='authenticated' and priv='SELECT') is true then 'PASS' else 'FAIL' end
  union all select 4,'4_ACL','4.6 sin policies de escritura','0',
         (select n::text from policies_bad),
         case when (select n from policies_bad) = 0 then 'PASS' else 'FAIL' end

  -- ============================ 5 · EMISOR =================================
  union all select 5,'5_EMITTER','5.1 notification_emit(10 args) existe','PRESENT',
         case when exists (select 1 from emit) then 'PRESENT' else 'ABSENT' end,
         case when exists (select 1 from emit) then 'PASS' else 'FAIL' end
  union all select 5,'5_EMITTER','5.2 emit NO ejecutable por authenticated','false',
         coalesce((select allowed::text from fpriv
                    where proname='notification_emit' and pronargs=10 and rol='authenticated'),'NO_MEDIBLE'),
         case when (select allowed from fpriv
                     where proname='notification_emit' and pronargs=10 and rol='authenticated') is false then 'PASS' else 'FAIL' end
  union all select 5,'5_EMITTER','5.3 emit ejecutable por service_role','true',
         coalesce((select allowed::text from fpriv
                    where proname='notification_emit' and pronargs=10 and rol='service_role'),'NO_MEDIBLE'),
         case when (select allowed from fpriv
                     where proname='notification_emit' and pronargs=10 and rol='service_role') is true then 'PASS' else 'FAIL' end
  union all select 5,'5_EMITTER','5.4 emit SECURITY DEFINER (intacto)','t',
         coalesce((select prosecdef::text from emit),'AUSENTE'),
         case when (select prosecdef from emit) is true then 'PASS' else 'FAIL' end
  union all select 5,'5_EMITTER','5.5 emit search_path (intacto)','public, pg_temp',
         coalesce((select array_to_string(proconfig, ',') from emit),'NULL'),
         case when exists (select 1 from emit where proconfig @> array['search_path=public, pg_temp']) then 'PASS' else 'FAIL' end
  union all select 5,'5_EMITTER','5.6 huella de emit','b2eab7e1…(LF) | a2b3c8b1…(CRLF)',
         coalesce((select md5 from emit),'AUSENTE'),
         case when exists (select 1 from emit
                            where md5 in ('b2eab7e10db02d38a9326282af48f722',
                                          'a2b3c8b145b7ee3054bb7dfc03664afc'))
              then 'PASS' else 'FAIL' end

  -- ============================ 6 · RPC LEGACY =============================
  union all select 6,'6_LEGACY_RPC','6.1 send_private_message(9)','presente · definer',
         coalesce((select idargs from rpc3 where proname='send_private_message'),'AUSENTE'),
         case when exists (select 1 from rpc3 where proname='send_private_message' and prosecdef) then 'PASS' else 'FAIL' end
  union all select 6,'6_LEGACY_RPC','6.2 send_private_request(2)','presente · definer',
         coalesce((select idargs from rpc3 where proname='send_private_request'),'AUSENTE'),
         case when exists (select 1 from rpc3 where proname='send_private_request' and prosecdef) then 'PASS' else 'FAIL' end
  union all select 6,'6_LEGACY_RPC','6.3 respond_private_request(2)','presente · definer',
         coalesce((select idargs from rpc3 where proname='respond_private_request'),'AUSENTE'),
         case when exists (select 1 from rpc3 where proname='respond_private_request' and prosecdef) then 'PASS' else 'FAIL' end
  union all select 6,'6_LEGACY_RPC','6.4 owner de los RPC = owner de la tabla','igual al owner de notifications',
         coalesce((select string_agg(proname || '→' || owner_name, ' | ' order by proname) from rpc3),'AUSENTE'),
         case when exists (select 1 from rpc3)
               and not exists (select 1 from rpc3, sn where rpc3.proowner <> sn.relowner)
              then 'PASS' else 'FAIL' end
  union all select 6,'6_LEGACY_RPC','6.5 EXECUTE de los RPC por rol (informativo)','sin baseline asumido',
         coalesce((select string_agg(proname || '(' || pronargs || ')/' || rol || '=' || allowed::text, ', ' order by proname, rol)
                     from fpriv
                    where (proname='send_private_message' and pronargs=9)
                       or (proname='send_private_request' and pronargs=2)
                       or (proname='respond_private_request' and pronargs=2)),'AUSENTE'),
         'INFO'
  union all select 6,'6_LEGACY_RPC','6.6 ninguno más escribe notifications para authenticated','subconjunto de los 3 RPC',
         coalesce((select string_agg(proname, ', ' order by proname) from writers_auth),'(ninguno)'),
         case when not exists (select 1 from writers_auth w
                                where w.proname not in ('respond_private_request','send_private_message','send_private_request'))
              then 'PASS' else 'FAIL' end

  -- ============================ 7 · NOTIFICATIONS ==========================
  union all select 7,'7_NOTIFICATIONS','7.1 columnas P0 presentes','0 ausentes',
         (select coalesce(string_agg(e.col, ', '), 'ninguna')
            from (values ('user_id'),('actor_id'),('type'),('title'),('message'),
                         ('resource_type'),('resource_id'),('is_read'),('read_at'),
                         ('category'),('intent'),('dedupe_key')) e(col)
           where not exists (select 1 from natts where attname = e.col and not attisdropped)),
         case when not exists (select 1 from (values ('user_id'),('actor_id'),('type'),('title'),('message'),
                                                       ('resource_type'),('resource_id'),('is_read'),('read_at'),
                                                       ('category'),('intent'),('dedupe_key')) e(col)
                                where not exists (select 1 from natts where attname = e.col and not attisdropped))
              then 'PASS' else 'FAIL' end
  union all select 7,'7_NOTIFICATIONS','7.2 índice único (dedupe_key,type,user_id)','presente',
         coalesce((select relname from nidx
                    where indisunique and cols = array['dedupe_key','type','user_id']),'AUSENTE'),
         case when exists (select 1 from nidx
                            where indisunique and cols = array['dedupe_key','type','user_id']) then 'PASS' else 'FAIL' end
  union all select 7,'7_NOTIFICATIONS','7.3 listeners/índice de no leídos (R6)','notifications_user_unread_p0_idx',
         coalesce((select relname from nidx where relname='notifications_user_unread_p0_idx'),'AUSENTE'),
         case when exists (select 1 from nidx where relname='notifications_user_unread_p0_idx') then 'PASS' else 'FAIL' end
  union all select 7,'7_NOTIFICATIONS','7.4 los 7 triggers habilitados','todos en O',
         (select coalesce(string_agg(falta, ' | '), 'todos OK') from trg_missing),
         case when not exists (select 1 from trg_missing) then 'PASS' else 'FAIL' end
  union all select 7,'7_NOTIFICATIONS','7.5 huella de preferences_get','0c312b6d… | e61974a4…',
         coalesce((select md5 from pget),'AUSENTE'),
         case when exists (select 1 from pget
                            where md5 in ('0c312b6d123f1e6937db8621986827a3',
                                          'e61974a42cb5eb25fc2f2cc474bfa4ec'))
              then 'PASS' else 'FAIL' end
  union all select 7,'7_NOTIFICATIONS','7.6 huella de preferences_update','485db81d… | a9971287…',
         coalesce((select md5 from pupd),'AUSENTE'),
         case when exists (select 1 from pupd
                            where md5 in ('485db81d0dfc6f9a41016233b26e7016',
                                          'a997128792fe636b7d3b5ff81d864ca7'))
              then 'PASS' else 'FAIL' end
  union all select 7,'7_NOTIFICATIONS','7.7 filas en notifications','(info)',
         (select count(*)::text from public.notifications),
         'INFO'
  union all select 7,'7_NOTIFICATIONS','7.8 RPC de lectura intactos','3 presentes, definer',
         (select coalesce(string_agg(proname, ', ' order by proname),'AUSENTE')
            from fns where proname like 'notifications_mark%' or proname='notifications_unread_count'),
         case when (select count(*) from fns
                     where (proname='notifications_mark_read' and pronargs=1)
                        or (proname='notifications_mark_all_read' and pronargs=0)
                        or (proname='notifications_unread_count' and pronargs=0)) = 3
               and (select count(*) from fns
                     where ((proname='notifications_mark_read' and pronargs=1)
                         or (proname='notifications_mark_all_read' and pronargs=0)
                         or (proname='notifications_unread_count' and pronargs=0))
                       and prosecdef) = 3
              then 'PASS' else 'FAIL' end

  -- ============================ 8 · R6 =====================================
  union all select 8,'8_R6_PREREQ','8.1 pre-requisitos de R6','0 fallos en este bloque',
         'ver filas 7.1/7.2/7.3/7.4/4.5/4.6',
         case when not exists (select 1 from trg_missing)
               and exists (select 1 from nidx where indisunique and cols = array['dedupe_key','type','user_id'])
               and exists (select 1 from nidx where relname='notifications_user_unread_p0_idx')
               and (select n from policies_bad) = 0
              then 'PASS' else 'FAIL' end
  union all select 8,'8_R6_PREREQ','8.2 R6 (complete YES / failures 0)','ejecutar aparte',
         'V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql',
         'INFO'
)

-- ---------------------------------------------------------------------
-- 0_INTEGRITY primero: si el `artifact_id` no coincide, el texto ejecutado
-- no era este artefacto y el resto de la salida no certifica nada.
-- ---------------------------------------------------------------------
select * from (
  select 0 as ord, '0_INTEGRITY'::text as bloque, 'artifact_id'::text as check_id,
         'V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_VERIFIER_R1'::text as esperado,
         'V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_VERIFIER_R1'::text as medido,
         'INFO'::text as estado
  union all select 0,'0_INTEGRITY','destino','PRODUCTION uvggszuvxdrdbaaedqyr', current_database(), 'INFO'
  union all select 0,'0_INTEGRITY','checks_esperados','51','51','INFO'
  union all select 0,'0_INTEGRITY','checks_emitidos','51',
         (select count(*)::text from check_rows),'INFO'
  union all select 0,'0_INTEGRITY','complete','YES',
         case when (select count(*) from check_rows) = 51 then 'YES' else 'NO' end,
         case when (select count(*) from check_rows) = 51 then 'PASS' else 'FAIL' end
  union all select * from check_rows
  union all select 99,'99_VERDICT','failures','0',
         (select (count(*) filter (where estado = 'FAIL'))::text from check_rows),
         case when (select count(*) filter (where estado = 'FAIL') from check_rows) = 0
              then 'PASS' else 'FAIL' end
  union all select 99,'99_VERDICT','veredicto',
         'V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_VERIFIED',
         case when (select count(*) filter (where estado = 'FAIL') from check_rows) = 0
              then 'V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_VERIFIED'
              else 'V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_FAILED_REVIEW_REQUIRED' end,
         'INFO'
) s
order by 1, 2, 3;

