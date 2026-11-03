-- ============================================================================
-- CH-01 A5.2 — ROLLBACK DELTA-AWARE (GENERADO DESDE MANIFIESTO; NO EDITAR A MANO)
-- ============================================================================
-- generado:            2026-10-20T14:54:27.589Z
-- migración revertida: supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql
-- manifiesto (pre):   2026-10-19T23:37:16.84039+00:00 · supabase/preflight/ch01_a52_pre_state_manifest.sql
-- project ref:        uvggszuvxdrdbaaedqyr
-- delta fingerprint:  192D96C69BC6910793D4DB1E563818E739B95CFC0FA8F4C57EDEE0CF8949E641
-- opciones:           allowColumnDrop=false allowTableDrop=false ackRlsRestore=false
--
-- Principio: revierte SÓLO el delta de Step 2.
--   objetos preexistentes detectados (no se eliminan): 9
--   realtime preservado:        messages, private_messages
--   realtime retirado:          message_reactions, private_message_receipts, room_presence, notifications
--   policies retiradas:         17
--   policies restauradas:       3
--   funciones retiradas:        8
--   funciones restauradas:      0
--   columnas a forward-fix:     29
--   tabla delta:                public.private_message_receipts
--
-- Toda la operación va en UNA transacción: cualquier excepción deja el
-- esquema exactamente como estaba antes de ejecutar este archivo.
-- ============================================================================
begin;

-- 0) GUARDAS DE DRIFT — fail-closed: el estado vivo debe ser el post-Step2
do $$
begin
    if btrim(regexp_replace(coalesce((select pg_get_triggerdef(t.oid) from pg_trigger t where t.tgrelid = to_regclass('public.profiles') and t.tgname = 'profiles_protect_system_fields' and not t.tgisinternal), ''), '\s+', ' ', 'g')) is distinct from 'CREATE TRIGGER profiles_protect_system_fields BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION protect_profile_system_fields()' then
        raise exception 'A52_ROLLBACK_DRIFT: trigger profiles.profiles_protect_system_fields difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_functiondef(to_regprocedure('public.is_conversation_member(uuid, uuid)')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE OR REPLACE FUNCTION public.is_conversation_member(target_conversation_id uuid, target_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SET search_path TO ''public'' AS $function$ select exists ( select 1 from public.conversation_members cm where cm.conversation_id = target_conversation_id and cm.user_id = coalesce(target_user_id, auth.uid()) and cm.left_at is null ); $function$' then
        raise exception 'A52_ROLLBACK_DRIFT: public.is_conversation_member(uuid, uuid) difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_functiondef(to_regprocedure('public.get_or_create_direct_conversation(uuid)')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE OR REPLACE FUNCTION public.get_or_create_direct_conversation(target_user_id uuid) RETURNS TABLE(conversation_id uuid, created boolean) LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''public'', ''auth'', ''pg_temp'' AS $function$ declare actor_id uuid := auth.uid(); direct_key_value text; existing_id uuid; was_created boolean := false; begin if actor_id is null then raise exception ''NOT_AUTHENTICATED''; end if; if target_user_id is null or target_user_id = actor_id then raise exception ''SELF_CHAT_NOT_ALLOWED''; end if; if not exists (select 1 from public.profiles where id = target_user_id) then raise exception ''TARGET_USER_NOT_FOUND''; end if; if exists ( select 1 from public.blocks b where (b.blocker_id = actor_id and b.blocked_id = target_user_id) or (b.blocker_id = target_user_id and b.blocked_id = actor_id) ) then raise exception ''BLOCKED''; end if; direct_key_value := least(actor_id::text, target_user_id::text) || '':'' || greatest(actor_id::text, target_user_id::text); select c.id into existing_id from public.conversations c where c.kind = ''direct'' and c.direct_key = direct_key_value limit 1; if existing_id is null then begin insert into public.conversations (kind, direct_key, created_by) values (''direct'', direct_key_value, actor_id) returning id into existing_id; was_created := true; exception when unique_violation then select c.id into existing_id from public.conversations c where c.kind = ''direct'' and c.direct_key = direct_key_value limit 1; end; end if; if existing_id is null then raise exception ''CONVERSATION_CREATE_FAILED''; end if; insert into public.conversation_members (conversation_id, user_id, member_role) values (existing_id, actor_id, ''owner''), (existing_id, target_user_id, ''member'') on conflict (conversation_id, user_id) do update set left_at = null; return query select existing_id, was_created; end; $function$' then
        raise exception 'A52_ROLLBACK_DRIFT: public.get_or_create_direct_conversation(uuid) difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_functiondef(to_regprocedure('public.mark_private_message_receipts(uuid, uuid[], boolean)')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE OR REPLACE FUNCTION public.mark_private_message_receipts(target_conversation_id uuid, target_message_ids uuid[] DEFAULT ''{}''::uuid[], mark_read boolean DEFAULT false) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''public'', ''auth'', ''pg_temp'' AS $function$ declare actor_id uuid := auth.uid(); changed_count integer := 0; begin if actor_id is null then raise exception ''NOT_AUTHENTICATED''; end if; if not public.is_conversation_member(target_conversation_id, actor_id) then raise exception ''USER_NOT_CHAT_PARTICIPANT''; end if; insert into public.private_message_receipts (private_message_id, user_id, delivered_at, read_at) select pm.id, actor_id, now(), case when mark_read then now() else null end from public.private_messages pm where pm.conversation_id = target_conversation_id and pm.sender_id <> actor_id and pm.id = any(coalesce(target_message_ids, ''{}''::uuid[])) and pm.deleted_at is null on conflict (private_message_id, user_id) do update set delivered_at = coalesce(public.private_message_receipts.delivered_at, excluded.delivered_at), read_at = case when mark_read then coalesce(public.private_message_receipts.read_at, excluded.read_at) else public.private_message_receipts.read_at end; get diagnostics changed_count = row_count; if mark_read then update public.conversation_members set last_read_at = now() where conversation_id = target_conversation_id and user_id = actor_id and left_at is null; end if; return changed_count; end; $function$' then
        raise exception 'A52_ROLLBACK_DRIFT: public.mark_private_message_receipts(uuid, uuid[], boolean) difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_functiondef(to_regprocedure('public.mark_private_conversation_read(uuid)')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE OR REPLACE FUNCTION public.mark_private_conversation_read(target_conversation_id uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''public'', ''auth'', ''pg_temp'' AS $function$ declare actor_id uuid := auth.uid(); begin if actor_id is null then raise exception ''NOT_AUTHENTICATED''; end if; update public.conversation_members set last_read_at = now() where conversation_id = target_conversation_id and user_id = actor_id and left_at is null; if not found then raise exception ''USER_NOT_CHAT_PARTICIPANT''; end if; return true; end; $function$' then
        raise exception 'A52_ROLLBACK_DRIFT: public.mark_private_conversation_read(uuid) difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_functiondef(to_regprocedure('public.send_private_message(uuid, text, text, text, text, text, text, integer, jsonb)')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE OR REPLACE FUNCTION public.send_private_message(target_conversation_id uuid, target_client_id text, target_content text DEFAULT ''''::text, target_message_type text DEFAULT ''text''::text, target_media_path text DEFAULT NULL::text, target_media_bucket text DEFAULT NULL::text, target_media_mime text DEFAULT NULL::text, target_media_size integer DEFAULT NULL::integer, target_reply_to jsonb DEFAULT NULL::jsonb) RETURNS TABLE(message_id uuid, created_at timestamp with time zone, client_id text, inserted boolean) LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''public'', ''auth'', ''pg_temp'' AS $function$ declare actor_id uuid := auth.uid(); message_row public.private_messages%rowtype; normalized_type text := lower(coalesce(target_message_type, ''text'')); normalized_content text := btrim(coalesce(target_content, '''')); normalized_bucket text := nullif(btrim(coalesce(target_media_bucket, '''')), ''''); normalized_path text := nullif(btrim(coalesce(target_media_path, '''')), ''''); normalized_mime text := lower(nullif(btrim(coalesce(target_media_mime, '''')), '''')); normalized_reply jsonb := null; inserted_now boolean := false; begin if actor_id is null then raise exception ''NOT_AUTHENTICATED''; end if; if target_conversation_id is null then raise exception ''INVALID_CONVERSATION''; end if; if target_client_id is null or char_length(target_client_id) < 8 or char_length(target_client_id) > 160 then raise exception ''INVALID_CLIENT_ID''; end if; if normalized_type not in (''text'', ''image'') then raise exception ''INVALID_MESSAGE_TYPE''; end if; if not public.is_conversation_member(target_conversation_id, actor_id) then raise exception ''USER_NOT_CHAT_PARTICIPANT''; end if; if exists ( select 1 from public.blocks b where ( b.blocker_id = actor_id and b.blocked_id in (select cm.user_id from public.conversation_members cm where cm.conversation_id = target_conversation_id and cm.left_at is null and cm.user_id <> actor_id) ) or ( b.blocked_id = actor_id and b.blocker_id in (select cm.user_id from public.conversation_members cm where cm.conversation_id = target_conversation_id and cm.left_at is null and cm.user_id <> actor_id) ) ) then raise exception ''BLOCKED''; end if; if target_reply_to is not null then if jsonb_typeof(target_reply_to) <> ''object'' or nullif(btrim(target_reply_to ->> ''messageId''), '''') is null or char_length(target_reply_to ->> ''messageId'') > 120 then raise exception ''INVALID_REPLY''; end if; normalized_reply := jsonb_build_object( ''messageId'', left(btrim(target_reply_to ->> ''messageId''), 120), ''username'', left(coalesce(nullif(btrim(target_reply_to ->> ''username''), ''''), ''Usuario''), 80), ''content'', left(coalesce(target_reply_to ->> ''content'', ''''), 500), ''type'', left(coalesce(nullif(btrim(target_reply_to ->> ''type''), ''''), ''text''), 20) ); end if; if normalized_type = ''text'' then if normalized_content = '''' or char_length(normalized_content) > 2000 then raise exception ''INVALID_MESSAGE_CONTENT''; end if; normalized_bucket := null; normalized_path := null; normalized_mime := null; target_media_size := null; else if normalized_bucket <> ''chat-private'' or normalized_path is null or split_part(normalized_path, ''/'', 1) <> target_conversation_id::text or split_part(normalized_path, ''/'', 2) <> actor_id::text or normalized_mime not in (''image/jpeg'', ''image/png'', ''image/webp'') or target_media_size is null or target_media_size < 1 or target_media_size > 143360 then raise exception ''INVALID_PRIVATE_IMAGE''; end if; normalized_content := ''Imagen''; end if; insert into public.private_messages ( conversation_id, sender_id, client_id, content, message_type, media_path, media_bucket, media_mime, media_size, reply_to ) values ( target_conversation_id, actor_id, left(target_client_id, 160), normalized_content, normalized_type, normalized_path, normalized_bucket, normalized_mime, target_media_size, normalized_reply ) on conflict (conversation_id, sender_id, client_id) do nothing returning * into message_row; if message_row.id is null then select pm.* into message_row from public.private_messages pm where pm.conversation_id = target_conversation_id and pm.sender_id = actor_id and pm.client_id = left(target_client_id, 160) limit 1; if message_row.id is null then raise exception ''MESSAGE_INSERT_FAILED''; end if; else inserted_now := true; end if; if inserted_now then update public.conversations set last_message_id = message_row.id, last_message_at = message_row.created_at, last_message_preview = case when normalized_type = ''image'' then ''Imagen'' else left(normalized_content, 160) end, last_message_type = normalized_type, last_message_sender_id = actor_id, updated_at = now() where id = target_conversation_id; insert into public.private_message_receipts (private_message_id, user_id, delivered_at, read_at) select message_row.id, cm.user_id, case when cm.user_id = actor_id then now() else null end, case when cm.user_id = actor_id then now() else null end from public.conversation_members cm where cm.conversation_id = target_conversation_id and cm.left_at is null on conflict (private_message_id, user_id) do nothing; insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read) select cm.user_id, actor_id, ''private_message'', ''Nuevo mensaje privado'', case when normalized_type = ''image'' then ''Te enviaron una imagen.'' else left(normalized_content, 500) end, ''private_message'', message_row.id, false from public.conversation_members cm where cm.conversation_id = target_conversation_id and cm.left_at is null and cm.user_id <> actor_id; end if; return query select message_row.id, message_row.created_at, message_row.client_id, inserted_now; end; $function$' then
        raise exception 'A52_ROLLBACK_DRIFT: public.send_private_message(uuid, text, text, text, text, text, text, integer, jsonb) difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_functiondef(to_regprocedure('public.send_private_request(uuid, text)')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE OR REPLACE FUNCTION public.send_private_request(target_user_id uuid, request_message text DEFAULT NULL::text) RETURNS TABLE(request_id uuid, created boolean) LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''public'', ''auth'', ''pg_temp'' AS $function$ declare actor_id uuid := auth.uid(); existing_id uuid; new_id uuid; normalized_message text := nullif(left(btrim(coalesce(request_message, '''')), 500), ''''); begin if actor_id is null then raise exception ''NOT_AUTHENTICATED''; end if; if target_user_id is null or target_user_id = actor_id then raise exception ''SELF_REQUEST_NOT_ALLOWED''; end if; if not exists (select 1 from public.profiles where id = target_user_id) then raise exception ''TARGET_USER_NOT_FOUND''; end if; if exists ( select 1 from public.blocks b where (b.blocker_id = actor_id and b.blocked_id = target_user_id) or (b.blocker_id = target_user_id and b.blocked_id = actor_id) ) then raise exception ''BLOCKED''; end if; select r.id into existing_id from public.private_requests r where r.from_user_id = actor_id and r.to_user_id = target_user_id and r.status = ''pending'' limit 1; if existing_id is not null then return query select existing_id, false; return; end if; begin insert into public.private_requests (from_user_id, to_user_id, status, message) values (actor_id, target_user_id, ''pending'', normalized_message) returning id into new_id; exception when unique_violation then select r.id into new_id from public.private_requests r where r.from_user_id = actor_id and r.to_user_id = target_user_id and r.status = ''pending'' limit 1; return query select new_id, false; return; end; insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read) values ( target_user_id, actor_id, ''private_request'', ''Nueva invitación a privado'', coalesce(normalized_message, ''Alguien quiere conversar contigo en privado.''), ''private_request'', new_id, false ); return query select new_id, true; end; $function$' then
        raise exception 'A52_ROLLBACK_DRIFT: public.send_private_request(uuid, text) difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_functiondef(to_regprocedure('public.respond_private_request(uuid, boolean)')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE OR REPLACE FUNCTION public.respond_private_request(target_request_id uuid, accept_request boolean) RETURNS TABLE(accepted boolean, conversation_id uuid) LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''public'', ''auth'', ''pg_temp'' AS $function$ declare actor_id uuid := auth.uid(); request_row public.private_requests%rowtype; conversation_row record; next_conversation_id uuid := null; begin if actor_id is null then raise exception ''NOT_AUTHENTICATED''; end if; select r.* into request_row from public.private_requests r where r.id = target_request_id and r.to_user_id = actor_id for update; if request_row.id is null then raise exception ''REQUEST_NOT_FOUND''; end if; if request_row.status <> ''pending'' then raise exception ''REQUEST_NOT_PENDING''; end if; if not accept_request then update public.private_requests set status = ''rejected'', updated_at = now() where id = request_row.id; return query select false, null::uuid; return; end if; select * into conversation_row from public.get_or_create_direct_conversation(request_row.from_user_id); next_conversation_id := conversation_row.conversation_id; update public.private_requests set status = ''accepted'', conversation_id = next_conversation_id, updated_at = now() where id = request_row.id; insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read) values (request_row.from_user_id, actor_id, ''private_request_accepted'', ''Invitación aceptada'', ''Tu invitación a privado fue aceptada.'', ''conversation'', next_conversation_id, false); return query select true, next_conversation_id; end; $function$' then
        raise exception 'A52_ROLLBACK_DRIFT: public.respond_private_request(uuid, boolean) difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_functiondef(to_regprocedure('public.protect_profile_system_fields()')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE OR REPLACE FUNCTION public.protect_profile_system_fields() RETURNS trigger LANGUAGE plpgsql SET search_path TO ''public'' AS $function$ declare actor_role text := current_user; begin if actor_role not in (''anon'', ''authenticated'', ''authenticator'') then return new; end if; if tg_op = ''INSERT'' then if new.role is distinct from ''user'' or coalesce(new.verified, false) or coalesce(new.is_premium, false) then raise exception ''PROFILE_PRIVILEGED_FIELD_READONLY''; end if; return new; end if; if new.role is distinct from old.role or new.verified is distinct from old.verified or new.is_premium is distinct from old.is_premium then raise exception ''PROFILE_PRIVILEGED_FIELD_READONLY''; end if; return new; end; $function$' then
        raise exception 'A52_ROLLBACK_DRIFT: public.protect_profile_system_fields() difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'messages'
          and policyname = 'messages_select_public'
          and cmd = 'SELECT'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'anon,authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(deleted_at IS NULL)', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy messages.messages_select_public difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'messages'
          and policyname = 'messages_insert_self'
          and cmd = 'INSERT'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(author_id = auth.uid())', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy messages.messages_insert_self difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'messages'
          and policyname = 'messages_update_self'
          and cmd = 'UPDATE'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(author_id = auth.uid())', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(author_id = auth.uid())', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy messages.messages_update_self difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'messages'
          and policyname = 'messages_delete_self'
          and cmd = 'DELETE'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(author_id = auth.uid())', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy messages.messages_delete_self difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'message_reactions'
          and policyname = 'message_reactions_select_public'
          and cmd = 'SELECT'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'anon,authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(EXISTS ( SELECT 1
       FROM messages m
      WHERE ((m.id = message_reactions.message_id) AND (m.deleted_at IS NULL))))', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy message_reactions.message_reactions_select_public difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'message_reactions'
          and policyname = 'message_reactions_owner'
          and cmd = 'ALL'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(user_id = auth.uid())', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(user_id = auth.uid())', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy message_reactions.message_reactions_owner difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'conversations'
          and policyname = 'conversations_member_select'
          and cmd = 'SELECT'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('is_conversation_member(id, auth.uid())', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy conversations.conversations_member_select difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'conversations'
          and policyname = 'conversations_create_self'
          and cmd = 'INSERT'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(created_by = auth.uid())', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy conversations.conversations_create_self difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'conversation_members'
          and policyname = 'conversation_members_member_select'
          and cmd = 'SELECT'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('is_conversation_member(conversation_id, auth.uid())', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy conversation_members.conversation_members_member_select difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'conversation_members'
          and policyname = 'conversation_members_self_insert'
          and cmd = 'INSERT'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('((user_id = auth.uid()) AND ((EXISTS ( SELECT 1
       FROM conversations c
      WHERE ((c.id = conversation_members.conversation_id) AND (c.created_by = auth.uid())))) OR is_conversation_member(conversation_id, auth.uid())))', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy conversation_members.conversation_members_self_insert difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'conversation_members'
          and policyname = 'conversation_members_self_update'
          and cmd = 'UPDATE'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(user_id = auth.uid())', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(user_id = auth.uid())', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy conversation_members.conversation_members_self_update difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'private_messages'
          and policyname = 'private_messages_member_select'
          and cmd = 'SELECT'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(is_conversation_member(conversation_id, auth.uid()) AND (deleted_at IS NULL))', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy private_messages.private_messages_member_select difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'private_messages'
          and policyname = 'private_messages_member_insert'
          and cmd = 'INSERT'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('((sender_id = auth.uid()) AND is_conversation_member(conversation_id, auth.uid()))', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy private_messages.private_messages_member_insert difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'private_messages'
          and policyname = 'private_messages_sender_update'
          and cmd = 'UPDATE'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('((sender_id = auth.uid()) AND is_conversation_member(conversation_id, auth.uid()))', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('((sender_id = auth.uid()) AND is_conversation_member(conversation_id, auth.uid()))', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy private_messages.private_messages_sender_update difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'private_messages'
          and policyname = 'private_messages_sender_delete'
          and cmd = 'DELETE'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(sender_id = auth.uid())', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy private_messages.private_messages_sender_delete difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'private_message_receipts'
          and policyname = 'private_message_receipts_member_select'
          and cmd = 'SELECT'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('((user_id = auth.uid()) OR (EXISTS ( SELECT 1
       FROM private_messages pm
      WHERE ((pm.id = private_message_receipts.private_message_id) AND is_conversation_member(pm.conversation_id, auth.uid())))))', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy private_message_receipts.private_message_receipts_member_select difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'room_presence'
          and policyname = 'room_presence_select_public'
          and cmd = 'SELECT'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(auth.uid() IS NOT NULL)', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy room_presence.room_presence_select_public difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'room_presence'
          and policyname = 'room_presence_owner'
          and cmd = 'ALL'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(user_id = auth.uid())', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(user_id = auth.uid())', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy room_presence.room_presence_owner difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'notifications'
          and policyname = 'notifications_owner_select'
          and cmd = 'SELECT'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(user_id = auth.uid())', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy notifications.notifications_owner_select difiere del snapshot post-Step2';
      end if;
    if not exists (
        select 1 from pg_policies
        where schemaname = 'public'
          and tablename = 'notifications'
          and policyname = 'notifications_owner_update'
          and cmd = 'UPDATE'
          and array_to_string(array(select unnest(roles) order by 1), ',') = 'authenticated'
          and btrim(regexp_replace(coalesce(qual, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(user_id = auth.uid())', ''), '\s+', ' ', 'g'))
          and btrim(regexp_replace(coalesce(with_check, ''), '\s+', ' ', 'g')) = btrim(regexp_replace(coalesce('(user_id = auth.uid())', ''), '\s+', ' ', 'g'))
      ) then
        raise exception 'A52_ROLLBACK_DRIFT: policy notifications.notifications_owner_update difiere del snapshot post-Step2';
      end if;
    if (select coalesce(string_agg(t.k, ',' order by t.k), '')
          from (
            select case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end
                   || ':' || a.privilege_type || ':' ||
                   case when a.is_grantable then 'true' else 'false' end as k
            from pg_class c
            cross join lateral aclexplode(coalesce(
              c.relacl,
              acldefault('r', c.relowner)
            )) a
            where c.oid = to_regclass('public.conversations')
          ) t) is distinct from 'anon:DELETE:false,anon:INSERT:false,anon:MAINTAIN:false,anon:REFERENCES:false,anon:SELECT:false,anon:TRIGGER:false,anon:TRUNCATE:false,anon:UPDATE:false,authenticated:MAINTAIN:false,authenticated:REFERENCES:false,authenticated:SELECT:false,authenticated:TRIGGER:false,authenticated:TRUNCATE:false,postgres:DELETE:false,postgres:INSERT:false,postgres:MAINTAIN:false,postgres:REFERENCES:false,postgres:SELECT:false,postgres:TRIGGER:false,postgres:TRUNCATE:false,postgres:UPDATE:false,service_role:DELETE:false,service_role:INSERT:false,service_role:MAINTAIN:false,service_role:REFERENCES:false,service_role:SELECT:false,service_role:TRIGGER:false,service_role:TRUNCATE:false,service_role:UPDATE:false' then
        raise exception 'A52_ROLLBACK_DRIFT: ACL de public.conversations difiere del snapshot post-Step2';
      end if;
    if (select coalesce(string_agg(t.k, ',' order by t.k), '')
          from (
            select case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end
                   || ':' || a.privilege_type || ':' ||
                   case when a.is_grantable then 'true' else 'false' end as k
            from pg_class c
            cross join lateral aclexplode(coalesce(
              c.relacl,
              acldefault('r', c.relowner)
            )) a
            where c.oid = to_regclass('public.conversation_members')
          ) t) is distinct from 'anon:DELETE:false,anon:INSERT:false,anon:MAINTAIN:false,anon:REFERENCES:false,anon:SELECT:false,anon:TRIGGER:false,anon:TRUNCATE:false,anon:UPDATE:false,authenticated:MAINTAIN:false,authenticated:REFERENCES:false,authenticated:SELECT:false,authenticated:TRIGGER:false,authenticated:TRUNCATE:false,postgres:DELETE:false,postgres:INSERT:false,postgres:MAINTAIN:false,postgres:REFERENCES:false,postgres:SELECT:false,postgres:TRIGGER:false,postgres:TRUNCATE:false,postgres:UPDATE:false,service_role:DELETE:false,service_role:INSERT:false,service_role:MAINTAIN:false,service_role:REFERENCES:false,service_role:SELECT:false,service_role:TRIGGER:false,service_role:TRUNCATE:false,service_role:UPDATE:false' then
        raise exception 'A52_ROLLBACK_DRIFT: ACL de public.conversation_members difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_indexdef(to_regclass('public.private_messages_sender_created_idx')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE INDEX private_messages_sender_created_idx ON public.private_messages USING btree (sender_id, created_at DESC)' then
        raise exception 'A52_ROLLBACK_DRIFT: índice public.private_messages_sender_created_idx difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_indexdef(to_regclass('public.private_message_receipts_user_idx')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE INDEX private_message_receipts_user_idx ON public.private_message_receipts USING btree (user_id, read_at, delivered_at)' then
        raise exception 'A52_ROLLBACK_DRIFT: índice public.private_message_receipts_user_idx difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_indexdef(to_regclass('public.messages_room_author_client_uidx')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE UNIQUE INDEX messages_room_author_client_uidx ON public.messages USING btree (room_id, author_id, client_id) WHERE (client_id IS NOT NULL)' then
        raise exception 'A52_ROLLBACK_DRIFT: índice public.messages_room_author_client_uidx difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_indexdef(to_regclass('public.private_messages_conversation_sender_client_uidx')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE UNIQUE INDEX private_messages_conversation_sender_client_uidx ON public.private_messages USING btree (conversation_id, sender_id, client_id) WHERE (client_id IS NOT NULL)' then
        raise exception 'A52_ROLLBACK_DRIFT: índice public.private_messages_conversation_sender_client_uidx difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_indexdef(to_regclass('public.conversations_direct_key_uidx')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE UNIQUE INDEX conversations_direct_key_uidx ON public.conversations USING btree (direct_key) WHERE (direct_key IS NOT NULL)' then
        raise exception 'A52_ROLLBACK_DRIFT: índice public.conversations_direct_key_uidx difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce(pg_get_indexdef(to_regclass('public.private_requests_open_pair_idx')), ''), '\s+', ' ', 'g')) is distinct from 'CREATE UNIQUE INDEX private_requests_open_pair_idx ON public.private_requests USING btree (from_user_id, to_user_id) WHERE (status = ''pending''::text)' then
        raise exception 'A52_ROLLBACK_DRIFT: índice public.private_requests_open_pair_idx difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce((select pg_get_constraintdef(c.oid) from pg_constraint c where c.conrelid = to_regclass('public.messages') and c.conname = 'messages_author_id_fkey'), ''), '\s+', ' ', 'g')) is distinct from 'FOREIGN KEY (author_id) REFERENCES profiles(id) ON DELETE CASCADE' then
        raise exception 'A52_ROLLBACK_DRIFT: constraint messages.messages_author_id_fkey difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce((select pg_get_constraintdef(c.oid) from pg_constraint c where c.conrelid = to_regclass('public.private_messages') and c.conname = 'private_messages_sender_id_fkey'), ''), '\s+', ' ', 'g')) is distinct from 'FOREIGN KEY (sender_id) REFERENCES profiles(id) ON DELETE CASCADE' then
        raise exception 'A52_ROLLBACK_DRIFT: constraint private_messages.private_messages_sender_id_fkey difiere del snapshot post-Step2';
      end if;
    if btrim(regexp_replace(coalesce((select pg_get_constraintdef(c.oid) from pg_constraint c where c.conrelid = to_regclass('public.conversations') and c.conname = 'conversations_last_message_sender_id_fkey'), ''), '\s+', ' ', 'g')) is distinct from 'FOREIGN KEY (last_message_sender_id) REFERENCES profiles(id) ON DELETE SET NULL' then
        raise exception 'A52_ROLLBACK_DRIFT: constraint conversations.conversations_last_message_sender_id_fkey difiere del snapshot post-Step2';
      end if;
end $$;

-- 1) REALTIME — sólo se retira lo que Step 2 añadió
--    preservadas (was_member_before_step2 = true): messages, private_messages
--    retirables (was_member_before_step2 = false): message_reactions, private_message_receipts, room_presence, notifications
do $$
declare
  v_table text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array array['message_reactions', 'private_message_receipts', 'room_presence', 'notifications'] loop
      if exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = v_table) then
        execute format('alter publication supabase_realtime drop table public.%I', v_table);
      end if;
    end loop;
  end if;
end $$;

-- 1b) TRIGGERS — se eliminan antes que sus funciones (dependencia)
drop trigger if exists profiles_protect_system_fields on public.profiles;

-- 2) FUNCIONES — firmas exactas; se restaura la definición previa exacta
-- public.is_conversation_member(uuid, uuid): NO existía antes de Step 2 → se elimina
-- public.get_or_create_direct_conversation(uuid): NO existía antes de Step 2 → se elimina
-- public.mark_private_message_receipts(uuid, uuid[], boolean): NO existía antes de Step 2 → se elimina
-- public.mark_private_conversation_read(uuid): NO existía antes de Step 2 → se elimina
-- public.send_private_message(uuid, text, text, text, text, text, text, integer, jsonb): NO existía antes de Step 2 → se elimina
-- public.send_private_message(uuid, text, text, text, text, text, text, integer): ausente antes de Step 2 → nada que restaurar
-- public.send_private_request(uuid, text): NO existía antes de Step 2 → se elimina
-- public.respond_private_request(uuid, boolean): NO existía antes de Step 2 → se elimina
-- public.protect_profile_system_fields(): NO existía antes de Step 2 → se elimina

-- 3) POLICIES — created → drop; replaced → restauración exacta
drop policy if exists messages_select_public on public.messages;
drop policy if exists messages_insert_self on public.messages;
drop policy if exists messages_update_self on public.messages;
drop policy if exists messages_delete_self on public.messages;
drop policy if exists message_reactions_select_public on public.message_reactions;
drop policy if exists message_reactions_owner on public.message_reactions;
drop policy if exists conversations_member_select on public.conversations;
drop policy if exists conversations_create_self on public.conversations;
-- conversations.conversations_owner_update: preexistente e idéntica tras Step 2 → sin cambios
drop policy if exists conversation_members_member_select on public.conversation_members;
-- conversation_members.conversation_members_self_insert: preexistente MODIFICADA por Step 2 → ALTER POLICY (sin drop)
alter policy conversation_members_self_insert on public.conversation_members
  with check (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM conversations c
  WHERE ((c.id = conversation_members.conversation_id) AND (c.created_by = auth.uid()))))));
-- conversation_members.conversation_members_self_update: preexistente MODIFICADA por Step 2 → ALTER POLICY (sin drop)
alter policy conversation_members_self_update on public.conversation_members
  using (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM conversations c
  WHERE ((c.id = conversation_members.conversation_id) AND (c.created_by = auth.uid()))))))
  with check (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM conversations c
  WHERE ((c.id = conversation_members.conversation_id) AND (c.created_by = auth.uid()))))));
drop policy if exists private_messages_member_select on public.private_messages;
-- private_messages.private_messages_member_insert: preexistente MODIFICADA por Step 2 → ALTER POLICY (sin drop)
alter policy private_messages_member_insert on public.private_messages
  with check (((author_id = auth.uid()) AND is_conversation_member(conversation_id)));
drop policy if exists private_messages_sender_update on public.private_messages;
drop policy if exists private_messages_sender_delete on public.private_messages;
drop policy if exists private_message_receipts_member_select on public.private_message_receipts;
drop policy if exists room_presence_select_public on public.room_presence;
drop policy if exists room_presence_owner on public.room_presence;
drop policy if exists notifications_owner_select on public.notifications;
drop policy if exists notifications_owner_update on public.notifications;

-- 2b) FUNCIONES CREADAS POR STEP 2 — se eliminan tras retirar policies dependientes
drop function if exists public.is_conversation_member(uuid, uuid);
drop function if exists public.get_or_create_direct_conversation(uuid);
drop function if exists public.mark_private_message_receipts(uuid, uuid[], boolean);
drop function if exists public.mark_private_conversation_read(uuid);
drop function if exists public.send_private_message(uuid, text, text, text, text, text, text, integer, jsonb);
drop function if exists public.send_private_request(uuid, text);
drop function if exists public.respond_private_request(uuid, boolean);
drop function if exists public.protect_profile_system_fields();

-- 4) ACL DE TABLA — Step 2 revoca insert/update/delete a authenticated
-- public.messages: ACL idéntica tras Step 2 → sin cambios
-- public.conversations: se restaura la ACL previa exacta
revoke all on table public.conversations from public, anon, authenticated;
grant insert on table public.conversations to "postgres";
grant select on table public.conversations to "postgres";
grant update on table public.conversations to "postgres";
grant delete on table public.conversations to "postgres";
grant truncate on table public.conversations to "postgres";
grant references on table public.conversations to "postgres";
grant trigger on table public.conversations to "postgres";
grant maintain on table public.conversations to "postgres";
grant insert on table public.conversations to "anon";
grant select on table public.conversations to "anon";
grant update on table public.conversations to "anon";
grant delete on table public.conversations to "anon";
grant truncate on table public.conversations to "anon";
grant references on table public.conversations to "anon";
grant trigger on table public.conversations to "anon";
grant maintain on table public.conversations to "anon";
grant insert on table public.conversations to "authenticated";
grant select on table public.conversations to "authenticated";
grant update on table public.conversations to "authenticated";
grant delete on table public.conversations to "authenticated";
grant truncate on table public.conversations to "authenticated";
grant references on table public.conversations to "authenticated";
grant trigger on table public.conversations to "authenticated";
grant maintain on table public.conversations to "authenticated";
grant insert on table public.conversations to "service_role";
grant select on table public.conversations to "service_role";
grant update on table public.conversations to "service_role";
grant delete on table public.conversations to "service_role";
grant truncate on table public.conversations to "service_role";
grant references on table public.conversations to "service_role";
grant trigger on table public.conversations to "service_role";
grant maintain on table public.conversations to "service_role";
-- public.conversation_members: se restaura la ACL previa exacta
revoke all on table public.conversation_members from public, anon, authenticated;
grant insert on table public.conversation_members to "postgres";
grant select on table public.conversation_members to "postgres";
grant update on table public.conversation_members to "postgres";
grant delete on table public.conversation_members to "postgres";
grant truncate on table public.conversation_members to "postgres";
grant references on table public.conversation_members to "postgres";
grant trigger on table public.conversation_members to "postgres";
grant maintain on table public.conversation_members to "postgres";
grant insert on table public.conversation_members to "anon";
grant select on table public.conversation_members to "anon";
grant update on table public.conversation_members to "anon";
grant delete on table public.conversation_members to "anon";
grant truncate on table public.conversation_members to "anon";
grant references on table public.conversation_members to "anon";
grant trigger on table public.conversation_members to "anon";
grant maintain on table public.conversation_members to "anon";
grant insert on table public.conversation_members to "authenticated";
grant select on table public.conversation_members to "authenticated";
grant update on table public.conversation_members to "authenticated";
grant delete on table public.conversation_members to "authenticated";
grant truncate on table public.conversation_members to "authenticated";
grant references on table public.conversation_members to "authenticated";
grant trigger on table public.conversation_members to "authenticated";
grant maintain on table public.conversation_members to "authenticated";
grant insert on table public.conversation_members to "service_role";
grant select on table public.conversation_members to "service_role";
grant update on table public.conversation_members to "service_role";
grant delete on table public.conversation_members to "service_role";
grant truncate on table public.conversation_members to "service_role";
grant references on table public.conversation_members to "service_role";
grant trigger on table public.conversation_members to "service_role";
grant maintain on table public.conversation_members to "service_role";
-- public.private_message_receipts: tabla ausente antes de Step 2 → no hay ACL que restaurar

-- 5) ÍNDICES — sólo se eliminan los creados por Step 2
-- public.messages_room_created_idx: preexistente e idéntico tras Step 2 → sin cambios
-- public.messages_author_created_idx: preexistente e idéntico tras Step 2 → sin cambios
-- public.private_messages_conversation_created_idx: preexistente e idéntico tras Step 2 → sin cambios
drop index if exists public.private_messages_sender_created_idx;
-- public.conversation_members_user_idx: preexistente e idéntico tras Step 2 → sin cambios
drop index if exists public.private_message_receipts_user_idx;
drop index if exists public.messages_room_author_client_uidx;
drop index if exists public.private_messages_conversation_sender_client_uidx;
drop index if exists public.conversations_direct_key_uidx;
drop index if exists public.private_requests_open_pair_idx;

-- 6) CONSTRAINTS — sólo se eliminan las creadas por Step 2
alter table public.messages drop constraint if exists messages_author_id_fkey;
alter table public.private_messages drop constraint if exists private_messages_sender_id_fkey;
alter table public.conversations drop constraint if exists conversations_last_message_sender_id_fkey;

-- 7) RLS — restaura enabled / forced previos (exactitud de estado)
-- public.messages: RLS sin cambios → no se toca
-- public.message_reactions: RLS sin cambios → no se toca
-- public.conversations: RLS sin cambios → no se toca
-- public.conversation_members: RLS sin cambios → no se toca
-- public.private_messages: RLS sin cambios → no se toca
-- public.private_message_receipts: tabla ausente antes de Step 2 → no hay RLS previo que restaurar
-- public.room_presence: RLS sin cambios → no se toca
-- public.notifications: RLS sin cambios → no se toca

-- 8) COLUMNAS — FORWARD-FIX por defecto; las preexistentes nunca se eliminan
-- messages.client_id: preexistente sin cambios de atributos → no se toca
-- FORWARD_FIX_ONLY messages.deleted_at: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY messages.edited_at: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY messages.media_path: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY messages.media_bucket: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY messages.media_mime: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY messages.media_size: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY profiles.is_premium: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY profiles.verified: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY profiles.role: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY profiles.profile_visible: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY conversations.kind: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY conversations.direct_key: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY conversations.last_message_id: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY conversations.last_message_at: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY conversations.last_message_preview: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY conversations.last_message_type: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY conversations.last_message_sender_id: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY conversation_members.left_at: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY conversation_members.muted: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY private_messages.sender_id: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY private_messages.client_id: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY private_messages.reply_to: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY private_messages.deleted_at: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY private_messages.edited_at: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY private_messages.media_path: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY private_messages.media_bucket: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY private_messages.media_mime: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY private_messages.media_size: creada por Step 2; no se elimina por defecto
-- FORWARD_FIX_ONLY private_requests.conversation_id: creada por Step 2; no se elimina por defecto

-- 9) TABLAS — sólo se elimina la tabla creada por Step 2 y sólo con evidencia
-- FORWARD_FIX_ONLY public.private_message_receipts: ausente antes de Step 2, pero el drop exige autorización explícita

commit;
