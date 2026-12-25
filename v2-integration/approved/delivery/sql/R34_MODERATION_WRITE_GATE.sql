-- CHACTIVO V2 · R34 · MODERATION WRITE GATE · LOCAL CANDIDATE ONLY
-- Do not apply remotely without Daniel's approval and a fresh grant preflight.
-- The server endpoint /api/rooms/send must be deployed first.
-- This migration changes permissions and adds a short-lived distributed lease;
-- it does not change RLS predicates.

begin;

do $preflight$
begin
  if to_regclass('public.messages') is null then
    raise exception 'ABORT_PRECHECK: public.messages is missing';
  end if;
  if not exists (
    select 1 from pg_class
    where oid = to_regclass('public.messages') and relrowsecurity
  ) then
    raise exception 'ABORT_PRECHECK: messages RLS is not enabled';
  end if;
  if not has_table_privilege('authenticated', 'public.messages', 'SELECT') then
    raise exception 'ABORT_PRECHECK: authenticated SELECT on messages is required';
  end if;
  if not has_table_privilege('authenticated', 'public.messages', 'INSERT') then
    raise exception 'ABORT_PRECHECK: expected authenticated INSERT grant was not found';
  end if;
  if not has_table_privilege('service_role', 'public.messages', 'INSERT') then
    raise exception 'ABORT_PRECHECK: service_role INSERT is required for the server route';
  end if;
  if to_regclass('public.message_moderation_locks') is not null
     or to_regprocedure('public.moderation_lock_acquire(text,uuid,integer)') is not null
     or to_regprocedure('public.moderation_lock_release(text,uuid)') is not null
     or to_regprocedure('public.moderated_message_insert(text,uuid,uuid,text,uuid,text,uuid)') is not null then
    raise exception 'ABORT_PRECHECK: moderation lock objects already exist; inspect drift';
  end if;
end $preflight$;

create table public.message_moderation_locks (
  lock_key text primary key check (char_length(lock_key) between 3 and 240),
  owner_token uuid not null,
  expires_at timestamptz not null
);

alter table public.message_moderation_locks enable row level security;
revoke all on public.message_moderation_locks from public, anon, authenticated;

create function public.moderation_lock_acquire(
  p_lock_key text,
  p_owner_token uuid,
  p_ttl_seconds integer default 30
) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_owner uuid;
begin
  if p_lock_key is null or char_length(p_lock_key) not between 3 and 240 then
    raise exception 'INVALID_LOCK_KEY' using errcode = '22023';
  end if;
  if p_owner_token is null or p_ttl_seconds is null or p_ttl_seconds not between 5 and 60 then
    raise exception 'INVALID_LOCK_LEASE' using errcode = '22023';
  end if;

  insert into public.message_moderation_locks (lock_key, owner_token, expires_at)
  values (p_lock_key, p_owner_token, clock_timestamp() + make_interval(secs => p_ttl_seconds))
  on conflict (lock_key) do update
    set owner_token = excluded.owner_token,
        expires_at = excluded.expires_at
    where public.message_moderation_locks.expires_at <= clock_timestamp()
  returning owner_token into v_owner;

  return v_owner = p_owner_token;
end;
$$;

create function public.moderation_lock_release(
  p_lock_key text,
  p_owner_token uuid
) returns boolean
language sql
security definer
set search_path = public, pg_temp
as $$
  delete from public.message_moderation_locks
   where lock_key = p_lock_key and owner_token = p_owner_token
  returning true;
$$;

-- The lock check and message write share one database transaction. The row
-- lock prevents a lease replacement between validation and INSERT.
create function public.moderated_message_insert(
  p_lock_key text,
  p_owner_token uuid,
  p_message_id uuid,
  p_room_id text,
  p_author_id uuid,
  p_content text,
  p_reply_to_id uuid default null
) returns setof public.messages
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_lock public.message_moderation_locks%rowtype;
  v_existing public.messages%rowtype;
  v_row public.messages%rowtype;
begin
  if p_lock_key is null or p_owner_token is null or p_message_id is null
     or p_room_id is null or p_author_id is null
     or p_content is null or char_length(p_content) not between 1 and 2000 then
    raise exception 'INVALID_MESSAGE_INPUT' using errcode = '22023';
  end if;

  if p_lock_key <> p_room_id || ':' || p_author_id::text then
    raise exception 'LOCK_KEY_MISMATCH' using errcode = '42501';
  end if;

  select * into v_lock
  from public.message_moderation_locks
  where lock_key = p_lock_key
  for update;

  if not found or v_lock.owner_token <> p_owner_token
     or v_lock.expires_at <= clock_timestamp() then
    raise exception 'LOCK_NOT_OWNED_OR_EXPIRED' using errcode = '55P03';
  end if;

  if not exists (
    select 1 from public.rooms
    where id = p_room_id and is_active = true and is_public = true
  ) then
    raise exception 'ROOM_NOT_AVAILABLE' using errcode = '22023';
  end if;

  if p_reply_to_id is not null and not exists (
    select 1 from public.messages
    where id = p_reply_to_id and room_id = p_room_id and deleted_at is null
  ) then
    raise exception 'REPLY_NOT_AVAILABLE' using errcode = '22023';
  end if;

  -- Same id and payload is an idempotent retry. Any other reuse is a conflict.
  select * into v_existing from public.messages where id = p_message_id;
  if found then
    if v_existing.room_id = p_room_id
       and v_existing.author_id = p_author_id
       and v_existing.content = p_content
       and coalesce(v_existing.reply_to_id, '00000000-0000-0000-0000-000000000000'::uuid)
           = coalesce(p_reply_to_id, '00000000-0000-0000-0000-000000000000'::uuid) then
      return next v_existing;
      return;
    end if;
    raise exception 'IDEMPOTENCY_CONFLICT' using errcode = '23505';
  end if;

  insert into public.messages (
    id, room_id, author_id, content, message_type, reply_to_id, client_id
  ) values (
    p_message_id, p_room_id, p_author_id, p_content, 'text', p_reply_to_id, p_message_id::text
  ) returning * into v_row;

  return next v_row;
end;
$$;

revoke all on function public.moderation_lock_acquire(text, uuid, integer) from public, anon, authenticated;
revoke all on function public.moderation_lock_release(text, uuid) from public, anon, authenticated;
revoke all on function public.moderated_message_insert(text, uuid, uuid, text, uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.moderation_lock_acquire(text, uuid, integer) to service_role;
grant execute on function public.moderation_lock_release(text, uuid) to service_role;
grant execute on function public.moderated_message_insert(text, uuid, uuid, text, uuid, text, uuid) to service_role;

-- The only write path becomes the authenticated server endpoint, which uses
-- the server-only service role after verifying the user's bearer, eligibility,
-- room and moderation decision. Reads remain governed by existing RLS.
revoke insert on public.messages from public, anon, authenticated;

commit;

-- Rollback: run only after the server endpoint is disabled or the owner has
-- explicitly accepted returning direct client INSERT capability. See the
-- guarded rollback file; it restores authenticated INSERT only and never
-- changes RLS or grants INSERT to anon.
