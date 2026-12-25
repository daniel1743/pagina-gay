-- V2_CHAT_P0_CAPABILITY_QA_SQL_R1.sql
-- ─────────────────────────────────────────────────────────────────────────────
-- PREPARADO · NO EJECUTADO.
-- Destino: Supabase → proyecto QA `lbabocnkvdxjuddbaarn` → SQL Editor.
-- NUNCA Production. Nunca en el mismo run que el verificador.
--
-- Alcance: SÓLO el delta P0-A (reacciones) y P0-B (media de chat).
--   · P0-C (foto)            → sin SQL: depende del pipeline de Agent 2.
--   · P0-D (rol/disponib.)   → PROPUESTA, deliberadamente fuera de este script.
--   · P0-F (contacto)        → OWNER_DECISION, sin SQL.
--   · P0-G (edad)            → sin cambios: el chat no usa edad numérica.
--
-- PRECONDICIÓN: el sustrato base de chat (002/004/040) debe estar aplicado en QA.
-- Si `public.messages` no existe, el script ABORTA en vez de inventar el chat.
-- Es una transacción única: si algo falla, no queda nada aplicado.
-- Rollback exacto: V2_CHAT_P0_CAPABILITY_BACKEND_PACKAGE_R1.md §9.2.
-- ─────────────────────────────────────────────────────────────────────────────

begin;

-- ═════════════════════════════════════════════════════════════════════════════
-- 0 · DOBLE CERRADURA
-- El SQL no puede comprobar el ref del proyecto. La cerradura obliga a una
-- edición deliberada: cambia 'NO' por 'GO' en la línea siguiente.
-- ═════════════════════════════════════════════════════════════════════════════
select set_config('chactivo.chat_p0', 'NO', true);

do $lock$
begin
  if coalesce(current_setting('chactivo.chat_p0', true), 'NO') <> 'GO' then
    raise exception e'ABORT[CHAT_P0]: doble cerradura cerrada.\n'
      'Este script NO se ejecuta tal cual. Ábrelo, cambia la línea\n'
      '  select set_config(''chactivo.chat_p0'', ''NO'', true);\n'
      'por ''GO'' y vuelve a pegarlo ENTERO en el proyecto QA.\n'
      'Si dudas del proyecto, para: no hay nada aplicado todavía.';
  end if;
end
$lock$;

-- Contexto visible: léelo antes de seguir. Debe ser tu proyecto QA.
do $ctx$
begin
  raise notice 'CHAT_P0 CONTEXT · db=% · role=% · addr=% · ts=%',
    current_database(), current_user,
    coalesce(host(inet_server_addr()), '(local)'), now();
end
$ctx$;

-- ─────────────────────────────────────────────────────────────────────────────
-- 1 · GUARDAS DE SUSTRATO (abortan sin efectos)
-- ─────────────────────────────────────────────────────────────────────────────
do $guard$
declare
  v_missing text[] := array[]::text[];
begin
  if to_regclass('public.messages') is null            then v_missing := v_missing || 'public.messages'; end if;
  if to_regclass('public.message_reactions') is null   then v_missing := v_missing || 'public.message_reactions'; end if;
  if to_regclass('public.profiles') is null            then v_missing := v_missing || 'public.profiles'; end if;
  if to_regclass('storage.buckets') is null            then v_missing := v_missing || 'storage.buckets'; end if;
  if to_regclass('storage.objects') is null            then v_missing := v_missing || 'storage.objects'; end if;
  if array_length(v_missing, 1) > 0 then
    raise exception 'ABORT[CHAT_P0]: sustrato base ausente: %\n'
      'Aplica primero 002/004/040 en QA. Este script NO crea el chat entero.',
      array_to_string(v_missing, ', ');
  end if;
  if to_regclass('public.media_objects') is null then
    raise exception 'ABORT[CHAT_P0]: public.media_objects ausente. Es la autoridad de mediaObjectId.';
  end if;
  if to_regprocedure('public.is_conversation_member(uuid,uuid)') is null then
    raise exception 'ABORT[CHAT_P0]: public.is_conversation_member ausente (migración 040).';
  end if;
  raise notice 'CHAT_P0 · guardas OK';
end
$guard$;

-- ═════════════════════════════════════════════════════════════════════════════
-- 2 · P0-A · REACCIONES
-- Decisión: ADAPT. Se conserva tabla, PK, RLS, grants y realtime.
-- Se añade: vocabulario cerrado, validación de escritura y modelo de lectura.
-- ═════════════════════════════════════════════════════════════════════════════

-- 2.1 Vocabulario canónico. Se guardan CLAVES ("fire"), no glifos: el cliente
--     mapea clave→emoji. Así V1 (que escribe claves) sigue funcionando.
create table if not exists public.chat_reaction_vocabulary (
  reaction   text primary key check (char_length(reaction) between 1 and 40),
  position   smallint not null default 0,
  enabled    boolean  not null default true,
  created_at timestamptz not null default now()
);

alter table public.chat_reaction_vocabulary enable row level security;

drop policy if exists chat_reaction_vocabulary_read on public.chat_reaction_vocabulary;
create policy chat_reaction_vocabulary_read on public.chat_reaction_vocabulary
for select to anon, authenticated using (true);

revoke all on table public.chat_reaction_vocabulary from anon, authenticated;
grant select on table public.chat_reaction_vocabulary to anon, authenticated;
grant all on table public.chat_reaction_vocabulary to service_role;

-- Semilla = UNIÓN de los conjuntos que V1 usa hoy (chatService:
-- like/dislike/fire/heart/devil · ChatStatesStrip: fire/spark/eyes/heart/crown).
-- Recortar el set es decisión de producto (OD-A2); quitarlo rompería V1.
insert into public.chat_reaction_vocabulary (reaction, position) values
  ('fire',    1),
  ('heart',   2),
  ('eyes',    3),
  ('spark',   4),
  ('like',    5),
  ('crown',   6),
  ('devil',   7),
  ('dislike', 8)
on conflict (reaction) do nothing;

-- 2.2 Validación de escritura. Un trigger (no un CHECK) porque necesita leer
--     otra tabla y porque así cubre también al cliente V1 que escribe directo.
--     Mensaje inexistente o borrado → no se puede reaccionar a lo que no se lee.
create or replace function public.message_reactions_validate()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  if not exists (
    select 1 from public.chat_reaction_vocabulary v
    where v.reaction = new.reaction and v.enabled
  ) then
    raise exception 'REACTION_NOT_ALLOWED' using errcode = '23514';
  end if;

  if not exists (
    select 1 from public.messages m
    where m.id = new.message_id and m.deleted_at is null
  ) then
    raise exception 'REACTION_TARGET_UNAVAILABLE' using errcode = '23514';
  end if;

  return new;
end
$fn$;

drop trigger if exists message_reactions_validate on public.message_reactions;
create trigger message_reactions_validate
before insert or update on public.message_reactions
for each row execute function public.message_reactions_validate();

-- 2.3 Operación V2. SECURITY INVOKER a propósito: no escala privilegios, la RLS
--     sigue decidiendo. Idempotente por la PK (message_id, user_id, reaction).
--     Nombres de salida distintos de los de columna: el repo ya pagó este error
--     (42702, columna ambigua) dos veces.
create or replace function public.chat_react(
  p_message_id uuid,
  p_reaction   text,
  p_desired    boolean
)
returns table (
  out_message_id  uuid,
  out_reaction    text,
  out_count       integer,
  out_reacted_by_me boolean
)
language plpgsql
security invoker
set search_path = public, pg_temp
as $rpc$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.messages m
    where m.id = p_message_id and m.deleted_at is null
  ) then
    raise exception 'REACTION_TARGET_UNAVAILABLE' using errcode = '23514';
  end if;

  if p_desired then
    insert into public.message_reactions (message_id, user_id, reaction)
    values (p_message_id, v_uid, p_reaction)
    on conflict (message_id, user_id, reaction) do nothing;
  else
    delete from public.message_reactions
    where message_id = p_message_id
      and user_id = v_uid
      and reaction = p_reaction;
  end if;

  return query
    select r.message_id,
           r.reaction,
           count(*)::integer,
           bool_or(r.user_id = v_uid)
    from public.message_reactions r
    where r.message_id = p_message_id
    group by r.message_id, r.reaction
    order by 3 desc, 2 asc;
end
$rpc$;

-- 2.4 Modelo de lectura por lote. Evita N+1 y evita que el cliente agrupe.
--     INVOKER: la RLS de la tabla se aplica tal cual.
create or replace function public.chat_reactions_for(p_message_ids uuid[])
returns table (
  out_message_id  uuid,
  out_reaction    text,
  out_count       integer,
  out_reacted_by_me boolean
)
language plpgsql
stable
security invoker
set search_path = public, pg_temp
as $read$
declare
  v_uid uuid := auth.uid();
begin
  if p_message_ids is null or array_length(p_message_ids, 1) is null then
    return;
  end if;
  if array_length(p_message_ids, 1) > 100 then
    raise exception 'TOO_MANY_MESSAGES' using errcode = '22023';
  end if;

  return query
    select r.message_id,
           r.reaction,
           count(*)::integer,
           bool_or(r.user_id = v_uid)
    from public.message_reactions r
    join public.messages m on m.id = r.message_id and m.deleted_at is null
    where r.message_id = any (p_message_ids)
    group by r.message_id, r.reaction
    order by r.message_id, 3 desc, 2 asc;
end
$read$;

revoke all on function public.chat_react(uuid, text, boolean) from public, anon;
revoke all on function public.chat_reactions_for(uuid[])      from public, anon;
grant execute on function public.chat_react(uuid, text, boolean) to authenticated;
grant execute on function public.chat_reactions_for(uuid[])      to authenticated;

-- ═════════════════════════════════════════════════════════════════════════════
-- 3 · P0-B · MEDIA DE CHAT
-- Autoridad: `media_objects`, no el navegador. El cliente aporta un objeto
-- registrado; el servidor copia bucket/path/mime/bytes y lo marca como usado.
-- ═════════════════════════════════════════════════════════════════════════════

-- 3.1 Vínculo mensaje → objeto de media (el `mediaObjectId` del contrato).
alter table public.messages
  add column if not exists media_object_id uuid
  references public.media_objects(id) on delete restrict;

alter table public.private_messages
  add column if not exists media_object_id uuid
  references public.media_objects(id) on delete restrict;

-- 3.2 `content` deja de ser obligatorio cuando hay imagen.
--     El contrato dice `content: string | null`; el esquema V1 exige >= 1 carácter,
--     así que hoy una imagen sin texto es IMPOSIBLE. Se relaja (compatible).
do $content$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.messages'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%char_length(content)%'
  loop
    execute format('alter table public.messages drop constraint %I', c.conname);
  end loop;

  for c in
    select conname from pg_constraint
    where conrelid = 'public.private_messages'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%char_length(content)%'
  loop
    execute format('alter table public.private_messages drop constraint %I', c.conname);
  end loop;
end
$content$;

alter table public.messages        alter column content drop not null;
alter table public.private_messages alter column content drop not null;

alter table public.messages drop constraint if exists messages_content_or_media_chk;
alter table public.messages add  constraint messages_content_or_media_chk check (
  (content is not null and char_length(content) between 1 and 2000)
  or media_object_id is not null
);

alter table public.private_messages drop constraint if exists private_messages_content_or_media_chk;
alter table public.private_messages add  constraint private_messages_content_or_media_chk check (
  (content is not null and char_length(content) between 1 and 2000)
  or media_object_id is not null
);

-- 3.3 Marca de uso único del objeto (un objeto no puede ir en dos mensajes).
alter table public.media_objects add column if not exists claimed_message_id uuid;
alter table public.media_objects add column if not exists claimed_at         timestamptz;

create index if not exists media_objects_owner_claim_idx
  on public.media_objects (owner_id, claimed_message_id);

-- 3.4 Buckets canónicos. GATEADO por OD-B1: por defecto NO se crean.
--     Si el owner elige crear `chat-public`/`chat-private`, abre esta cerradura.
--     Si elige reutilizar `user-media`, deja esto cerrado y BORRA la sección 3.4.
select set_config('chactivo.chat_p0_buckets', 'NO', true);

do $buckets$
begin
  if coalesce(current_setting('chactivo.chat_p0_buckets', true), 'NO') <> 'GO' then
    raise notice 'SKIP chat-public/chat-private: OD-B1 abierta (buckets no creados).';
    return;
  end if;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values
    ('chat-public',  'chat-public',  false, 143360, array['image/jpeg','image/png','image/webp']),
    ('chat-private', 'chat-private', false, 143360, array['image/jpeg','image/png','image/webp'])
  on conflict (id) do update set
    file_size_limit    = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

  raise notice 'chat-public / chat-private creados o actualizados.';
end
$buckets$;

-- 3.5 Lectura de chat-public. La policy de 004 sólo deja LEER al dueño del path:
--     una imagen de sala sería invisible para el resto. Se autoriza la lectura
--     únicamente si un mensaje vivo la referencia (impide navegar el bucket).
drop policy if exists chat_public_read on storage.objects;
create policy chat_public_read on storage.objects
for select to authenticated
using (
  bucket_id = 'chat-public'
  and exists (
    select 1 from public.messages m
    where m.media_bucket = 'chat-public'
      and m.media_path   = objects.name
      and m.deleted_at is null
  )
);

-- 3.6 Registro del objeto. SECURITY DEFINER porque el cliente no puede leer
--     storage.objects ni escribir media_objects. MIME y bytes salen de Storage,
--     NUNCA de lo que declare el navegador.
create or replace function public.chat_media_register(
  p_bucket      text,
  p_object_path text
)
returns uuid
language plpgsql
security definer
set search_path = public, storage, pg_temp
as $reg$
declare
  v_uid uuid := auth.uid();
  v_obj storage.objects%rowtype;
  v_mime text;
  v_size bigint;
  v_conv uuid;
  v_id uuid;
  v_folder text[];
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;

  if p_bucket not in ('chat-public', 'chat-private') then
    raise exception 'MEDIA_BUCKET_NOT_ALLOWED' using errcode = '23514';
  end if;

  if p_object_path is null or char_length(p_object_path) not between 1 and 500 then
    raise exception 'MEDIA_PATH_INVALID' using errcode = '22023';
  end if;

  select * into v_obj
  from storage.objects o
  where o.bucket_id = p_bucket and o.name = p_object_path;

  if v_obj.id is null then
    raise exception 'MEDIA_OBJECT_NOT_FOUND' using errcode = '23503';
  end if;

  v_folder := storage.foldername(p_object_path);

  if p_bucket = 'chat-public' then
    if v_folder[1] is distinct from v_uid::text then
      raise exception 'MEDIA_OBJECT_NOT_OWNED' using errcode = '42501';
    end if;
  else
    begin
      v_conv := v_folder[1]::uuid;
    exception when others then
      raise exception 'MEDIA_PATH_INVALID' using errcode = '22023';
    end;
    if v_folder[2] is distinct from v_uid::text then
      raise exception 'MEDIA_OBJECT_NOT_OWNED' using errcode = '42501';
    end if;
    if not public.is_conversation_member(v_conv, v_uid) then
      raise exception 'FORBIDDEN' using errcode = '42501';
    end if;
  end if;

  v_mime := lower(coalesce(v_obj.metadata ->> 'mimetype', ''));
  v_size := coalesce((v_obj.metadata ->> 'size')::bigint, 0);

  if v_mime not in ('image/jpeg', 'image/png', 'image/webp') then
    raise exception 'MEDIA_MIME_NOT_ALLOWED' using errcode = '23514';
  end if;

  if v_size not between 1 and 143360 then
    raise exception 'MEDIA_SIZE_NOT_ALLOWED' using errcode = '23514';
  end if;

  select id into v_id
  from public.media_objects
  where bucket_id = p_bucket and object_path = p_object_path;

  if v_id is not null then
    update public.media_objects
       set deleted_at = null,
           mime_type  = v_mime,
           byte_size  = v_size::int
     where id = v_id and owner_id = v_uid;
    if not found then
      raise exception 'MEDIA_OBJECT_CONFLICT' using errcode = '42501';
    end if;
  else
    insert into public.media_objects
      (owner_id, bucket_id, object_path, mime_type, byte_size, visibility)
    values
      (v_uid, p_bucket, p_object_path, v_mime, v_size::int,
       case when p_bucket = 'chat-public' then 'authenticated' else 'private' end)
    returning id into v_id;
  end if;

  return v_id;
end
$reg$;

revoke all on function public.chat_media_register(text, text) from public, anon;
grant execute on function public.chat_media_register(text, text) to authenticated;

-- 3.7 Autoridad de media al insertar el mensaje. El cliente NO puede afirmar
--     bucket/path/mime/bytes: si manda media_object_id, el servidor los copia
--     del objeto registrado y lo consume. Si manda media_* sin objeto → aborta.
create or replace function public.chat_message_media_authority()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $auth$
declare
  v_media public.media_objects%rowtype;
  v_expected_bucket text;
begin
  v_expected_bucket := case tg_table_name
    when 'messages'         then 'chat-public'
    when 'private_messages' then 'chat-private'
  end;

  -- El actor es siempre el del JWT, también dentro de un RPC DEFINER.
  -- No se lee new.sender_id / new.author_id: `new` es un record compartido por
  -- dos tablas y el campo inexistente haría fallar la función en runtime.
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED' using errcode = '42501';
  end if;

  if new.media_object_id is null then
    if new.media_path is not null or new.message_type = 'image' then
      raise exception 'MEDIA_OBJECT_REQUIRED' using errcode = '23514';
    end if;
    return new;
  end if;

  select * into v_media from public.media_objects where id = new.media_object_id;

  if v_media.id is null then
    raise exception 'MEDIA_OBJECT_NOT_FOUND' using errcode = '23503';
  end if;
  if v_media.owner_id <> auth.uid() then
    raise exception 'MEDIA_OBJECT_NOT_OWNED' using errcode = '42501';
  end if;
  if v_media.deleted_at is not null then
    raise exception 'MEDIA_OBJECT_RETIRED' using errcode = '23514';
  end if;
  if v_media.claimed_message_id is not null then
    raise exception 'MEDIA_OBJECT_ALREADY_USED' using errcode = '23505';
  end if;
  if v_media.bucket_id <> v_expected_bucket then
    raise exception 'MEDIA_BUCKET_NOT_ALLOWED' using errcode = '23514';
  end if;

  new.message_type := 'image';
  new.media_bucket := v_media.bucket_id;
  new.media_path   := v_media.object_path;
  new.media_mime   := v_media.mime_type;
  new.media_size   := v_media.byte_size;

  update public.media_objects
     set claimed_message_id = new.id,
         claimed_at         = now()
   where id = v_media.id
     and claimed_message_id is null;

  if not found then
    raise exception 'MEDIA_OBJECT_ALREADY_USED' using errcode = '23505';
  end if;

  return new;
end
$auth$;

drop trigger if exists messages_media_authority on public.messages;
create trigger messages_media_authority
before insert on public.messages
for each row execute function public.chat_message_media_authority();

drop trigger if exists private_messages_media_authority on public.private_messages;
create trigger private_messages_media_authority
before insert on public.private_messages
for each row execute function public.chat_message_media_authority();

-- ═════════════════════════════════════════════════════════════════════════════
-- 4 · CIERRE
-- ═════════════════════════════════════════════════════════════════════════════
do $done$
begin
  raise notice 'CHAT_P0 · aplicado. Siguiente paso: ejecutar V2_CHAT_P0_CAPABILITY_VERIFIER_R1.sql (READ_ONLY).';
  raise notice 'CHAT_P0 · P0-B privado sigue BLOQUEADO por 42702 en send_private_message.';
  raise notice 'CHAT_P0 · P0-D (rol/disponibilidad) NO se aplicó: es propuesta.';
end
$done$;

commit;
