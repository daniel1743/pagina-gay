-- ============================================================================
-- CH-01 A5.2 — RECONCILIACIÓN DEL ESQUEMA LEGACY -> CONTRATO CH-01
-- ============================================================================
-- PREPARADO LOCALMENTE. NO EJECUTAR sin autorización explícita de Step 2.
-- Destino auditado: proyecto Supabase `uvggszuvxdrdbaaedqyr` (generación previa).
--
-- Principios:
--   * Sólo ADDITIVE + backfill controlado. Sin DROP TABLE/COLUMN, sin TRUNCATE,
--     sin DELETE. Las columnas legacy (`author_id`, `media jsonb`,
--     `conversation_type`, ...) se conservan.
--   * Preflight fail-closed: si hay huérfanos/duplicados, aborta ANTES de tocar
--     nada (toda la migración va en una transacción).
--   * Idempotente donde es posible (`if not exists`, `drop policy if exists`).
--   * `private_messages.client_id` queda NULLABLE para filas legacy: el producto
--     tolera `clientId: null`; inventar valores sería una coerción silenciosa.
--     La unicidad se aplica con índice PARCIAL (sólo client_id no nulo).
--
-- Antes de ejecutar: snapshot/backup + revisar
-- docs/CH01_A5_2_RECONCILIATION_ROLLBACK_PLAN.md
-- ============================================================================

begin;

-- ───────────────────────────── STAGE A: PREFLIGHT ────────────────────────────
do $$
declare
  v_missing text[] := '{}';
  v_count bigint := 0;
begin
  if to_regclass('public.profiles') is null then v_missing := v_missing || 'public.profiles'; end if;
  if to_regclass('public.messages') is null then v_missing := v_missing || 'public.messages'; end if;
  if to_regclass('public.conversations') is null then v_missing := v_missing || 'public.conversations'; end if;
  if to_regclass('public.conversation_members') is null then v_missing := v_missing || 'public.conversation_members'; end if;
  if to_regclass('public.private_messages') is null then v_missing := v_missing || 'public.private_messages'; end if;
  if array_length(v_missing, 1) is not null then
    raise exception 'A52_PREFLIGHT_MISSING_OBJECTS: %', array_to_string(v_missing, ', ');
  end if;

  select count(*) into v_count
  from public.messages m
  left join public.profiles p on p.id = m.author_id
  where m.author_id is not null and p.id is null;
  if v_count > 0 then raise exception 'A52_ORPHAN_MESSAGE_AUTHORS: %', v_count; end if;

  select count(*) into v_count
  from public.private_messages pm
  left join public.profiles p on p.id = pm.author_id
  where pm.author_id is not null and p.id is null;
  if v_count > 0 then raise exception 'A52_ORPHAN_PRIVATE_MESSAGE_AUTHORS: %', v_count; end if;

  select count(*) into v_count
  from public.private_messages pm
  left join public.conversations c on c.id = pm.conversation_id
  where pm.conversation_id is not null and c.id is null;
  if v_count > 0 then raise exception 'A52_ORPHAN_PRIVATE_MESSAGE_CONVERSATIONS: %', v_count; end if;

  select count(*) into v_count
  from public.conversation_members cm
  left join public.profiles p on p.id = cm.user_id
  where p.id is null;
  if v_count > 0 then raise exception 'A52_ORPHAN_MEMBER_USERS: %', v_count; end if;

  select count(*) into v_count
  from public.conversation_members cm
  left join public.conversations c on c.id = cm.conversation_id
  where c.id is null;
  if v_count > 0 then raise exception 'A52_ORPHAN_MEMBER_CONVERSATIONS: %', v_count; end if;

  -- Los checks de unicidad que dependen de `client_id` NO pueden vivir aquí:
  -- en el remoto legacy `private_messages.client_id` no existe todavía.
  -- Se ejecutan en STAGE B2 (tras el esquema aditivo, antes de todo índice
  -- único) conservando el fallo cerrado. Ver `A52_DUPLICATE_*_CLIENT_KEYS`.
end $$;

-- ──────────────────────── STAGE B: ADDITIVE SCHEMA ──────────────────────────
alter table public.messages
  add column if not exists client_id text,
  add column if not exists deleted_at timestamptz,
  add column if not exists edited_at timestamptz,
  add column if not exists media_path text,
  add column if not exists media_bucket text,
  add column if not exists media_mime text,
  add column if not exists media_size integer;

alter table public.profiles
  add column if not exists is_premium boolean not null default false,
  add column if not exists verified boolean not null default false,
  add column if not exists role text not null default 'user'
    check (role in ('user', 'moderator', 'admin')),
  add column if not exists profile_visible boolean not null default true;

alter table public.conversations
  add column if not exists kind text,
  add column if not exists direct_key text,
  add column if not exists last_message_id uuid,
  add column if not exists last_message_at timestamptz,
  add column if not exists last_message_preview text,
  add column if not exists last_message_type text,
  add column if not exists last_message_sender_id uuid;

alter table public.conversation_members
  add column if not exists left_at timestamptz,
  add column if not exists muted boolean not null default false;

alter table public.private_messages
  add column if not exists sender_id uuid,
  add column if not exists client_id text,
  add column if not exists reply_to jsonb,
  add column if not exists deleted_at timestamptz,
  add column if not exists edited_at timestamptz,
  add column if not exists media_path text,
  add column if not exists media_bucket text,
  add column if not exists media_mime text,
  add column if not exists media_size integer;

-- El remoto legacy usa from_user_id/to_user_id y no tiene conversation_id.
alter table public.private_requests
  add column if not exists conversation_id uuid
    references public.conversations(id) on delete set null;

create table if not exists public.private_message_receipts (
  private_message_id uuid not null references public.private_messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  delivered_at timestamptz,
  read_at timestamptz,
  primary key (private_message_id, user_id),
  check (read_at is null or delivered_at is not null)
);

create index if not exists messages_room_created_idx on public.messages (room_id, created_at desc);
create index if not exists messages_author_created_idx on public.messages (author_id, created_at desc);
create index if not exists private_messages_conversation_created_idx on public.private_messages (conversation_id, created_at desc);
create index if not exists private_messages_sender_created_idx on public.private_messages (sender_id, created_at desc);
create index if not exists conversation_members_user_idx on public.conversation_members (user_id, joined_at desc);
create index if not exists private_message_receipts_user_idx on public.private_message_receipts (user_id, read_at, delivered_at);
create unique index if not exists private_requests_open_pair_idx
  on public.private_requests (from_user_id, to_user_id) where status = 'pending';

-- ─────────────── STAGE B2: KEY PREFLIGHT (post-additive, fail-closed) ───────
-- `client_id` ya existe (Stage B). Se valida ANTES de cualquier índice único,
-- así el preflight sigue siendo fail-closed en el remoto legacy.
do $$
declare v_count bigint := 0;
begin
  select count(*) into v_count
  from (
    select 1 from public.messages
    where author_id is not null and client_id is not null
    group by room_id, author_id, client_id having count(*) > 1
  ) dup;
  if v_count > 0 then raise exception 'A52_DUPLICATE_MESSAGE_CLIENT_KEYS: %', v_count; end if;

  select count(*) into v_count
  from (
    select 1 from public.private_messages
    where author_id is not null and client_id is not null
    group by conversation_id, author_id, client_id having count(*) > 1
  ) dup;
  if v_count > 0 then raise exception 'A52_DUPLICATE_PRIVATE_CLIENT_KEYS: %', v_count; end if;
end $$;

-- ─────────── STAGE B3: PROFILE PRIVILEGE GUARD (fail-closed) ────────────────
-- El remoto legacy no trae `protect_profile_system_fields`: tras añadir
-- `role`/`verified`/`is_premium`, una policy de owner-update permitiría
-- auto-escalar. Esta guarda es independiente de las policies (defensa en
-- profundidad) y sólo afecta a roles de navegador (PostgREST: anon,
-- authenticated, authenticator). `service_role`/owner quedan como ruta
-- servidor autorizada (p. ej. RPC SECURITY DEFINER con su propia autorización).
create or replace function public.protect_profile_system_fields()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  actor_role text := current_user;
begin
  if actor_role not in ('anon', 'authenticated', 'authenticator') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.role is distinct from 'user'
       or coalesce(new.verified, false)
       or coalesce(new.is_premium, false) then
      raise exception 'PROFILE_PRIVILEGED_FIELD_READONLY';
    end if;
    return new;
  end if;

  if new.role is distinct from old.role
     or new.verified is distinct from old.verified
     or new.is_premium is distinct from old.is_premium then
    raise exception 'PROFILE_PRIVILEGED_FIELD_READONLY';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_system_fields on public.profiles;
create trigger profiles_protect_system_fields
before insert or update on public.profiles
for each row execute function public.protect_profile_system_fields();

-- ─────────────────────── STAGE C: DATA BACKFILL (SAFE) ──────────────────────
-- kind: legacy `conversation_type` -> `kind` (sólo valores reconocidos)
update public.conversations
set kind = case when lower(coalesce(conversation_type, '')) = 'group' then 'group' else 'direct' end
where kind is null;

do $$
declare v_count bigint := 0;
begin
  select count(*) into v_count from public.conversations where kind is null;
  if v_count > 0 then raise exception 'A52_KIND_UNRESOLVED: %', v_count; end if;
end $$;

alter table public.conversations alter column kind set default 'direct';
alter table public.conversations alter column kind set not null;

-- sender_id desde author_id (sin fabricar identidades)
update public.private_messages
set sender_id = author_id
where sender_id is null and author_id is not null;

do $$
declare v_count bigint := 0;
begin
  select count(*) into v_count from public.private_messages where sender_id is null;
  if v_count > 0 then raise exception 'A52_SENDER_ID_UNRESOLVED: %', v_count; end if;
end $$;

alter table public.private_messages alter column sender_id set not null;

-- media legacy (jsonb) -> columnas canónicas; se conserva el jsonb original
update public.private_messages
set media_path = coalesce(media_path, nullif(media ->> 'path', '')),
    media_bucket = coalesce(media_bucket, nullif(media ->> 'bucket', '')),
    media_mime = coalesce(media_mime, nullif(lower(media ->> 'mimeType'), '')),
    media_size = coalesce(media_size, case when (media ->> 'size') ~ '^[0-9]{1,9}$' then (media ->> 'size')::integer end)
where media is not null and jsonb_typeof(media) = 'object';

-- direct_key determinista para conversaciones directas con exactamente 2 miembros
with pairs as (
  select cm.conversation_id, array_agg(cm.user_id::text order by cm.user_id::text) as ids
  from public.conversation_members cm
  group by cm.conversation_id
  having count(*) = 2
)
update public.conversations c
set direct_key = least(p.ids[1], p.ids[2]) || ':' || greatest(p.ids[1], p.ids[2])
from pairs p
where c.id = p.conversation_id and c.kind = 'direct' and c.direct_key is null;

do $$
declare v_count bigint := 0;
begin
  select count(*) into v_count from (
    select 1 from public.conversations where direct_key is not null group by direct_key having count(*) > 1
  ) dup;
  if v_count > 0 then raise exception 'A52_DUPLICATE_DIRECT_KEY: %', v_count; end if;
end $$;

-- last-message metadata derivable (no sobrescribe valores existentes)
update public.conversations c
set last_message_id = lm.id,
    last_message_at = lm.created_at,
    last_message_preview = left(coalesce(lm.content, ''), 160),
    last_message_type = lm.message_type,
    last_message_sender_id = lm.sender_id
from (
  select distinct on (pm.conversation_id) pm.conversation_id, pm.id, pm.created_at, pm.content, pm.message_type, pm.sender_id
  from public.private_messages pm
  where pm.deleted_at is null
  order by pm.conversation_id, pm.created_at desc
) lm
where lm.conversation_id = c.id and c.last_message_at is null;


-- ─────────────────────── STAGE D: CONSTRAINTS / UNIQUES ─────────────────────
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'messages_author_id_fkey' and conrelid = 'public.messages'::regclass) then
    alter table public.messages
      add constraint messages_author_id_fkey foreign key (author_id) references public.profiles(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'private_messages_sender_id_fkey' and conrelid = 'public.private_messages'::regclass) then
    alter table public.private_messages
      add constraint private_messages_sender_id_fkey foreign key (sender_id) references public.profiles(id) on delete cascade;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'conversations_last_message_sender_id_fkey' and conrelid = 'public.conversations'::regclass) then
    alter table public.conversations
      add constraint conversations_last_message_sender_id_fkey foreign key (last_message_sender_id) references public.profiles(id) on delete set null;
  end if;
end $$;

-- Unicidad parcial: legacy puede tener client_id NULL (no se inventa)
create unique index if not exists messages_room_author_client_uidx
  on public.messages (room_id, author_id, client_id) where client_id is not null;
create unique index if not exists private_messages_conversation_sender_client_uidx
  on public.private_messages (conversation_id, sender_id, client_id) where client_id is not null;
create unique index if not exists conversations_direct_key_uidx
  on public.conversations (direct_key) where direct_key is not null;

-- ───────────────────────── STAGE E: CANONICAL RPCs ─────────────────────────

-- NOTA DE COMPATIBILIDAD (A5.2, evidencia del pre-estado exacto):
-- El remoto ya expone `public.is_conversation_member(uuid)` (sobrecarga de 1
-- argumento que la policy pre-existente `private_messages_member_insert`
-- invoca). Declarar aquí un DEFAULT en `target_user_id` haría que la llamada
-- de 1 argumento fuese ambigua ("function ... is not unique") y abortaría
-- Stage F. Por eso la firma canónica NO lleva DEFAULT y todas las llamadas de
-- esta migración pasan el actor explícitamente.
create or replace function public.is_conversation_member(target_conversation_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = coalesce(target_user_id, auth.uid())
      and cm.left_at is null
  );
$$;

drop function if exists public.send_private_message(uuid, text, text, text, text, text, text, integer);

create or replace function public.get_or_create_direct_conversation(target_user_id uuid)
returns table (conversation_id uuid, created boolean)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  direct_key_value text;
  existing_id uuid;
  was_created boolean := false;
begin
  if actor_id is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if target_user_id is null or target_user_id = actor_id then raise exception 'SELF_CHAT_NOT_ALLOWED'; end if;
  if not exists (select 1 from public.profiles where id = target_user_id) then raise exception 'TARGET_USER_NOT_FOUND'; end if;
  if exists (
    select 1 from public.blocks b
    where (b.blocker_id = actor_id and b.blocked_id = target_user_id)
       or (b.blocker_id = target_user_id and b.blocked_id = actor_id)
  ) then raise exception 'BLOCKED'; end if;

  direct_key_value := least(actor_id::text, target_user_id::text) || ':' || greatest(actor_id::text, target_user_id::text);
  select c.id into existing_id
  from public.conversations c
  where c.kind = 'direct' and c.direct_key = direct_key_value
  limit 1;

  if existing_id is null then
    begin
      insert into public.conversations (kind, direct_key, created_by)
      values ('direct', direct_key_value, actor_id)
      returning id into existing_id;
      was_created := true;
    exception when unique_violation then
      select c.id into existing_id
      from public.conversations c
      where c.kind = 'direct' and c.direct_key = direct_key_value
      limit 1;
    end;
  end if;

  if existing_id is null then raise exception 'CONVERSATION_CREATE_FAILED'; end if;

  insert into public.conversation_members (conversation_id, user_id, member_role)
  values
    (existing_id, actor_id, 'owner'),
    (existing_id, target_user_id, 'member')
  on conflict (conversation_id, user_id) do update set left_at = null;

  return query select existing_id, was_created;
end;
$$;


create or replace function public.mark_private_message_receipts(
  target_conversation_id uuid,
  target_message_ids uuid[] default '{}',
  mark_read boolean default false
)
returns integer
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  changed_count integer := 0;
begin
  if actor_id is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not public.is_conversation_member(target_conversation_id, actor_id) then raise exception 'USER_NOT_CHAT_PARTICIPANT'; end if;

  insert into public.private_message_receipts (private_message_id, user_id, delivered_at, read_at)
  select pm.id, actor_id, now(), case when mark_read then now() else null end
  from public.private_messages pm
  where pm.conversation_id = target_conversation_id
    and pm.sender_id <> actor_id
    and pm.id = any(coalesce(target_message_ids, '{}'::uuid[]))
    and pm.deleted_at is null
  on conflict (private_message_id, user_id) do update
    set delivered_at = coalesce(public.private_message_receipts.delivered_at, excluded.delivered_at),
        read_at = case when mark_read then coalesce(public.private_message_receipts.read_at, excluded.read_at) else public.private_message_receipts.read_at end;

  get diagnostics changed_count = row_count;
  if mark_read then
    update public.conversation_members
    set last_read_at = now()
    where conversation_id = target_conversation_id and user_id = actor_id and left_at is null;
  end if;
  return changed_count;
end;
$$;

create or replace function public.mark_private_conversation_read(target_conversation_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
begin
  if actor_id is null then raise exception 'NOT_AUTHENTICATED'; end if;
  update public.conversation_members
  set last_read_at = now()
  where conversation_id = target_conversation_id and user_id = actor_id and left_at is null;
  if not found then raise exception 'USER_NOT_CHAT_PARTICIPANT'; end if;
  return true;
end;
$$;


-- `send_private_message` canónico (9 args: incluye reply_to jsonb)
create or replace function public.send_private_message(
  target_conversation_id uuid,
  target_client_id text,
  target_content text default '',
  target_message_type text default 'text',
  target_media_path text default null,
  target_media_bucket text default null,
  target_media_mime text default null,
  target_media_size integer default null,
  target_reply_to jsonb default null
)
returns table (message_id uuid, created_at timestamptz, client_id text, inserted boolean)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  message_row public.private_messages%rowtype;
  normalized_type text := lower(coalesce(target_message_type, 'text'));
  normalized_content text := btrim(coalesce(target_content, ''));
  normalized_bucket text := nullif(btrim(coalesce(target_media_bucket, '')), '');
  normalized_path text := nullif(btrim(coalesce(target_media_path, '')), '');
  normalized_mime text := lower(nullif(btrim(coalesce(target_media_mime, '')), ''));
  normalized_reply jsonb := null;
  inserted_now boolean := false;
begin
  if actor_id is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if target_conversation_id is null then raise exception 'INVALID_CONVERSATION'; end if;
  if target_client_id is null or char_length(target_client_id) < 8 or char_length(target_client_id) > 160 then raise exception 'INVALID_CLIENT_ID'; end if;
  if normalized_type not in ('text', 'image') then raise exception 'INVALID_MESSAGE_TYPE'; end if;
  if not public.is_conversation_member(target_conversation_id, actor_id) then raise exception 'USER_NOT_CHAT_PARTICIPANT'; end if;
  if exists (
    select 1
    from public.blocks b
    where (
      b.blocker_id = actor_id
      and b.blocked_id in (select cm.user_id from public.conversation_members cm where cm.conversation_id = target_conversation_id and cm.left_at is null and cm.user_id <> actor_id)
    ) or (
      b.blocked_id = actor_id
      and b.blocker_id in (select cm.user_id from public.conversation_members cm where cm.conversation_id = target_conversation_id and cm.left_at is null and cm.user_id <> actor_id)
    )
  ) then raise exception 'BLOCKED'; end if;

  if target_reply_to is not null then
    if jsonb_typeof(target_reply_to) <> 'object'
       or nullif(btrim(target_reply_to ->> 'messageId'), '') is null
       or char_length(target_reply_to ->> 'messageId') > 120 then
      raise exception 'INVALID_REPLY';
    end if;
    normalized_reply := jsonb_build_object(
      'messageId', left(btrim(target_reply_to ->> 'messageId'), 120),
      'username', left(coalesce(nullif(btrim(target_reply_to ->> 'username'), ''), 'Usuario'), 80),
      'content', left(coalesce(target_reply_to ->> 'content', ''), 500),
      'type', left(coalesce(nullif(btrim(target_reply_to ->> 'type'), ''), 'text'), 20)
    );
  end if;

  if normalized_type = 'text' then
    if normalized_content = '' or char_length(normalized_content) > 2000 then raise exception 'INVALID_MESSAGE_CONTENT'; end if;
    normalized_bucket := null;
    normalized_path := null;
    normalized_mime := null;
    target_media_size := null;
  else
    if normalized_bucket <> 'chat-private'
       or normalized_path is null
       or split_part(normalized_path, '/', 1) <> target_conversation_id::text
       or split_part(normalized_path, '/', 2) <> actor_id::text
       or normalized_mime not in ('image/jpeg', 'image/png', 'image/webp')
       or target_media_size is null
       or target_media_size < 1
       or target_media_size > 143360 then
      raise exception 'INVALID_PRIVATE_IMAGE';
    end if;
    normalized_content := 'Imagen';
  end if;

  insert into public.private_messages (
    conversation_id, sender_id, client_id, content, message_type,
    media_path, media_bucket, media_mime, media_size, reply_to
  )
  values (
    target_conversation_id, actor_id, left(target_client_id, 160), normalized_content, normalized_type,
    normalized_path, normalized_bucket, normalized_mime, target_media_size, normalized_reply
  )
  on conflict (conversation_id, sender_id, client_id) do nothing
  returning * into message_row;

  if message_row.id is null then
    select pm.* into message_row
    from public.private_messages pm
    where pm.conversation_id = target_conversation_id
      and pm.sender_id = actor_id
      and pm.client_id = left(target_client_id, 160)
    limit 1;
    if message_row.id is null then raise exception 'MESSAGE_INSERT_FAILED'; end if;
  else
    inserted_now := true;
  end if;

  if inserted_now then
    update public.conversations
    set last_message_id = message_row.id,
        last_message_at = message_row.created_at,
        last_message_preview = case when normalized_type = 'image' then 'Imagen' else left(normalized_content, 160) end,
        last_message_type = normalized_type,
        last_message_sender_id = actor_id,
        updated_at = now()
    where id = target_conversation_id;

    insert into public.private_message_receipts (private_message_id, user_id, delivered_at, read_at)
    select message_row.id, cm.user_id,
      case when cm.user_id = actor_id then now() else null end,
      case when cm.user_id = actor_id then now() else null end
    from public.conversation_members cm
    where cm.conversation_id = target_conversation_id and cm.left_at is null
    on conflict (private_message_id, user_id) do nothing;

    insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read)
    select cm.user_id, actor_id, 'private_message', 'Nuevo mensaje privado',
      case when normalized_type = 'image' then 'Te enviaron una imagen.' else left(normalized_content, 500) end,
      'private_message', message_row.id, false
    from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.left_at is null
      and cm.user_id <> actor_id;
  end if;

  return query select message_row.id, message_row.created_at, message_row.client_id, inserted_now;
end;
$$;

grant execute on function public.is_conversation_member(uuid, uuid) to authenticated;
grant execute on function public.get_or_create_direct_conversation(uuid) to authenticated;
grant execute on function public.send_private_message(uuid, text, text, text, text, text, text, integer, jsonb) to authenticated;
grant execute on function public.mark_private_message_receipts(uuid, uuid[], boolean) to authenticated;
grant execute on function public.mark_private_conversation_read(uuid) to authenticated;

-- Solicitudes de privado (006): necesarias cuando aún no existe conversación directa.
create or replace function public.send_private_request(target_user_id uuid, request_message text default null)
returns table (request_id uuid, created boolean)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  existing_id uuid;
  new_id uuid;
  normalized_message text := nullif(left(btrim(coalesce(request_message, '')), 500), '');
begin
  if actor_id is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if target_user_id is null or target_user_id = actor_id then raise exception 'SELF_REQUEST_NOT_ALLOWED'; end if;
  if not exists (select 1 from public.profiles where id = target_user_id) then raise exception 'TARGET_USER_NOT_FOUND'; end if;
  if exists (
    select 1 from public.blocks b
    where (b.blocker_id = actor_id and b.blocked_id = target_user_id)
       or (b.blocker_id = target_user_id and b.blocked_id = actor_id)
  ) then raise exception 'BLOCKED'; end if;

  select r.id into existing_id
  from public.private_requests r
  where r.from_user_id = actor_id
    and r.to_user_id = target_user_id
    and r.status = 'pending'
  limit 1;
  if existing_id is not null then
    return query select existing_id, false;
    return;
  end if;

  begin
    insert into public.private_requests (from_user_id, to_user_id, status, message)
    values (actor_id, target_user_id, 'pending', normalized_message)
    returning id into new_id;
  exception when unique_violation then
    select r.id into new_id
    from public.private_requests r
    where r.from_user_id = actor_id
      and r.to_user_id = target_user_id
      and r.status = 'pending'
    limit 1;
    return query select new_id, false;
    return;
  end;

  insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read)
  values (
    target_user_id,
    actor_id,
    'private_request',
    'Nueva invitación a privado',
    coalesce(normalized_message, 'Alguien quiere conversar contigo en privado.'),
    'private_request',
    new_id,
    false
  );

  return query select new_id, true;
end;
$$;

create or replace function public.respond_private_request(target_request_id uuid, accept_request boolean)
returns table (accepted boolean, conversation_id uuid)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  request_row public.private_requests%rowtype;
  conversation_row record;
  next_conversation_id uuid := null;
begin
  if actor_id is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select r.* into request_row
  from public.private_requests r
  where r.id = target_request_id and r.to_user_id = actor_id
  for update;
  if request_row.id is null then raise exception 'REQUEST_NOT_FOUND'; end if;
  if request_row.status <> 'pending' then raise exception 'REQUEST_NOT_PENDING'; end if;

  if not accept_request then
    update public.private_requests set status = 'rejected', updated_at = now() where id = request_row.id;
    return query select false, null::uuid;
    return;
  end if;

  select * into conversation_row
  from public.get_or_create_direct_conversation(request_row.from_user_id);
  next_conversation_id := conversation_row.conversation_id;

  update public.private_requests
  set status = 'accepted', conversation_id = next_conversation_id, updated_at = now()
  where id = request_row.id;

  insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read)
  values (request_row.from_user_id, actor_id, 'private_request_accepted', 'Invitación aceptada', 'Tu invitación a privado fue aceptada.', 'conversation', next_conversation_id, false);

  return query select true, next_conversation_id;
end;
$$;

grant execute on function public.send_private_request(uuid, text) to authenticated;
grant execute on function public.respond_private_request(uuid, boolean) to authenticated;

-- ───────────────────────── STAGE F: RLS POLICIES ───────────────────────────
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.private_messages enable row level security;
alter table public.private_message_receipts enable row level security;
alter table public.room_presence enable row level security;
alter table public.notifications enable row level security;

drop policy if exists messages_select_public on public.messages;
create policy messages_select_public on public.messages
for select to anon, authenticated
using (deleted_at is null);

drop policy if exists messages_insert_self on public.messages;
create policy messages_insert_self on public.messages
for insert to authenticated
with check (author_id = auth.uid());

drop policy if exists messages_update_self on public.messages;
create policy messages_update_self on public.messages
for update to authenticated
using (author_id = auth.uid())
with check (author_id = auth.uid());

drop policy if exists messages_delete_self on public.messages;
create policy messages_delete_self on public.messages
for delete to authenticated
using (author_id = auth.uid());

drop policy if exists message_reactions_select_public on public.message_reactions;
create policy message_reactions_select_public on public.message_reactions
for select to anon, authenticated
using (exists (select 1 from public.messages m where m.id = message_id and m.deleted_at is null));

drop policy if exists message_reactions_owner on public.message_reactions;
create policy message_reactions_owner on public.message_reactions
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());


drop policy if exists conversations_member_select on public.conversations;
create policy conversations_member_select on public.conversations
for select to authenticated
using (public.is_conversation_member(id, auth.uid()));

drop policy if exists conversations_create_self on public.conversations;
create policy conversations_create_self on public.conversations
for insert to authenticated
with check (created_by = auth.uid());

drop policy if exists conversations_owner_update on public.conversations;
create policy conversations_owner_update on public.conversations
for update to authenticated
using (created_by = auth.uid())
with check (created_by = auth.uid());

drop policy if exists conversation_members_member_select on public.conversation_members;
create policy conversation_members_member_select on public.conversation_members
for select to authenticated
using (public.is_conversation_member(conversation_id, auth.uid()));

drop policy if exists conversation_members_self_insert on public.conversation_members;
create policy conversation_members_self_insert on public.conversation_members
for insert to authenticated
with check (
  user_id = auth.uid()
  and (
    exists (select 1 from public.conversations c where c.id = conversation_id and c.created_by = auth.uid())
    or public.is_conversation_member(conversation_id, auth.uid())
  )
);

drop policy if exists conversation_members_self_update on public.conversation_members;
create policy conversation_members_self_update on public.conversation_members
for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists private_messages_member_select on public.private_messages;
create policy private_messages_member_select on public.private_messages
for select to authenticated
using (public.is_conversation_member(conversation_id, auth.uid()) and deleted_at is null);

drop policy if exists private_messages_member_insert on public.private_messages;
create policy private_messages_member_insert on public.private_messages
for insert to authenticated
with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id, auth.uid()));

drop policy if exists private_messages_sender_update on public.private_messages;
create policy private_messages_sender_update on public.private_messages
for update to authenticated
using (sender_id = auth.uid() and public.is_conversation_member(conversation_id, auth.uid()))
with check (sender_id = auth.uid() and public.is_conversation_member(conversation_id, auth.uid()));

drop policy if exists private_messages_sender_delete on public.private_messages;
create policy private_messages_sender_delete on public.private_messages
for delete to authenticated
using (sender_id = auth.uid());

drop policy if exists private_message_receipts_member_select on public.private_message_receipts;
create policy private_message_receipts_member_select on public.private_message_receipts
for select to authenticated
using (
  user_id = auth.uid()
  or exists (
    select 1
    from public.private_messages pm
    where pm.id = private_message_id
      and public.is_conversation_member(pm.conversation_id, auth.uid())
  )
);

drop policy if exists room_presence_select_public on public.room_presence;
create policy room_presence_select_public on public.room_presence
for select to authenticated
using (auth.uid() is not null);

drop policy if exists room_presence_owner on public.room_presence;
create policy room_presence_owner on public.room_presence
for all to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists notifications_owner_select on public.notifications;
create policy notifications_owner_select on public.notifications
for select to authenticated using (user_id = auth.uid());

drop policy if exists notifications_owner_update on public.notifications;
create policy notifications_owner_update on public.notifications
for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Cliente no escribe receipts directamente (sólo el RPC SECURITY DEFINER)
revoke insert, update, delete on table public.conversations from authenticated;
revoke insert, update, delete on table public.conversation_members from authenticated;
revoke insert, update, delete on table public.private_message_receipts from authenticated;

-- ─────────────────────── STAGE G: REALTIME PUBLICATION ──────────────────────
alter table public.private_message_receipts replica identity full;

do $$
declare
  v_table text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array array['messages', 'message_reactions', 'private_messages', 'private_message_receipts', 'room_presence', 'notifications']
    loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = v_table
      ) then
        execute format('alter publication supabase_realtime add table public.%I', v_table);
      end if;
    end loop;
  end if;
end $$;

commit;

