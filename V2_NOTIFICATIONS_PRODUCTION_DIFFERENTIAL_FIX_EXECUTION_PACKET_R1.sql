-- =====================================================================
-- V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1.sql
--
-- Clasificación: PRODUCTION_CANDIDATE / OWNER_RUN_ONLY / NOT_AUTHORIZED_FOR_EXECUTION
-- Proyecto destino: PRODUCTION  uvggszuvxdrdbaaedqyr
-- Gate:   V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1
-- Modo:   PRODUCTION_MUTATION_PACKET_PREPARATION / DO_NOT_EXECUTE
--
-- ESTE ARCHIVO NO SE EJECUTA EN ESTE GATE.
-- No usar Supabase CLI · no `db push` · no `migration up` · no `link`.
-- Se ejecuta SÓLO el owner, pegándolo en el SQL Editor de Production, y sólo
-- después de autorizarlo de forma explícita.
--
-- QUÉ HACE (dos mutaciones, nada más)
--   1. public.user_preferences  +  columna `preferences jsonb not null default '{}'::jsonb`
--   2. public.notifications_writer_guard()  →  SECURITY INVOKER, decisión por rol del owner
--
-- QUÉ NO HACE
--   No crea ni borra tablas. No renombra. No recrea. No copia nada de QA.
--   No toca las 8 columnas legacy de user_preferences. No migra la FK.
--   No toca notification_emit, ni los productores, ni los RPC legacy, ni
--   notifications_mark_read / _all_read / _unread_count.
--   No toca columnas ni índice de notifications (ya están todas: B-05 fue un
--   falso positivo por inventario obsoleto).
--   No toca ACL ni policies: ni UPDATE, ni DELETE, ni INSERT para cliente.
--
-- IDEMPOTENCIA
--   Este paquete NO es «re-ejecutable sin pensar»: si `preferences` ya existe o
--   si la guarda ya no es SECURITY DEFINER, ABORTA. Eso es deliberado: significa
--   que ya se aplicó (o que alguien cambió el estado). En ese caso se ejecuta el
--   verificador, no el paquete.
--
-- TRANSACCIÓN
--   Todo va dentro de `begin; … commit;`. Cualquier `raise` deja la transacción
--   abortada y NO persiste nada. No hay estado parcial posible.
-- =====================================================================

begin;

-- No colgarse esperando un lock, y no quedarse eternamente.
set local lock_timeout = '5s';
set local statement_timeout = '120s';

-- =====================================================================
-- 0. PRECONDICIONES  —  ABORTAR ANTES DE MUTAR
--    Cada comprobación verifica FORMA, no sólo nombre, cuando se puede.
-- =====================================================================
do $pre$
declare
  v_owner       text;
  v_missing     text[];
  v_badtype     text[];
  v_emit_md5    text;
  v_get_md5     text;
  v_upd_md5     text;
  v_guard_md5   text;
  v_guard_secdef boolean;
  v_guard_cfg   text[];
  v_writers     text[];
  v_spoofers    text[];
  v_badowner    text[];
  v_emit_oid    oid := to_regprocedure('public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text)');
begin
  -- ---------------------------------------------------------------- PRE-01
  -- Objetos base presentes. `to_regclass` nunca lanza 42P01.
  if to_regclass('public.user_preferences') is null then
    raise exception 'ABORT[PRE-01] public.user_preferences no existe en este proyecto';
  end if;
  if to_regclass('public.notifications') is null then
    raise exception 'ABORT[PRE-02] public.notifications no existe en este proyecto';
  end if;
  if to_regclass('auth.users') is null then
    raise exception 'ABORT[PRE-03] auth.users no existe: no parece un proyecto Supabase de este dominio';
  end if;

  -- ---------------------------------------------------------------- PRE-04
  -- `preferences` NO debe existir. Doble función: idempotencia y discriminador
  -- de destino (en QA la columna SÍ existe, porque allí se creó el sustrato).
  if exists (select 1
               from pg_attribute a
              where a.attrelid = 'public.user_preferences'::regclass
                and a.attname  = 'preferences'
                and a.attnum > 0
                and not a.attisdropped) then
    raise exception 'ABORT[PRE-04] user_preferences.preferences YA existe. El paquete ya se aplicó o este no es el proyecto previsto. Ejecuta el VERIFICADOR, no el paquete.';
  end if;

  -- ---------------------------------------------------------------- PRE-05
  -- Las 8 columnas legacy, por tipo exacto. No basta con el nombre.
  select array_agg(e.col || ' (' || coalesce(a.typ, 'AUSENTE') || ')')
    into v_badtype
    from (values ('user_id','uuid'),
                 ('theme','text'),
                 ('language','text'),
                 ('hidden_from_discovery','boolean'),
                 ('show_online_status','boolean'),
                 ('allow_private_requests','boolean'),
                 ('created_at','timestamp with time zone'),
                 ('updated_at','timestamp with time zone')
         ) e(col, want)
    left join (select a.attname as col, format_type(a.atttypid, a.atttypmod) as typ
                 from pg_attribute a
                where a.attrelid = 'public.user_preferences'::regclass
                  and a.attnum > 0
                  and not a.attisdropped) a on a.col = e.col
   where a.typ is distinct from e.want;
  if v_badtype is not null then
    raise exception 'ABORT[PRE-05] las 8 columnas legacy de user_preferences no están en la forma medida: %', array_to_string(v_badtype, ', ');
  end if;

  -- ---------------------------------------------------------------- PRE-06
  -- PK y FK a auth.users siguen donde estaban (no se migra ni se sustituye nada).
  if not exists (select 1 from pg_constraint
                  where conrelid = 'public.user_preferences'::regclass and contype = 'p') then
    raise exception 'ABORT[PRE-06] user_preferences perdió su PRIMARY KEY';
  end if;
  if not exists (select 1 from pg_constraint
                  where conrelid = 'public.user_preferences'::regclass
                    and contype = 'f'
                    and confrelid = 'auth.users'::regclass) then
    raise exception 'ABORT[PRE-06] user_preferences perdió su FK a auth.users';
  end if;

  -- ---------------------------------------------------------------- PRE-07
  -- Las columnas que los cuerpos canónicos necesitan en notifications (medidas
  -- presentes por el owner). No se añade ninguna: si falta alguna, ABORTA.
  select array_agg(e.col)
    into v_missing
    from (values ('user_id'),('actor_id'),('type'),('title'),('message'),
                 ('resource_type'),('resource_id'),('is_read'),('read_at'),
                 ('category'),('intent'),('dedupe_key'),
                 ('read'),('notification_type'),('body'),('created_at')
         ) e(col)
   where not exists (select 1 from pg_attribute a
                      where a.attrelid = 'public.notifications'::regclass
                        and a.attname = e.col
                        and a.attnum > 0
                        and not a.attisdropped);
  if v_missing is not null then
    raise exception 'ABORT[PRE-07] faltan columnas en notifications que la medición dio por presentes: %', array_to_string(v_missing, ', ');
  end if;

  -- ---------------------------------------------------------------- PRE-08
  -- El índice único del ON CONFLICT del emisor: por FORMA (columnas exactas),
  -- no por nombre.
  if not exists (
       select 1
         from pg_index i
        where i.indrelid = 'public.notifications'::regclass
          and i.indisunique
          and (select array_agg(a.attname::text order by a.attname)
                 from unnest(i.indkey::int[]) k
                 join pg_attribute a on a.attrelid = i.indrelid and a.attnum = k
              ) = array['dedupe_key','type','user_id']
     ) then
    raise exception 'ABORT[PRE-08] no hay índice único (dedupe_key,type,user_id) en notifications: el ON CONFLICT del emisor fallaría';
  end if;

  -- ---------------------------------------------------------------- PRE-09
  -- Los 7 triggers presentes Y habilitados (`tgenabled = 'O'`). Existencia no
  -- basta: es exactamente el punto que R6 no cubre.
  select array_agg(e.tgname || ' @ ' || e.tbl)
    into v_missing
    from (values ('notifications_read_state','notifications'),
                 ('notifications_writer_guard','notifications'),
                 ('notifications_private_request_created','private_requests'),
                 ('notifications_private_request_status','private_requests'),
                 ('notifications_private_message','private_messages'),
                 ('notifications_opin_comment','opin_comments'),
                 ('notifications_opin_reaction','opin_reactions')
         ) e(tgname, tbl)
   where not exists (select 1 from pg_trigger t
                      where t.tgname = e.tgname
                        and t.tgrelid = to_regclass('public.' || e.tbl)
                        and not t.tgisinternal
                        and t.tgenabled = 'O');
  if v_missing is not null then
    raise exception 'ABORT[PRE-09] triggers esperados ausentes o NO habilitados: %', array_to_string(v_missing, ', ');
  end if;

  -- ---------------------------------------------------------------- PRE-10
  -- Cuerpo del emisor: huella canónica. Se aceptan las DOS variantes legítimas
  -- (LF y CRLF), porque el transporte del fichero decide cuál. La medición del
  -- owner dio CRLF.
  select md5(p.prosrc) into v_emit_md5
    from pg_proc p where p.oid = v_emit_oid;
  if v_emit_md5 is null then
    raise exception 'ABORT[PRE-10] notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text) no existe con esa firma';
  end if;
  if v_emit_md5 not in ('b2eab7e10db02d38a9326282af48f722',   -- LF
                        'a2b3c8b145b7ee3054bb7dfc03664afc')   -- CRLF
  then
    raise exception 'ABORT[PRE-10] el cuerpo de notification_emit NO es el canónico (md5=%). No se continúa sobre un cuerpo no certificado.', v_emit_md5;
  end if;

  select md5(p.prosrc) into v_get_md5
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'notification_preferences_get' and p.pronargs = 0;
  if v_get_md5 is null or v_get_md5 not in ('0c312b6d123f1e6937db8621986827a3','e61974a42cb5eb25fc2f2cc474bfa4ec') then
    raise exception 'ABORT[PRE-11] notification_preferences_get ausente o no canónico (md5=%)', coalesce(v_get_md5,'NULL');
  end if;

  select md5(p.prosrc) into v_upd_md5
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'notification_preferences_update' and p.pronargs = 1;
  if v_upd_md5 is null or v_upd_md5 not in ('485db81d0dfc6f9a41016233b26e7016','a997128792fe636b7d3b5ff81d864ca7') then
    raise exception 'ABORT[PRE-12] notification_preferences_update ausente o no canónico (md5=%)', coalesce(v_upd_md5,'NULL');
  end if;

  -- ---------------------------------------------------------------- PRE-13
  -- La guarda debe seguir en su forma PRE-fix (SECURITY DEFINER + GUC). Si ya
  -- es INVOKER, el paquete está aplicado; si el cuerpo no es el canónico,
  -- alguien la tocó y no se pisa a ciegas.
  select md5(p.prosrc), p.prosecdef, p.proconfig
    into v_guard_md5, v_guard_secdef, v_guard_cfg
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'notifications_writer_guard' and p.pronargs = 0;
  if v_guard_md5 is null then
    raise exception 'ABORT[PRE-13] notifications_writer_guard() no existe';
  end if;
  if not v_guard_secdef then
    raise exception 'ABORT[PRE-13] notifications_writer_guard YA es SECURITY INVOKER: el paquete parece aplicado. Ejecuta el VERIFICADOR.';
  end if;
  if v_guard_md5 not in ('abea868a467c54ea4d8deb55e7c22f75',   -- LF
                         '7cb96f242592ed2eb32fc1ba1eba2e61')   -- CRLF
  then
    raise exception 'ABORT[PRE-13] el cuerpo de la guarda NO es el canónico pre-fix (md5=%). Revisar antes de reemplazar.', v_guard_md5;
  end if;

  -- ---------------------------------------------------------------- PRE-14
  -- El owner de la tabla y los owners de TODO lo que escribe en notifications
  -- deben coincidir. Es la premisa del diseño: la guarda autoriza por
  -- `current_user = owner de la tabla`.
  select pg_get_userbyid(c.relowner) into v_owner
    from pg_class c where c.oid = 'public.notifications'::regclass;

  select array_agg(p.proname || ' (owner ' || pg_get_userbyid(p.proowner) || ')')
    into v_badowner
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('notification_emit','send_private_message','send_private_request','respond_private_request')
     and p.prosecdef
     and pg_get_userbyid(p.proowner) <> v_owner;
  if v_badowner is not null then
    raise exception 'ABORT[PRE-14] hay funciones de escritura cuyo owner NO es el owner de la tabla (%): %. La guarda las bloquearía.', v_owner, array_to_string(v_badowner, ', ');
  end if;

  -- ---------------------------------------------------------------- PRE-15
  -- INVARIANTE DE D-31: que ninguna función ejecutable por `authenticated`
  -- escriba en notifications SALVO los 3 RPC legacy conocidos.
  --   Se comprueba en la dirección segura: SUBCONJUNTO. Si los 3 RPC no
  --   resultan ejecutables hoy, la guarda sigue siendo correcta (no pierde
  --   nada); si aparece una CUARTA que escribe, el diseño deja de ser el
  --   medido y se ABORTA. Exigir igualdad estricta abortaría el paquete por un
  --   grant que no se ha medido, y eso no protege nada.
  select array_agg(p.proname order by p.proname) into v_writers
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.prosecdef
     and p.prosrc ~* 'insert\s+into\s+public\.notifications'
     and has_function_privilege('authenticated', p.oid, 'EXECUTE');
  if v_writers is not null
     and not (v_writers <@ array['respond_private_request','send_private_message','send_private_request']) then
    raise exception 'ABORT[PRE-15] hay funciones ejecutables por authenticated que escriben en notifications y NO son los 3 RPC legacy medidos: %. Revisar antes de cambiar la guarda.',
      array_to_string(v_writers, ', ');
  end if;

  -- ---------------------------------------------------------------- PRE-16
  -- La marca `chactivo.notification_emit` NO debe ser alcanzable desde ninguna
  -- función ejecutable por `authenticated`. Si lo fuera, sería spoofeable por
  -- RPC y la guarda antigua (que confiaba en ella) habría sido un bypass.
  select array_agg(p.proname order by p.proname) into v_spoofers
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.prosrc ~ 'chactivo\.notification_emit'
     and p.proname <> 'notification_emit'
     and p.proname <> 'notifications_writer_guard'
     and has_function_privilege('authenticated', p.oid, 'EXECUTE');
  if v_spoofers is not null then
    raise exception 'ABORT[PRE-16] estas funciones ejecutables por authenticated ponen la marca de emisión: %', array_to_string(v_spoofers, ', ');
  end if;

  -- ---------------------------------------------------------------- PRE-17
  -- El emisor NO puede ser ejecutable por cliente (medido así). Si lo fuera,
  -- cualquier usuario podría emitir notificaciones a cualquier otro.
  if to_regprocedure('public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text)') is not null
     and has_function_privilege('authenticated',
           'public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text)','EXECUTE') then
    raise exception 'ABORT[PRE-17] authenticated PUEDE ejecutar notification_emit: el diseño no es seguro tal cual';
  end if;

  -- ---------------------------------------------------------------- PRE-18
  -- Ningún rol de cliente es miembro del owner: sin pertenencia, `current_user`
  -- no se puede convertir en el owner, y por tanto la guarda no es falsificable.
  select array_agg(r.rolname)
    into v_missing
    from pg_auth_members m
    join pg_roles r on r.oid = m.member
    join pg_roles o on o.oid = m.roleid
   where r.rolname in ('authenticated','anon')
     and o.rolname = v_owner;
  if v_missing is not null then
    raise exception 'ABORT[PRE-18] estos roles de cliente son miembros del owner (%): %', v_owner, array_to_string(v_missing, ', ');
  end if;

  -- ---------------------------------------------------------------- PRE-19
  -- Ningún rol de cliente puede escribir directo en notifications. El paquete
  -- NO toca ACL; sólo verifica que el invariante que D-31 exige ya se cumple.
  if has_table_privilege('authenticated','public.notifications','INSERT') then
    raise exception 'ABORT[PRE-19] authenticated YA tiene INSERT sobre notifications. El paquete no concede ni revoca ACL: decidir en un gate aparte antes de seguir.';
  end if;
  if has_table_privilege('anon','public.notifications','INSERT') then
    raise exception 'ABORT[PRE-19] anon YA tiene INSERT sobre notifications. Decidir en un gate aparte antes de seguir.';
  end if;

  raise notice 'PRE: 19 comprobaciones superadas. owner=%, emit md5=%, guard md5=%, escritores-auth=%, marcas-spoofeables=%',
    v_owner, v_emit_md5, v_guard_md5,
    coalesce(array_to_string(v_writers, ','), '(ninguno)'), coalesce(array_to_string(v_spoofers, ','), '(ninguno)');
end
$pre$;

-- =====================================================================
-- PIEZA 1 · user_preferences.preferences
--   Aditiva. En PostgreSQL 11+ `ADD COLUMN … NOT NULL DEFAULT <constante>` es
--   SÓLO metadatos: no reescribe la tabla, no materializa filas, no hace
--   backfill. Seguro con 0 filas y con N filas, incluso si aparece una fila
--   entre el preflight y esta ejecución (se leería con el default).
-- =====================================================================
alter table public.user_preferences
  add column preferences jsonb not null default '{}'::jsonb;

comment on column public.user_preferences.preferences is
  'Puente transitorio de compatibilidad (D-32). No es la representación final de V2: el contrato V2 define columnas explícitas.';

-- =====================================================================
-- PIEZA 2 · writer guard
--
--   ANTES: SECURITY DEFINER + confiar en current_setting('chactivo.notification_emit').
--          Dentro de una función SECURITY DEFINER, current_user es SIEMPRE el
--          definer, así que la guarda no podía distinguir cliente de servidor y
--          se veía obligada a usar la marca. Y la marca no la ponen los 3 RPC
--          legacy ⇒ los bloqueaba a todos (D-31, medido).
--
--   AHORA: SECURITY INVOKER. Sin SECURITY DEFINER propio, `current_user` es el
--          rol real de la sentencia:
--            · cliente PostgREST            → authenticated  → BLOQUEADO
--            · dentro de un RPC SECURITY DEFINER del owner → owner → PERMITIDO
--          Medido en PostgreSQL 17.11: cliente -> app_client; RPC definer ->
--          postgres. No es una suposición.
--
--   La marca deja de ser autoridad. Se sigue poniendo (no se toca el emisor),
--   pero la guarda YA NO LA LEE: un valor que el cliente pudiera establecer no
--   autoriza nada.
-- =====================================================================
create or replace function public.notifications_writer_guard()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, pg_temp
as $fn$
declare
  v_table_owner text;
begin
  -- `tg_relid` es el OID de la tabla que disparó el trigger: no hay resolución
  -- de nombres, ni `search_path` de por medio, ni forma de apuntar a otra tabla.
  select pg_catalog.pg_get_userbyid(c.relowner)
    into v_table_owner
    from pg_catalog.pg_class c
   where c.oid = tg_relid;

  -- Señal única y no falsificable: para llegar aquí con current_user = owner hay
  -- que estar DENTRO de una función SECURITY DEFINER de ese owner. Un cliente no
  -- puede `set role` al owner: no es miembro (PRE-18 lo verifica).
  if v_table_owner is null or current_user is distinct from v_table_owner then
    raise exception 'NOTIFICATION_WRITER_FORBIDDEN'
      using
        errcode = '42501',
        hint = 'public.notifications sólo se escribe desde funciones SECURITY DEFINER del owner (notification_emit y los RPC de servidor). No se admite escritura directa de cliente.';
  end if;

  return new;
end
$fn$;

comment on function public.notifications_writer_guard() is
  'FAIL CLOSED. SECURITY INVOKER: autoriza sólo si current_user es el owner de la tabla, es decir sólo desde funciones SECURITY DEFINER del owner. No consulta ninguna marca de sesión.';

-- =====================================================================
-- 1. POST-CONDICIONES DENTRO DE LA MISMA TRANSACCIÓN
--    Si algo no quedó como debía, ROLLBACK: no se confirma nada.
-- =====================================================================
do $post$
declare
  v_typ       text;
  v_notnull   boolean;
  v_def       text;
  v_secdef    boolean;
  v_cfg       text[];
  v_md5       text;
  v_missing   text[];
begin
  -- POST-01 · la columna, por forma
  select format_type(a.atttypid, a.atttypmod), a.attnotnull,
         pg_get_expr(d.adbin, d.adrelid)
    into v_typ, v_notnull, v_def
    from pg_attribute a
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
   where a.attrelid = 'public.user_preferences'::regclass
     and a.attname = 'preferences'
     and a.attnum > 0
     and not a.attisdropped;
  if v_typ is distinct from 'jsonb' then
    raise exception 'ROLLBACK[POST-01] preferences no quedó como jsonb (tipo=%)', coalesce(v_typ,'AUSENTE');
  end if;
  if v_notnull is not true then
    raise exception 'ROLLBACK[POST-01] preferences quedó nullable';
  end if;
  if v_def is distinct from '''{}''::jsonb' then
    raise exception 'ROLLBACK[POST-01] el default de preferences no es {''{}''::jsonb} sino %', coalesce(v_def,'NULL');
  end if;

  -- POST-02 · las 8 columnas legacy siguen, con su tipo
  select array_agg(e.col)
    into v_missing
    from (values ('user_id'),('theme'),('language'),('hidden_from_discovery'),
                 ('show_online_status'),('allow_private_requests'),('created_at'),('updated_at')
         ) e(col)
   where not exists (select 1 from pg_attribute a
                      where a.attrelid = 'public.user_preferences'::regclass
                        and a.attname = e.col and a.attnum > 0 and not a.attisdropped);
  if v_missing is not null then
    raise exception 'ROLLBACK[POST-02] desaparecieron columnas legacy: %', array_to_string(v_missing, ', ');
  end if;

  -- POST-03 · la guarda quedó INVOKER, con search_path fijo, y sin leer la marca
  select p.prosecdef, p.proconfig, md5(p.prosrc)
    into v_secdef, v_cfg, v_md5
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'notifications_writer_guard' and p.pronargs = 0;
  if v_secdef is not false then
    raise exception 'ROLLBACK[POST-03] la guarda NO quedó SECURITY INVOKER';
  end if;
  if v_cfg is null or not ('search_path=pg_catalog, pg_temp' = any(v_cfg)) then
    raise exception 'ROLLBACK[POST-03] la guarda no quedó con search_path fijo: %', coalesce(array_to_string(v_cfg, ','),'NULL');
  end if;
  if (select p.prosrc from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
       where n.nspname='public' and p.proname='notifications_writer_guard' and p.pronargs=0)
     ~ 'current_setting\s*\(\s*''chactivo\.notification_emit''' then
    raise exception 'ROLLBACK[POST-03] la guarda sigue leyendo la marca de sesión';
  end if;

  -- POST-04 · los 7 triggers siguen habilitados (no se tocó ninguno)
  select array_agg(e.tgname)
    into v_missing
    from (values ('notifications_read_state','notifications'),
                 ('notifications_writer_guard','notifications'),
                 ('notifications_private_request_created','private_requests'),
                 ('notifications_private_request_status','private_requests'),
                 ('notifications_private_message','private_messages'),
                 ('notifications_opin_comment','opin_comments'),
                 ('notifications_opin_reaction','opin_reactions')
         ) e(tgname, tbl)
   where not exists (select 1 from pg_trigger t
                      where t.tgname = e.tgname
                        and t.tgrelid = to_regclass('public.' || e.tbl)
                        and not t.tgisinternal
                        and t.tgenabled = 'O');
  if v_missing is not null then
    raise exception 'ROLLBACK[POST-04] triggers alterados: %', array_to_string(v_missing, ', ');
  end if;

  -- POST-05 · el cliente sigue sin poder insertar
  if has_table_privilege('authenticated','public.notifications','INSERT')
     or has_table_privilege('anon','public.notifications','INSERT') then
    raise exception 'ROLLBACK[POST-05] el cliente tiene INSERT sobre notifications';
  end if;

  raise notice 'POST: OK. guard md5=% (variantes canónicas documentadas en el verificador)', v_md5;
end
$post$;

commit;

-- =====================================================================
-- Después de COMMIT: ejecutar V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_VERIFIER_R1.sql
-- Los RPC legacy NO se prueban ejecutándolos (prohibido en este gate).
-- =====================================================================
