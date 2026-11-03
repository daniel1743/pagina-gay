-- ============================================================================
-- V2_P0_C06_PRIVATE_REQUEST_NOTIFICATIONS_QA_R1.sql
-- Gate: V2_P0_C06_PRIVATE_REQUEST_NOTIFICATIONS_QA_R1
-- Destino único autorizado: QA canónico lbabocnkvdxjuddbaarn ("Chactivo QA temporal")
-- PROHIBIDO en Production uvggszuvxdrdbaaedqyr y en cualquier otro proyecto.
--
-- QUÉ FALTA (y qué NO se inventa)
--   El QA tiene el sustrato de notificaciones completo y funcionando: la tabla
--   public.notifications (18 columnas), public.notification_emit() con su
--   allowlist, la guarda de escritor y el productor de mensajes privados. Lo
--   único que le falta son los DOS productores de solicitudes:
--       notifications_produce_private_request()
--       notifications_produce_private_request_status()
--   Por eso hoy una solicitud produce 0 avisos (C06_BLOCKED_MISSING_PRODUCER).
--
--   Este fichero crea EXACTAMENTE esas dos piezas. No es una implementación
--   nueva: los cuerpos son los del paquete canónico
--   V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql §4d, que es también
--   lo que Production recibió en su COMMIT accidental del 2026-10-28, resueltos
--   sobre las columnas que el QA tiene de verdad (from_user_id, to_user_id,
--   status, conversation_id).
--
-- QUÉ HACE
--   1. Dos funciones de trigger SECURITY DEFINER.
--   2. Dos triggers sobre public.private_requests:
--        notifications_private_request_created  AFTER INSERT
--        notifications_private_request_status   AFTER UPDATE OF status
--   3. Revoca EXECUTE de las dos funciones a public/anon/authenticated
--      (son funciones de trigger: no deben ser invocables por RPC).
--   4. Postcondición que ABORTA y deshace si algo no quedó como debe.
--
-- QUÉ NO HACE
--   * NO crea, edita ni sustituye notification_emit(): se usa tal cual. El
--     preflight aborta si su firma o su allowlist no son los esperados.
--   * NO toca el productor de mensajes privados ni sus triggers.
--   * NO toca los productores de OPIN (no existen en el QA: no hay sustrato).
--   * NO toca requests_send / requests_respond / requests_cancel ni ningún
--     cuerpo de REQUESTS: los productores se adjuntan por trigger.
--   * NO toca datos de negocio.
--   * NO toca Production.
--
-- POR QUÉ ES SEGURO EN EL QA
--   * El QA no tiene los RPC legacy send_private_request/respond_private_request
--     (los que en Production insertan en notifications directamente). Aquí el
--     único emisor posible es el trigger → no hay doble aviso.
--     ⚠ En Production SÍ conviven ambos: NO promover esto allí sin resolver el
--     doble productor. Ver §4 del informe.
--   * Idempotencia por construcción:
--       - requests_send no inserta si ya hay una abierta → no hay trigger.
--       - notification_emit hace ON CONFLICT (user_id, type, dedupe_key) DO
--         NOTHING, con clave determinista por solicitud.
--       - accept repetido no actualiza (sale antes) y, aunque actualizara,
--         old.status IS DISTINCT FROM new.status lo frena.
--   * Lo que NO emite, y por qué (contrato, no olvido):
--       reject   → el productor canónico no emite en P0 (decisión OD-4 abierta)
--       cancel   → no hay evento definido para cancelación en la matriz V2
--       blocked  → la invalidación NO escribe status, así que el trigger
--                  AFTER UPDATE OF status ni siquiera se dispara; además
--                  notification_emit suprime cualquier aviso entre bloqueados
--
-- ESTRUCTURA
--   CERRADURA  confirma el destino (GUC + huella del QA)
--   BLOQUE A   preflight READ ONLY: aborta si el sustrato no es el esperado
--   BLOQUE B   crea funciones + triggers + postcondición
--   BLOQUE C   medición final READ ONLY
--
-- ESTADO: ENTREGADO PARA EJECUCIÓN MANUAL DEL OWNER. NO EJECUTADO CONTRA QA.
-- Validado en un PostgreSQL 17.11 local desechable (§5 del informe).
-- ============================================================================


-- ============================================================================
-- CERRADURA DE DESTINO (mismo batch, obligatorio)
-- ============================================================================
set p0.confirm_target = 'lbabocnkvdxjuddbaarn';

do $$
begin
  if current_setting('p0.confirm_target', true) is distinct from 'lbabocnkvdxjuddbaarn' then
    raise exception 'P0_C06_ABORT[interlock]: declara el destino con  set p0.confirm_target = ''lbabocnkvdxjuddbaarn'';';
  end if;

  if not exists (select 1 from storage.buckets where name = 'profile-original') then
    raise exception 'P0_C06_ABORT[no es el QA canónico]: falta el bucket profile-original. Detente: NO ejecutes esto aquí.';
  end if;

  raise notice 'P0_C06_INTERLOCK_OK: destino confirmado lbabocnkvdxjuddbaarn (QA)';
end $$;


-- ============================================================================
-- BLOQUE A — PREFLIGHT READ ONLY
--   No escribe nada. Aborta nombrando la comprobación que falla.
-- ============================================================================
do $pre$
declare
  v_src      text;
  v_def      boolean;
  v_missing  text[] := array[]::text[];
  v_con      text;
begin
  -- A0. La tabla y el emisor existen y el emisor es SECURITY DEFINER.
  if to_regclass('public.notifications') is null then
    raise exception 'P0_C06_ABORT[preflight]: public.notifications no existe. Este no es el QA normalizado.';
  end if;

  if to_regprocedure('public.notification_emit(uuid, uuid, text, text, text, text, jsonb, text, uuid, text)') is null then
    raise exception 'P0_C06_ABORT[preflight]: notification_emit() con la firma canónica de 10 argumentos no existe. NO se crea: se detiene.';
  end if;

  select p.prosecdef, p.prosrc into strict v_def, v_src
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'notification_emit';

  if not v_def then
    raise exception 'P0_C06_ABORT[preflight]: notification_emit() no es SECURITY DEFINER.';
  end if;

  -- A1. El allowlist del emisor admite los dos eventos. Sin esto, el trigger
  --     lanzaría NOTIFICATION_EVENT_NOT_ALLOWED y ROMPERÍA requests_send.
  if position('private_request_received' in v_src) = 0 then
    raise exception 'P0_C06_ABORT[preflight]: el allowlist de notification_emit() no admite private_request_received.';
  end if;
  if position('private_request_accepted' in v_src) = 0 then
    raise exception 'P0_C06_ABORT[preflight]: el allowlist de notification_emit() no admite private_request_accepted.';
  end if;

  -- A2. Columnas que los cuerpos necesitan.
  select array_agg(c) into v_missing
    from unnest(array['id','from_user_id','to_user_id','status','conversation_id']) c
   where not exists (select 1 from information_schema.columns ic
                      where ic.table_schema = 'public' and ic.table_name = 'private_requests'
                        and ic.column_name = c);
  if v_missing is not null and cardinality(v_missing) > 0 then
    raise exception 'P0_C06_ABORT[preflight]: private_requests sin columnas: %', array_to_string(v_missing, ', ');
  end if;

  -- A3. La capacidad no está ya puesta. Si lo está, NO se sobrescribe a ciegas:
  --     puede ser otra implementación y este script no debe pisarla.
  if to_regprocedure('public.notifications_produce_private_request()') is not null
     or to_regprocedure('public.notifications_produce_private_request_status()') is not null then
    raise exception 'P0_C06_ABORT[ya existe]: alguna de las dos funciones ya está creada. No se sobrescribe. Revisa pg_get_functiondef() antes de decidir.';
  end if;

  -- A4. Ningún CHECK sobre notifications puede rechazar el tipo nuevo.
  --     Sólo mira la PALABRA `type` (\y), no `resource_type` ni `entity_type`:
  --     un CHECK sobre resource_type no afecta a los avisos de solicitud.
  for v_con in
    select pg_get_constraintdef(k.oid)
      from pg_constraint k
     where k.conrelid = 'public.notifications'::regclass
       and k.contype = 'c'
  loop
    if v_con ~ '\ytype\y' and position('private_request_received' in v_con) = 0 then
      raise exception 'P0_C06_ABORT[preflight]: CHECK sobre notifications que puede rechazar el tipo nuevo: %', v_con;
    end if;
  end loop;

  -- A5. Quién es el emisor real de avisos de mensajes (contexto, no bloqueo).
  if to_regprocedure('public.notifications_produce_private_message()') is null then
    raise notice 'P0_C06_NOTICE: el productor de mensajes privados no existe; no se toca, pero la regresión 1:1 no será observable.';
  end if;

  raise notice 'P0_C06_PREFLIGHT_OK: emisor canónico, allowlist admite los dos eventos, columnas presentes, sin productores previos.';
end
$pre$;


-- ============================================================================
-- BLOQUE B — CREAR LA CAPACIDAD FALTANTE
-- ============================================================================
begin;

-- B1. Solicitud recibida — 1 aviso al DESTINATARIO, cuerpo genérico
--     (nunca el mensaje del cliente), dedupe determinista por solicitud.
create or replace function public.notifications_produce_private_request()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  if new.from_user_id is null or new.to_user_id is null then
    return new;
  end if;
  perform public.notification_emit(
    p_user_id       := new.to_user_id,
    p_actor_id      := new.from_user_id,
    p_event         := 'private_request_received',
    p_category      := 'private_requests',
    p_title         := 'Nueva invitación a privado',
    p_body          := 'Alguien quiere conversar contigo en privado.',
    p_intent        := jsonb_build_object('kind','request','requestId', new.id),
    p_resource_type := 'private_request',
    p_resource_id   := new.id,
    p_dedupe_key    := 'private_request:' || new.id::text);
  return new;
end
$fn$;

-- B2. Cambio de estado — sólo la ACEPTACIÓN emite, y sólo al SOLICITANTE.
--     reject/cancel no emiten (contrato V2; ver cabecera).
create or replace function public.notifications_produce_private_request_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  if new.status = 'accepted' and old.status is distinct from new.status then
    perform public.notification_emit(
      p_user_id       := new.from_user_id,
      p_actor_id      := new.to_user_id,
      p_event         := 'private_request_accepted',
      p_category      := 'private_requests',
      p_title         := 'Invitación aceptada',
      p_body          := 'Tu invitación a privado fue aceptada.',
      p_intent        := case
                           when new.conversation_id is not null
                             then jsonb_build_object('kind','conversation','conversationId', new.conversation_id)
                           else jsonb_build_object('kind','request','requestId', new.id)
                         end,
      p_resource_type := 'private_request',
      p_resource_id   := new.id,
      p_dedupe_key    := 'private_request_accepted:' || new.id::text);
  end if;
  return new;
end
$fn$;

-- B3. Son funciones de trigger: no deben ser invocables por RPC.
revoke all on function public.notifications_produce_private_request()        from public, anon, authenticated;
revoke all on function public.notifications_produce_private_request_status() from public, anon, authenticated;

-- B4. Triggers.
drop trigger if exists notifications_private_request_created on public.private_requests;
create trigger notifications_private_request_created
after insert on public.private_requests
for each row execute function public.notifications_produce_private_request();

drop trigger if exists notifications_private_request_status on public.private_requests;
create trigger notifications_private_request_status
after update of status on public.private_requests
for each row execute function public.notifications_produce_private_request_status();

-- B5. Postcondición: si algo no quedó bien, se deshace todo.
do $post$
declare
  v_n int;
begin
  select count(*) into v_n
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.proname in ('notifications_produce_private_request','notifications_produce_private_request_status')
     and p.prosecdef;
  if v_n <> 2 then
    raise exception 'P0_C06_ABORT[postcondición]: se esperaban 2 funciones SECURITY DEFINER, hay %', v_n;
  end if;

  select count(*) into v_n
    from pg_trigger t
   where t.tgrelid = 'public.private_requests'::regclass
     and not t.tgisinternal
     and t.tgname in ('notifications_private_request_created','notifications_private_request_status')
     and t.tgenabled = 'O';
  if v_n <> 2 then
    raise exception 'P0_C06_ABORT[postcondición]: se esperaban 2 triggers habilitados, hay %', v_n;
  end if;

  raise notice 'P0_C06_POSTCONDITION_OK: 2 funciones SECURITY DEFINER + 2 triggers habilitados';
end
$post$;

commit;


-- ============================================================================
-- BLOQUE C — MEDICIÓN FINAL (READ ONLY). Pega la salida en el informe.
-- ============================================================================
select t.tgname as trigger_name, p.proname as function_name, p.prosecdef as security_definer
  from pg_trigger t
  join pg_proc p on p.oid = t.tgfoid
 where t.tgrelid = 'public.private_requests'::regclass
   and not t.tgisinternal
 order by t.tgname;

select coalesce(type, '(null)') as notification_type, count(*) as total
  from public.notifications
 group by 1
 order by 2 desc;

-- INVARIANTE que debe seguir siendo 0 en cualquier momento previo a un envío:
select count(*) as private_request_notifications
  from public.notifications
 where type in ('private_request_received','private_request_accepted');
