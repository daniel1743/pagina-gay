-- =====================================================================
-- CHACTIVO V2 · NOTIFICACIONES · RECONCILIACIÓN DE QA TRAS EL ACCIDENTE
-- Gate:      V2_NOTIFICATIONS_QA_RECONCILIATION_AFTER_PROD_ACCIDENT_R1
-- Modo:      READ_ONLY_ANALYSIS + QA_SQL_PREP_ONLY
-- Destino:   QA  lbabocnkvdxjuddbaarn      ·   NO PRODUCTION
-- ARTIFACT_ID = V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1_6E2B4F71
--
-- POR QUÉ EXISTE
--   El paquete canónico (…_SUBSTRATE_NORMALIZATION_QA_R1.sql) se ejecutó
--   por error en Production uvggszuvxdrdbaaedqyr. QA no tiene
--   public.notifications. Este script instala en QA el mismo sustrato
--   canónico desde cero. No lee, no copia y no enlaza nada de Production.
--
-- QUÉ NO HACE
--   · No toca Production: aborta si el sustrato ya está normalizado, que
--     es exactamente el estado actual de Production.
--   · No copia datos, usuarios, Auth ni objetos legacy-only.
--   · No hace clone ni replica.
--   · No crea tablas de dominio que no existan: sus productores quedan
--     BLOCKED por el verificador, no FAIL.
--   · No migra filas: exige 0 filas si la tabla ya existe.
--
-- CÓMO SE EJECUTA
--   Pegar COMPLETO en el SQL Editor del proyecto QA (selector apuntando a
--   lbabocnkvdxjuddbaarn). Es UNA transacción: begin … commit.
--   Rollback exacto: §9 del .md. NO en el mismo run.
--
-- ORDEN
--   0.  Guardas de destino y de estado (fail-closed).
--   0b. Bootstrap: crea public.notifications si falta.
--   1…8. Normalización canónica, idéntica a …_QA_R1.sql.
--   9.  Resumen.
-- =====================================================================

begin;
-- =====================================================================
-- 0. GUARDAS DE DESTINO Y DE ESTADO  (fail-closed)
--    No existe forma fiable de leer el project ref desde SQL. La guarda
--    es estructural: aborta si el sustrato ya está normalizado, que es
--    el estado actual de Production y también el de un QA ya
--    reconciliado. Consecuencia buscada: este script NO PUEDE mutar
--    Production. La idempotencia es de objeto (if not exists / create or
--    replace); la re-ejecución no es el mecanismo de verificación — para
--    eso está el verificador R6, que es READ_ONLY.
-- =====================================================================
do $guard$
declare
  v_rows    bigint;
  v_missing text[];
begin
  -- 0a. Anti-Production. `body` generada ⇒ sustrato normalizado.
  if exists (
       select 1
         from pg_class c
         join pg_namespace n on n.oid = c.relnamespace
         join pg_attribute a on a.attrelid = c.oid
        where n.nspname = 'public'
          and c.relname = 'notifications'
          and c.relkind = 'r'
          and a.attname = 'body'
          and a.attgenerated <> ''
          and not a.attisdropped)
  then
    raise exception 'ABORT[TARGET_STATE]: public.notifications ya tiene el sustrato normalizado (body es generada). Si esta sesión apunta a Production, NO ejecutar. Re-ejecutar no es necesario: el estado se comprueba con el verificador R6 (READ_ONLY).';
  end if;

  -- 0b. Identidad mínima de un proyecto Supabase.
  if not exists (
       select 1
         from pg_proc p
         join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'auth' and p.proname = 'uid')
  then
    raise exception 'ABORT[TARGET]: auth.uid() no existe; este SQL es para un proyecto Supabase (QA)';
  end if;

  -- 0c. Ancla de identidad V2.
  if to_regclass('public.profiles') is null then
    raise exception 'ABORT[SUBSTRATE]: public.profiles no existe; no es el sustrato V2 de QA';
  end if;

  -- 0d. Roles de Supabase: la autoridad del paquete depende de ellos.
  if not exists (select 1 from pg_roles where rolname = 'authenticated')
     or not exists (select 1 from pg_roles where rolname = 'anon') then
    raise exception 'ABORT[TARGET]: faltan los roles anon/authenticated; este SQL es para un proyecto Supabase';
  end if;

  -- 0e. Si la tabla ya existe, exigir la forma legacy medida y 0 filas.
  if to_regclass('public.notifications') is not null then
    if exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'notifications'
                  and column_name = 'content') then
      raise exception 'ABORT[SUBSTRATE]: existe la columna content (firma de 202608270011). Este paquete espera el sustrato legacy message/body.';
    end if;

    select array_agg(c) into v_missing
      from unnest(array['user_id','actor_id','type','title','message','is_read','created_at']) c
     where not exists (select 1 from information_schema.columns
                        where table_schema = 'public' and table_name = 'notifications'
                          and column_name = c);
    if v_missing is not null then
      raise exception 'ABORT[SUBSTRATE]: faltan columnas esperadas: %', array_to_string(v_missing, ', ');
    end if;

    execute 'select count(*) from public.notifications' into v_rows;
    if v_rows > 0 then
      raise exception 'ABORT[DATA]: public.notifications tiene % filas. Este paquete no migra datos.', v_rows;
    end if;

    if has_table_privilege('authenticated'::name, 'public.notifications', 'INSERT')
       or has_table_privilege('authenticated'::name, 'public.notifications', 'UPDATE') then
      raise exception 'ABORT[AUTHORITY]: authenticated ya puede INSERT/UPDATE en notifications; la autoridad medida es sólo SELECT.';
    end if;
  else
    raise notice 'P0_SUBSTRATE: public.notifications ausente · se creará en §0b';
  end if;

  raise notice 'RECONCILIATION · db=% · user=% · notifications=% · filas=%',
    current_database(), current_user,
    coalesce(to_regclass('public.notifications')::text, '(ausente)'),
    coalesce(v_rows, 0);
end
$guard$;

-- =====================================================================
-- 0b. BOOTSTRAP — crear public.notifications si está ausente
--     Se crea con la forma de ALMACENAMIENTO legacy (message / type /
--     resource_*), que es la que la normalización espera. Los nombres del
--     contrato se añaden después como columnas generadas. Son
--     definiciones canónicas: no se copia nada de Production.
--     Si public.profiles existe (lo exige la guarda 0c), las dos FK se
--     crean aquí y §1d/§1f no tienen que hacerlo.
-- =====================================================================
do $boot$
begin
  if to_regclass('public.notifications') is null then
    execute $ddl$
      create table public.notifications (
        id            uuid primary key default gen_random_uuid(),
        user_id       uuid not null references public.profiles(id) on delete cascade,
        actor_id      uuid references public.profiles(id) on delete set null,
        type          text not null,
        title         text not null,
        message       text not null,
        is_read       boolean not null default false,
        resource_type text,
        resource_id   uuid,
        created_at    timestamptz not null default now()
      )
    $ddl$;
    raise notice 'P0_SUBSTRATE: public.notifications creada · 10 columnas de almacenamiento';
  else
    raise notice 'P0_SUBSTRATE: public.notifications ya existía · no se recrea';
  end if;
end
$boot$;

-- =====================================================================
-- 1. COLUMNAS
--    Regla: los nombres legacy siguen siendo el almacenamiento; los
--    nombres del contrato V2 son proyecciones GENERADAS (no escribibles,
--    no divergen). Sólo son reales las tres columnas que aportan un hecho
--    nuevo: read_at, category, intent.
-- =====================================================================

alter table public.notifications add column if not exists read_at   timestamptz;
alter table public.notifications add column if not exists category  text;
alter table public.notifications add column if not exists intent    jsonb;
alter table public.notifications add column if not exists dedupe_key text;

-- 1a. body  ←  message   (el contrato llama body; la tabla legacy, message)
--     `body` existía muerta (DEFAULT '', sin escritor ni lector) → se
--     sustituye por la proyección. 0 filas ⇒ sin pérdida de datos.
do $body$
begin
  -- Sin ciclos: la fuente de una columna generada no puede ser generada.
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'notifications'
                and column_name = 'message' and is_generated <> 'NEVER') then
    raise exception 'ABORT[P0_SUBSTRATE]: message ya es generada; body no puede derivarse de ella';
  end if;
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'notifications'
                and column_name = 'body' and is_generated = 'NEVER') then
    execute 'alter table public.notifications drop column body';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'notifications'
                    and column_name = 'body') then
    execute 'alter table public.notifications add column body text generated always as (message) stored';
  end if;
end
$body$;

-- 1b. event ← type
do $event$
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'notifications'
                and column_name = 'type' and is_generated <> 'NEVER') then
    raise exception 'ABORT[P0_SUBSTRATE]: type ya es generada; event no puede derivarse de ella';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'notifications'
                    and column_name = 'event') then
    if exists (select 1 from information_schema.columns
                where table_schema = 'public' and table_name = 'notifications'
                  and column_name = 'type') then
      execute 'alter table public.notifications add column event text generated always as (type) stored';
    else
      execute 'alter table public.notifications add column event text';
    end if;
  end if;
end
$event$;

-- 1c. entity_type / entity_id ← resource_type / resource_id
do $entity$
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'notifications'
                and column_name in ('resource_type','resource_id') and is_generated <> 'NEVER') then
    raise exception 'ABORT[P0_SUBSTRATE]: resource_* ya es generada; entity_* no puede derivarse de ella';
  end if;
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'notifications'
                and column_name = 'resource_type')
     and exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'notifications'
                    and column_name = 'resource_id') then
    if not exists (select 1 from information_schema.columns
                    where table_schema = 'public' and table_name = 'notifications'
                      and column_name = 'entity_type') then
      execute 'alter table public.notifications add column entity_type text generated always as (resource_type) stored';
    end if;
    if not exists (select 1 from information_schema.columns
                    where table_schema = 'public' and table_name = 'notifications'
                      and column_name = 'entity_id') then
      execute 'alter table public.notifications add column entity_id uuid generated always as (resource_id) stored';
    end if;
  else
    -- Sustrato sin resource_*: columnas reales para no romper el contrato.
    execute 'alter table public.notifications add column if not exists entity_type text';
    execute 'alter table public.notifications add column if not exists entity_id uuid';
    raise notice 'P0_SUBSTRATE: resource_* ausente · entity_* creadas como columnas reales';
  end if;
end
$entity$;

-- 1d. Integridad del destinatario. 0 filas ⇒ seguro; si hubiera nulos,
--     esto aborta en vez de inventar un destinatario.
do $recip$
declare
  v_null bigint;
begin
  select count(*) into v_null from public.notifications where user_id is null;
  if v_null > 0 then
    raise exception 'ABORT[P0_SUBSTRATE]: % notificaciones sin destinatario; no se inventa un user_id', v_null;
  end if;
end
$recip$;

alter table public.notifications alter column user_id set not null;

do $actor$
begin
  if not exists (select 1 from pg_constraint
                  where conrelid = 'public.notifications'::regclass
                    and conname  = 'notifications_actor_id_fkey') then
    alter table public.notifications
      add constraint notifications_actor_id_fkey
      foreign key (actor_id) references public.profiles(id) on delete set null not valid;
  end if;
  alter table public.notifications validate constraint notifications_actor_id_fkey;
end
$actor$;

-- 1e. dedupe_key: nunca nulo (la idempotencia necesita una clave real).
--     0 filas garantizadas por la guarda ⇒ no hay UPDATE de negocio que
--     hacer: no se rellena nada, sólo se fija la forma.
alter table public.notifications alter column dedupe_key set default replace(gen_random_uuid()::text, '-', '');
alter table public.notifications alter column dedupe_key set not null;

-- 1f. Toda columna real NOT NULL y sin DEFAULT tiene que estar en el INSERT
--     del emisor; si no, la primera emisión fallaría en runtime. Se aborta
--     nombrando las columnas en vez de inventarles un valor.
do $writable$
declare
  v_bad text[];
begin
  select array_agg(a.attname order by a.attname) into v_bad
    from pg_attribute a
   where a.attrelid   = 'public.notifications'::regclass
     and a.attnum     > 0
     and not a.attisdropped
     and a.attnotnull
     and not a.atthasdef
     and a.attgenerated = ''
     and a.attidentity  = ''
     and a.attname not in (
       'id','user_id','actor_id','type','title','message',
       'resource_type','resource_id','is_read','category','intent','dedupe_key');
  if v_bad is not null then
    raise exception 'ABORT[P0_SUBSTRATE]: columnas NOT NULL sin DEFAULT que el emisor no escribe: %', array_to_string(v_bad, ', ');
  end if;
end
$writable$;

-- =====================================================================
-- 2. ESTADO DE LECTURA — un solo hecho, dos ortografías
--    read_at es canónico (es el hecho más rico). is_read se deriva.
--    El trigger acepta escritura por cualquiera de los dos y resuelve
--    siempre igual; nunca pueden divergir.
-- =====================================================================
create or replace function public.notifications_sync_read_state()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  if tg_op = 'INSERT' then
    if new.read_at is null and coalesce(new.is_read, false) then
      new.read_at := now();
    end if;
    new.is_read := (new.read_at is not null);
    return new;
  end if;

  if new.read_at is distinct from old.read_at then
    -- read_at manda cuando cambia.
    new.is_read := (new.read_at is not null);
  elsif new.is_read is distinct from old.is_read then
    -- is_read manda cuando es lo único que cambia.
    new.read_at := case when new.is_read then coalesce(new.read_at, now()) else null end;
  end if;
  return new;
end
$fn$;

drop trigger if exists notifications_read_state on public.notifications;
create trigger notifications_read_state
before insert or update on public.notifications
for each row execute function public.notifications_sync_read_state();

-- =====================================================================
-- 3. EMISOR ÚNICO + GUARDA DE ESCRITOR
--    Ningún path puede insertar sin pasar por notification_emit().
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

drop trigger if exists notifications_writer_guard on public.notifications;
create trigger notifications_writer_guard
before insert on public.notifications
for each row execute function public.notifications_writer_guard();

create or replace function public.notification_emit(
  p_user_id       uuid,
  p_actor_id      uuid,
  p_event         text,
  p_category      text,
  p_title         text,
  p_body          text,
  p_intent        jsonb  default null,
  p_resource_type text   default null,
  p_resource_id   uuid   default null,
  p_dedupe_key    text   default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_id     uuid;
  v_kind   text;
  v_inapp  text;
  v_events constant text[] := array[
    'private_message','private_request_received','private_request_accepted',
    'private_request_rejected','opin_comment','opin_reply','opin_reaction',
    'essence_reply','essence_like','essence_repost','photo_reveal_request',
    'photo_reveal_granted','photo_reveal_rejected','album_access_changed',
    'system_notification'];
  v_cats   constant text[] := array[
    'messages','private_requests','opin','essences','photo_reveal','album','system'];
  v_kinds  constant text[] := array[
    'none','opin','conversation','request','reveal','essence','album'];
begin
  if p_user_id is null or p_event is null then
    raise exception 'NOTIFICATION_INVALID: recipient y event son obligatorios';
  end if;
  if not (p_event = any (v_events)) then
    raise exception 'NOTIFICATION_EVENT_NOT_ALLOWED: %', p_event;
  end if;
  if p_category is not null and not (p_category = any (v_cats)) then
    raise exception 'NOTIFICATION_CATEGORY_NOT_ALLOWED: %', p_category;
  end if;

  -- Nadie se notifica a sí mismo (evita eco en acciones propias).
  if p_actor_id is not null and p_actor_id = p_user_id then
    return null;
  end if;

  -- Intent cerrado: nunca URL libre, nunca texto del cliente.
  if p_intent is not null then
    if jsonb_typeof(p_intent) <> 'object' then
      raise exception 'NOTIFICATION_INTENT_INVALID: intent debe ser objeto';
    end if;
    v_kind := p_intent->>'kind';
    if v_kind is null or not (v_kind = any (v_kinds)) then
      raise exception 'NOTIFICATION_INTENT_KIND_NOT_ALLOWED: %', coalesce(v_kind, '(null)');
    end if;
  end if;

  -- Bloqueos: un bloqueado no puede provocar notificación.
  if p_actor_id is not null and to_regclass('public.blocks') is not null then
    if exists (select 1 from public.blocks b
                where (b.blocker_id = p_user_id and b.blocked_id = p_actor_id)
                   or (b.blocker_id = p_actor_id and b.blocked_id = p_user_id)) then
      return null;
    end if;
  end if;

  -- Preferencia in-app por categoría (P0: sólo inApp).
  if p_category is not null and to_regclass('public.user_preferences') is not null then
    select up.preferences #>> array['notifications','categories',p_category,'inApp']
      into v_inapp
      from public.user_preferences up
     where up.user_id = p_user_id;
    if v_inapp = 'false' then
      return null;
    end if;
  end if;

  perform set_config('chactivo.notification_emit', 'on', true);

  insert into public.notifications
    (user_id, actor_id, type, title, message, resource_type, resource_id,
     is_read, category, intent, dedupe_key)
  values
    (p_user_id,
     p_actor_id,
     left(p_event, 80),
     coalesce(nullif(left(coalesce(p_title, ''), 160), ''), 'Notificación'),
     coalesce(nullif(left(coalesce(p_body, ''), 500), ''), 'Tienes una notificación nueva.'),
     p_resource_type,
     p_resource_id,
     false,
     p_category,
     p_intent,
     coalesce(nullif(btrim(p_dedupe_key), ''), replace(gen_random_uuid()::text, '-', '')))
  on conflict (user_id, type, dedupe_key) do nothing
  returning id into v_id;

  perform set_config('chactivo.notification_emit', 'off', true);

  if v_id is null and p_dedupe_key is not null then
    select n.id into v_id
      from public.notifications n
     where n.user_id    = p_user_id
       and n.type       = left(p_event, 80)
       and n.dedupe_key = btrim(p_dedupe_key)
     limit 1;
  end if;

  return v_id;
end
$fn$;

revoke all on function public.notification_emit(uuid, uuid, text, text, text, text, jsonb, text, uuid, text) from public;
revoke all on function public.notification_emit(uuid, uuid, text, text, text, text, jsonb, text, uuid, text) from anon;
revoke all on function public.notification_emit(uuid, uuid, text, text, text, text, jsonb, text, uuid, text) from authenticated;

-- service_role es el productor server-side autorizado: se le concede la
-- función, NO el INSERT directo (la guarda de escritor lo seguiría
-- bloqueando). Así la única vía de producción es el emisor, también para
-- el servidor.
do $srv$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.notification_emit(uuid, uuid, text, text, text, text, jsonb, text, uuid, text) to service_role';
  else
    raise notice 'P0_SUBSTRATE: rol service_role ausente · no se concede EXECUTE al emisor';
  end if;
end
$srv$;

-- =====================================================================
-- 4. PRODUCTORES SERVER-SIDE
--    Se adjuntan por trigger sobre las tablas de dominio: funciona
--    aunque el RPC que inserta cambie, y no requiere editar cuerpos
--    de funciones que hoy están rotas por 42702.
-- =====================================================================

-- 4a. Mensaje privado — cuerpo GENÉRICO, nunca el contenido.
create or replace function public.notifications_produce_private_message()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  m record;
begin
  for m in
    select cm.user_id
      from public.conversation_members cm
     where cm.conversation_id = new.conversation_id
       and cm.left_at is null
       and cm.user_id <> new.sender_id
  loop
    perform public.notification_emit(
      p_user_id       := m.user_id,
      p_actor_id      := new.sender_id,
      p_event         := 'private_message',
      p_category      := 'messages',
      p_title         := 'Nuevo mensaje privado',
      p_body          := 'Tienes un nuevo mensaje privado.',
      p_intent        := jsonb_build_object('kind','conversation','conversationId', new.conversation_id),
      p_resource_type := 'conversation',
      p_resource_id   := new.conversation_id,
      p_dedupe_key    := 'private_message:' || new.id::text || ':' || m.user_id::text);
  end loop;
  return new;
end
$fn$;

-- 4b. OPIN — comentario
create or replace function public.notifications_produce_opin_comment()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_author uuid;
begin
  select p.author_id into v_author from public.opin_posts p where p.id = new.post_id;
  if v_author is null or v_author = new.author_id then
    return new;
  end if;
  perform public.notification_emit(
    p_user_id       := v_author,
    p_actor_id      := new.author_id,
    p_event         := 'opin_comment',
    p_category      := 'opin',
    p_title         := 'Nuevo comentario en tu publicación',
    p_body          := 'Alguien comentó tu publicación.',
    p_intent        := jsonb_build_object('kind','opin','postId', new.post_id, 'commentId', new.id),
    p_resource_type := 'opin_post',
    p_resource_id   := new.post_id,
    p_dedupe_key    := 'opin_comment:' || new.id::text);
  return new;
end
$fn$;

-- 4c. OPIN — reacción sobre publicación
create or replace function public.notifications_produce_opin_reaction()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_author uuid;
begin
  select p.author_id into v_author from public.opin_posts p where p.id = new.post_id;
  if v_author is null or v_author = new.user_id then
    return new;
  end if;
  perform public.notification_emit(
    p_user_id       := v_author,
    p_actor_id      := new.user_id,
    p_event         := 'opin_reaction',
    p_category      := 'opin',
    p_title         := 'Nueva reacción a tu publicación',
    p_body          := 'Alguien ha reaccionado a tu publicación.',
    p_intent        := jsonb_build_object('kind','opin','postId', new.post_id, 'commentId', null),
    p_resource_type := 'opin_post',
    p_resource_id   := new.post_id,
    p_dedupe_key    := 'opin_reaction:' || new.post_id::text || ':' || new.user_id::text || ':' || left(new.reaction, 40));
  return new;
end
$fn$;

-- 4d. Solicitud de privado — columnas de identidad detectadas en runtime
--     (el repo declara requester_id/recipient_id; la captura viva de
--      2026-10-22 describe from_user_id/to_user_id).
do $peers$
declare
  v_from text;
  v_to   text;
  v_conv text;
begin
  if to_regclass('public.private_requests') is null then
    raise notice 'P0_SUBSTRATE: private_requests ausente · productor de solicitudes NO adjuntado';
    return;
  end if;

  if exists (select 1 from information_schema.columns where table_schema='public' and table_name='private_requests' and column_name='requester_id')
     and exists (select 1 from information_schema.columns where table_schema='public' and table_name='private_requests' and column_name='recipient_id') then
    v_from := 'requester_id'; v_to := 'recipient_id';
  elsif exists (select 1 from information_schema.columns where table_schema='public' and table_name='private_requests' and column_name='from_user_id')
     and exists (select 1 from information_schema.columns where table_schema='public' and table_name='private_requests' and column_name='to_user_id') then
    v_from := 'from_user_id'; v_to := 'to_user_id';
  else
    raise exception 'ABORT[P0_SUBSTRATE]: private_requests sin par de columnas de identidad reconocible';
  end if;

  raise notice 'P0_SUBSTRATE: private_requests · emisor=% · receptor=%', v_from, v_to;

  -- El intent de aceptación apunta a la conversación SI existe esa columna
  -- en el sustrato vivo; si no, cae a kind=request. Se decide aquí y no en
  -- runtime para que el cuerpo generado no referencie una columna ausente.
  if exists (select 1 from information_schema.columns
              where table_schema='public' and table_name='private_requests'
                and column_name='conversation_id') then
    v_conv := 'case when new.conversation_id is not null
                      then jsonb_build_object(''kind'',''conversation'',''conversationId'', new.conversation_id)
                      else jsonb_build_object(''kind'',''request'',''requestId'', new.id) end';
  else
    v_conv := 'jsonb_build_object(''kind'',''request'',''requestId'', new.id)';
    raise notice 'P0_SUBSTRATE: private_requests sin conversation_id · intent de aceptación usa kind=request';
  end if;

  execute format($migration$
    create or replace function public.notifications_produce_private_request()
    returns trigger
    language plpgsql
    security definer
    set search_path = public, pg_temp
    as $fn$
    begin
      if new.%1$s is null or new.%2$s is null then
        return new;
      end if;
      perform public.notification_emit(
        p_user_id       := new.%2$s,
        p_actor_id      := new.%1$s,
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
  $migration$, v_from, v_to);

  execute format($migration$
    create or replace function public.notifications_produce_private_request_status()
    returns trigger
    language plpgsql
    security definer
    set search_path = public, pg_temp
    as $fn$
    begin
      if new.status = 'accepted' and old.status is distinct from new.status then
        perform public.notification_emit(
          p_user_id       := new.%1$s,
          p_actor_id      := new.%2$s,
          p_event         := 'private_request_accepted',
          p_category      := 'private_requests',
          p_title         := 'Invitación aceptada',
          p_body          := 'Tu invitación a privado fue aceptada.',
          p_intent        := %3$s,
          p_resource_type := 'private_request',
          p_resource_id   := new.id,
          p_dedupe_key    := 'private_request_accepted:' || new.id::text);
      end if;
      -- 'rejected' NO emite en P0 (decisión pendiente del owner, ver OD-4).
      return new;
    end
    $fn$;
  $migration$, v_from, v_to, v_conv);
end
$peers$;

-- 4e. Adjuntar triggers sólo donde la tabla existe.
do $attach$
begin
  if to_regclass('public.private_requests') is not null
     and to_regprocedure('public.notifications_produce_private_request()') is not null then
    execute 'drop trigger if exists notifications_private_request_created on public.private_requests';
    execute 'create trigger notifications_private_request_created after insert on public.private_requests
             for each row execute function public.notifications_produce_private_request()';
  end if;

  -- El trigger de estado necesita la columna status: `after update of status`
  -- sobre una columna inexistente falla al crear el trigger.
  if to_regclass('public.private_requests') is not null
     and to_regprocedure('public.notifications_produce_private_request_status()') is not null
     and exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='private_requests'
                    and column_name='status') then
    execute 'drop trigger if exists notifications_private_request_status on public.private_requests';
    execute 'create trigger notifications_private_request_status after update of status on public.private_requests
             for each row execute function public.notifications_produce_private_request_status()';
  elsif to_regclass('public.private_requests') is not null then
    raise notice 'P0_SUBSTRATE: private_requests sin columna status (o sin productor) · productor de aceptación NO adjuntado';
  end if;

  if to_regclass('public.private_messages') is not null
     and to_regclass('public.conversation_members') is not null
     and exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='private_messages' and column_name='sender_id') then
    execute 'drop trigger if exists notifications_private_message on public.private_messages';
    execute 'create trigger notifications_private_message after insert on public.private_messages
             for each row execute function public.notifications_produce_private_message()';
  else
    raise notice 'P0_SUBSTRATE: private_messages/conversation_members ausente o sin sender_id · productor NO adjuntado';
  end if;

  if to_regclass('public.opin_comments') is not null
     and to_regclass('public.opin_posts') is not null then
    execute 'drop trigger if exists notifications_opin_comment on public.opin_comments';
    execute 'create trigger notifications_opin_comment after insert on public.opin_comments
             for each row execute function public.notifications_produce_opin_comment()';
  else
    raise notice 'P0_SUBSTRATE: opin_comments/opin_posts ausente · productor OPIN comentario NO adjuntado';
  end if;

  if to_regclass('public.opin_reactions') is not null
     and to_regclass('public.opin_posts') is not null then
    execute 'drop trigger if exists notifications_opin_reaction on public.opin_reactions';
    execute 'create trigger notifications_opin_reaction after insert on public.opin_reactions
             for each row execute function public.notifications_produce_opin_reaction()';
  else
    raise notice 'P0_SUBSTRATE: opin_reactions ausente · productor OPIN reacción NO adjuntado';
  end if;

  -- ESENCIAS: no hay sustrato de reply/like/repost. No se inventa.
  raise notice 'P0_SUBSTRATE: Esencias · sin tablas de interacción · productores BLOCKED_NO_SUBSTRATE';
end
$attach$;

-- El trigger heredado 202608270034 escribe columnas que nunca existieron
-- aquí; su semántica (marcar leído al cambiar estado) además es incorrecta.
-- Se retira SÓLO si la tabla existe: `drop trigger ... on <tabla>` falla
-- cuando la tabla no está, aunque el DROP lleve IF EXISTS.
do $legacy$
begin
  if to_regclass('public.private_requests') is not null then
    execute 'drop trigger if exists private_request_notification_state on public.private_requests';
  end if;
  execute 'drop function if exists public.sync_private_request_notification_state()';
end
$legacy$;

-- =====================================================================
-- 5. API DE LECTURA
-- =====================================================================
create or replace function public.notifications_mark_read(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_id is null then raise exception 'NOTIFICATION_ID_REQUIRED'; end if;
  update public.notifications
     set read_at = coalesce(read_at, now())
   where id = p_id and user_id = v_uid;
  return found;
end
$fn$;

create or replace function public.notifications_mark_all_read()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_uid uuid := auth.uid();
  v_n   integer;
begin
  if v_uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  update public.notifications
     set read_at = now()
   where user_id = v_uid and read_at is null;
  get diagnostics v_n = row_count;
  return v_n;
end
$fn$;

create or replace function public.notifications_unread_count()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_uid uuid := auth.uid();
  v_n   integer;
begin
  if v_uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select count(*)::integer into v_n
    from public.notifications
   where user_id = v_uid and read_at is null;
  return v_n;
end
$fn$;

revoke all on function public.notifications_mark_read(uuid)  from public;
revoke all on function public.notifications_mark_all_read()  from public;
revoke all on function public.notifications_unread_count()   from public;
grant execute on function public.notifications_mark_read(uuid) to authenticated;
grant execute on function public.notifications_mark_all_read() to authenticated;
grant execute on function public.notifications_unread_count()  to authenticated;

-- =====================================================================
-- 6. PREFERENCIAS IN-APP sobre public.user_preferences
--    P0 = inApp por categoría. Push queda fuera y se rechaza.
--    CONDICIONAL: si QA no tiene public.user_preferences, o le faltan las
--    columnas preferences/updated_at, las funciones NO se crean. Crear una
--    función que fallaría en runtime para que el verificador la dé por
--    buena sería cambiar un FAIL honesto por un PASS falso. El verificador
--    R6 lo reportará como FAIL en 9_PREFERENCES, y eso es la verdad del
--    sustrato.
-- =====================================================================
do $prefs$
declare
  v_ready boolean;
begin
  select exists (
           select 1 from pg_class c
             join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relname = 'user_preferences' and c.relkind = 'r')
     and exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'user_preferences'
                    and column_name = 'preferences')
     and exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'user_preferences'
                    and column_name = 'updated_at')
    into v_ready;

  if not v_ready then
    raise notice 'P0_SUBSTRATE: public.user_preferences ausente o incompleta · funciones de preferencias NO creadas (BLOCKED_NO_SUBSTRATE)';
    return;
  end if;

  execute $pref_sql$
create or replace function public.notification_preferences_get()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_uid   uuid := auth.uid();
  v_prefs jsonb := '{}'::jsonb;
  v_ts    timestamptz;
begin
  if v_uid is null then raise exception 'NOT_AUTHENTICATED'; end if;

  select coalesce(up.preferences -> 'notifications', '{}'::jsonb), up.updated_at
    into v_prefs, v_ts
    from public.user_preferences up
   where up.user_id = v_uid;

  return jsonb_build_object(
    'revision',    coalesce(to_char(v_ts, 'YYYYMMDDHH24MISSUS'), '0'),
    'globalInApp', true,
    'globalPush',  false,
    'categories', (
      select jsonb_object_agg(cat, jsonb_build_object(
               'inApp', coalesce(v_prefs #>> array['categories', cat, 'inApp'], 'true') <> 'false',
               'push',  false))
        from unnest(array['messages','private_requests','opin','essences','photo_reveal','album','system']) cat),
    'emailChannel', 'not_implemented');
end
$fn$;

create or replace function public.notification_preferences_update(p_patch jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_uid  uuid := auth.uid();
  v_cat  text;
  v_node jsonb;
  v_new  jsonb := '{}'::jsonb;
  v_cats constant text[] := array['messages','private_requests','opin','essences','photo_reveal','album','system'];
begin
  if v_uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then
    raise exception 'PREFERENCE_PATCH_INVALID';
  end if;
  if p_patch ? 'globalPush' or p_patch ? 'globalInApp' or p_patch ? 'emailChannel' then
    raise exception 'PREFERENCE_KEY_NOT_SUPPORTED_IN_P0';
  end if;

  if p_patch ? 'categories' then
    if jsonb_typeof(p_patch -> 'categories') <> 'object' then
      raise exception 'PREFERENCE_PATCH_INVALID: categories debe ser objeto';
    end if;

    for v_cat in select jsonb_object_keys(p_patch -> 'categories') loop
      if not (v_cat = any (v_cats)) then
        raise exception 'PREFERENCE_CATEGORY_NOT_ALLOWED: %', v_cat;
      end if;
      v_node := p_patch -> 'categories' -> v_cat;
      if jsonb_typeof(v_node) <> 'object' then
        raise exception 'PREFERENCE_PATCH_INVALID: categories.% debe ser objeto', v_cat;
      end if;
      if v_node ? 'push' then
        raise exception 'PREFERENCE_KEY_NOT_SUPPORTED_IN_P0: push';
      end if;
      if v_node ? 'inApp' then
        if jsonb_typeof(v_node -> 'inApp') <> 'boolean' then
          raise exception 'PREFERENCE_PATCH_INVALID: categories.%.inApp debe ser booleano', v_cat;
        end if;
        v_new := v_new || jsonb_build_object(v_cat, jsonb_build_object('inApp', v_node -> 'inApp'));
      end if;
    end loop;
  end if;

  insert into public.user_preferences as up (user_id, preferences)
  values (v_uid, jsonb_build_object('notifications', jsonb_build_object('categories', v_new)))
  on conflict (user_id) do update
    set preferences = coalesce(up.preferences, '{}'::jsonb)
      || jsonb_build_object('notifications',
           coalesce(up.preferences -> 'notifications', '{}'::jsonb)
           || jsonb_build_object('categories',
                coalesce(up.preferences #> '{notifications,categories}', '{}'::jsonb)
                || v_new)),
        updated_at = now();

  return public.notification_preferences_get();
end
$fn$;

revoke all on function public.notification_preferences_get()  from public;
revoke all on function public.notification_preferences_update(jsonb) from public;
grant execute on function public.notification_preferences_get() to authenticated;
grant execute on function public.notification_preferences_update(jsonb) to authenticated;
  $pref_sql$;

  raise notice 'P0_SUBSTRATE: preferencias in-app instaladas sobre user_preferences';
end
$prefs$;

-- =====================================================================
-- 7. POLICIES Y GRANTS
--    Objetivo: anon nada; authenticated sólo SELECT; escritura sólo por
--    SECURITY DEFINER; sin DELETE directo.
-- =====================================================================
alter table public.notifications enable row level security;

do $pol$
declare
  r record;
begin
  for r in
    select policyname from pg_policies
     where schemaname = 'public' and tablename = 'notifications'
       and policyname <> 'notifications_owner_select'
  loop
    execute format('drop policy if exists %I on public.notifications', r.policyname);
    raise notice 'P0_SUBSTRATE: policy retirada · %', r.policyname;
  end loop;
end
$pol$;

drop policy if exists notifications_owner_select on public.notifications;
create policy notifications_owner_select on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

do $gr$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on table public.notifications from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on table public.notifications from authenticated';
    execute 'grant select on table public.notifications to authenticated';
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant select, insert, update, delete on table public.notifications to service_role';
  end if;
  execute 'revoke all on table public.notifications from public';
end
$gr$;

-- =====================================================================
-- 8. ÍNDICES Y REALTIME
-- =====================================================================
create unique index if not exists notifications_dedupe_uidx
  on public.notifications (user_id, type, dedupe_key);

create index if not exists notifications_user_unread_p0_idx
  on public.notifications (user_id, created_at desc)
  where read_at is null;

do $rt$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables
                    where pubname = 'supabase_realtime'
                      and schemaname = 'public' and tablename = 'notifications') then
      alter publication supabase_realtime add table public.notifications;
    end if;
  else
    raise notice 'P0_SUBSTRATE: no existe la publicación supabase_realtime';
  end if;
end
$rt$;

-- =====================================================================
-- 9. RESUMEN
-- =====================================================================
do $done$
begin
  raise notice 'P0_SUBSTRATE · RECONCILIACIÓN QA PREPARADA · commit al final de esta transacción';
  raise notice 'P0_SUBSTRATE · siguiente paso: verificador R6 (READ_ONLY) · se esperan BLOCKED en 8_PRODUCERS para las tablas fuente ausentes';
end
$done$;

commit;

-- =====================================================================
-- ROLLBACK EXACTO: ver §9 del .md. NO ejecutar en el mismo run.
-- =====================================================================
