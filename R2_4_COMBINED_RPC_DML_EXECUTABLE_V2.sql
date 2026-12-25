-- R2_4 combined LOCAL/PRODUCTION-BOUND CANDIDATE; no automatic apply.
BEGIN;
SET LOCAL lock_timeout='3s'; SET LOCAL statement_timeout='30s'; SET LOCAL idle_in_transaction_session_timeout='60s';
SELECT pg_advisory_xact_lock(20482404);
DO $guard$
BEGIN
  IF current_database() <> 'postgres' OR current_setting('server_version_num') <> '170006' THEN RAISE EXCEPTION 'R2_4_COMBINED_WRONG_DATABASE_OR_VERSION'; END IF;
  IF to_regclass('public.private_requests')::oid <> 18082 OR to_regclass('public.private_messages')::oid <> 18054 THEN RAISE EXCEPTION 'R2_4_COMBINED_WRONG_RELATION_OID'; END IF;
  IF md5(replace(pg_get_functiondef('public.respond_private_request(uuid,boolean)'::regprocedure), E'\r\n', E'\n')) <> '597f750a610b812122fc5ecc7b2fe966' THEN RAISE EXCEPTION 'R2_4_COMBINED_RESPOND_PRESTATE_DRIFT'; END IF;
  IF md5(replace(pg_get_functiondef('public.send_private_message(uuid,text,text,text,text,text,text,integer,jsonb)'::regprocedure), E'\r\n', E'\n')) <> 'dfe81bf1ae5f2b09abf41e4ebe17d173' THEN RAISE EXCEPTION 'R2_4_COMBINED_MESSAGE_PRESTATE_DRIFT'; END IF;
  IF md5(replace(pg_get_functiondef('public.send_private_request(uuid,text)'::regprocedure), E'\r\n', E'\n')) <> 'fe6118766be17a39e064f728d140366c' THEN RAISE EXCEPTION 'R2_4_COMBINED_SEND_REQUEST_DRIFT'; END IF;
  IF NOT has_table_privilege('anon','public.private_requests','INSERT') OR NOT has_table_privilege('authenticated','public.private_requests','INSERT') OR NOT has_table_privilege('anon','public.private_messages','INSERT') OR NOT has_table_privilege('authenticated','public.private_messages','INSERT') THEN RAISE EXCEPTION 'R2_4_COMBINED_DML_PRESTATE_DRIFT'; END IF;
END $guard$;

CREATE OR REPLACE FUNCTION public.respond_private_request(target_request_id uuid, accept_request boolean)
 RETURNS TABLE(accepted boolean, conversation_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
declare
  actor_id uuid := auth.uid();
  request_row public.private_requests%rowtype;
  direct_key_value text;
  next_conversation_id uuid;
begin
  if actor_id is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select r.* into request_row
  from public.private_requests r
  where r.id = target_request_id and r.to_user_id = actor_id
  for update;
  if request_row.id is null then raise exception 'REQUEST_NOT_FOUND'; end if;
  if request_row.status <> 'pending' then raise exception 'REQUEST_NOT_PENDING'; end if;

  if not accept_request then
    update public.private_requests
    set status = 'declined', updated_at = now()
    where id = request_row.id and status = 'pending';
    if not found then raise exception 'REQUEST_NOT_PENDING'; end if;
    return query select false, null::uuid;
    return;
  end if;

  direct_key_value := least(actor_id::text, request_row.from_user_id::text) || ':' || greatest(actor_id::text, request_row.from_user_id::text);
  select c.id into next_conversation_id
  from public.conversations c
  where c.kind = 'direct' and c.direct_key = direct_key_value
  for update;
  if next_conversation_id is null then
    begin
      insert into public.conversations (kind, direct_key, created_by)
      values ('direct', direct_key_value, actor_id)
      returning id into next_conversation_id;
    exception when unique_violation then
      select c.id into next_conversation_id
      from public.conversations c
      where c.kind = 'direct' and c.direct_key = direct_key_value
      for update;
    end;
  end if;
  if next_conversation_id is null then raise exception 'CONVERSATION_CREATE_FAILED'; end if;

  insert into public.conversation_members (conversation_id, user_id, member_role)
  values (next_conversation_id, actor_id, 'owner'),
         (next_conversation_id, request_row.from_user_id, 'member')
  on conflict on constraint conversation_members_pkey do update set left_at = null;

  update public.private_requests
  set status = 'accepted', conversation_id = next_conversation_id, updated_at = now()
  where id = request_row.id and status = 'pending';
  if not found then raise exception 'REQUEST_NOT_PENDING'; end if;

  insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read)
  values (request_row.from_user_id, actor_id, 'private_request_accepted', 'Invitación aceptada', 'Tu invitación a privado fue aceptada.', 'conversation', next_conversation_id, false);
  return query select true, next_conversation_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.send_private_message(target_conversation_id uuid, target_client_id text, target_content text DEFAULT ''::text, target_message_type text DEFAULT 'text'::text, target_media_path text DEFAULT NULL::text, target_media_bucket text DEFAULT NULL::text, target_media_mime text DEFAULT NULL::text, target_media_size integer DEFAULT NULL::integer, target_reply_to jsonb DEFAULT NULL::jsonb)
 RETURNS TABLE(message_id uuid, created_at timestamp with time zone, client_id text, inserted boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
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
  if exists (select 1 from public.blocks b where (b.blocker_id = actor_id and b.blocked_id in (select cm.user_id from public.conversation_members cm where cm.conversation_id = target_conversation_id and cm.left_at is null and cm.user_id <> actor_id)) or (b.blocked_id = actor_id and b.blocker_id in (select cm.user_id from public.conversation_members cm where cm.conversation_id = target_conversation_id and cm.left_at is null and cm.user_id <> actor_id))) then raise exception 'BLOCKED'; end if;
  if target_reply_to is not null then
    if jsonb_typeof(target_reply_to) <> 'object' or nullif(btrim(target_reply_to ->> 'messageId'), '') is null or char_length(target_reply_to ->> 'messageId') > 120 then raise exception 'INVALID_REPLY'; end if;
    normalized_reply := jsonb_build_object('messageId', left(btrim(target_reply_to ->> 'messageId'), 120), 'username', left(coalesce(nullif(btrim(target_reply_to ->> 'username'), ''), 'Usuario'), 80), 'content', left(coalesce(target_reply_to ->> 'content', ''), 500), 'type', left(coalesce(nullif(btrim(target_reply_to ->> 'type'), ''), 'text'), 20));
  end if;
  if normalized_type = 'text' then
    if normalized_content = '' or char_length(normalized_content) > 2000 then raise exception 'INVALID_MESSAGE_CONTENT'; end if;
    normalized_bucket := null; normalized_path := null; normalized_mime := null; target_media_size := null;
  else
    if normalized_bucket <> 'chat-private' or normalized_path is null or split_part(normalized_path, '/', 1) <> target_conversation_id::text or split_part(normalized_path, '/', 2) <> actor_id::text or normalized_mime not in ('image/jpeg', 'image/png', 'image/webp') or target_media_size is null or target_media_size < 1 or target_media_size > 143360 then raise exception 'INVALID_PRIVATE_IMAGE'; end if;
    normalized_content := 'Imagen';
  end if;
  begin
    insert into public.private_messages (conversation_id, author_id, sender_id, client_id, content, message_type, media_path, media_bucket, media_mime, media_size, reply_to)
    values (target_conversation_id, actor_id, actor_id, left(target_client_id, 160), normalized_content, normalized_type, normalized_path, normalized_bucket, normalized_mime, target_media_size, normalized_reply)
    returning * into message_row;
  exception when unique_violation then
    message_row.id := null;
  end;
  if message_row.id is null then
    select pm.* into message_row from public.private_messages pm where pm.conversation_id = target_conversation_id and pm.sender_id = actor_id and pm.client_id = left(target_client_id, 160) limit 1;
    if message_row.id is null then raise exception 'MESSAGE_INSERT_FAILED'; end if;
  else
    inserted_now := true;
  end if;
  if inserted_now then
    update public.conversations set last_message_id = message_row.id, last_message_at = message_row.created_at, last_message_preview = case when normalized_type = 'image' then 'Imagen' else left(normalized_content, 160) end, last_message_type = normalized_type, last_message_sender_id = actor_id, updated_at = now() where id = target_conversation_id;
    insert into public.private_message_receipts (private_message_id, user_id, delivered_at, read_at)
    select message_row.id, cm.user_id, case when cm.user_id = actor_id then now() else null end, case when cm.user_id = actor_id then now() else null end from public.conversation_members cm where cm.conversation_id = target_conversation_id and cm.left_at is null on conflict (private_message_id, user_id) do nothing;
    insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read)
    select cm.user_id, actor_id, 'private_message', 'Nuevo mensaje privado', case when normalized_type = 'image' then 'Te enviaron una imagen.' else left(normalized_content, 500) end, 'private_message', message_row.id, false from public.conversation_members cm where cm.conversation_id = target_conversation_id and cm.left_at is null and cm.user_id <> actor_id;
  end if;
  return query select message_row.id, message_row.created_at, message_row.client_id, inserted_now;
end;
$function$;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.private_requests FROM anon, authenticated;
REVOKE INSERT ON TABLE public.private_messages FROM anon, authenticated;
DO $post$
BEGIN
  IF md5(replace(pg_get_functiondef('public.respond_private_request(uuid,boolean)'::regprocedure), E'\r\n', E'\n')) <> '475a2f4854d1f22aaa946ab47aa5bc3e' THEN RAISE EXCEPTION 'R2_4_COMBINED_RESPOND_POSTSTATE'; END IF;
  IF md5(replace(pg_get_functiondef('public.send_private_message(uuid,text,text,text,text,text,text,integer,jsonb)'::regprocedure), E'\r\n', E'\n')) <> '172d1c8e531250c4fdcc8e4b416b744a' THEN RAISE EXCEPTION 'R2_4_COMBINED_MESSAGE_POSTSTATE'; END IF;
  IF has_table_privilege('anon','public.private_requests','INSERT') OR has_table_privilege('anon','public.private_requests','UPDATE') OR has_table_privilege('anon','public.private_requests','DELETE') OR has_table_privilege('authenticated','public.private_requests','INSERT') OR has_table_privilege('authenticated','public.private_requests','UPDATE') OR has_table_privilege('authenticated','public.private_requests','DELETE') OR has_table_privilege('anon','public.private_messages','INSERT') OR has_table_privilege('authenticated','public.private_messages','INSERT') THEN RAISE EXCEPTION 'R2_4_COMBINED_DML_POSTSTATE'; END IF;
  IF NOT has_table_privilege('service_role','public.private_requests','INSERT') OR NOT has_table_privilege('postgres','public.private_requests','INSERT') OR NOT has_table_privilege('authenticated','public.private_messages','UPDATE') OR NOT has_table_privilege('authenticated','public.private_messages','DELETE') THEN RAISE EXCEPTION 'R2_4_COMBINED_PRESERVED_PRIVILEGE_DRIFT'; END IF;
END $post$;

COMMIT;
