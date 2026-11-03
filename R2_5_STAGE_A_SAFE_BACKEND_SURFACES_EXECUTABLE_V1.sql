-- CHACTIVO V2 R2_5 STAGE A production executable candidate V1
-- Adds safe read surfaces only. Does not retire raw reads or deploy callers.
BEGIN;
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='30s';
SET LOCAL idle_in_transaction_session_timeout='60s';
SELECT pg_advisory_xact_lock(20251025);
DO $guard$
BEGIN
  IF current_database() <> 'postgres' OR current_setting('server_version_num') <> '170006' THEN RAISE EXCEPTION 'R2_5_STAGE_A_WRONG_DATABASE_OR_VERSION'; END IF;
  IF to_regclass('public.profiles')::oid <> 17608 OR to_regclass('public.room_presence')::oid <> 18284 OR to_regclass('public.blocks')::oid <> 18316 THEN RAISE EXCEPTION 'R2_5_STAGE_A_RELATION_IDENTITY_DRIFT'; END IF;
  IF to_regprocedure('public.r25_safe_profile_read(uuid,uuid)') IS NOT NULL OR to_regprocedure('public.r25_safe_presence_read(uuid)') IS NOT NULL THEN RAISE EXCEPTION 'R2_5_STAGE_A_SAFE_SURFACE_COLLISION'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.profiles'::regclass AND polname='profiles_public_read') THEN RAISE EXCEPTION 'R2_5_STAGE_A_PROFILES_RAW_POLICY_MISSING'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.room_presence'::regclass AND polname='room_presence_select_public') THEN RAISE EXCEPTION 'R2_5_STAGE_A_RAW_PRESENCE_POLICY_MISSING'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='is_conversation_member' AND pg_get_function_identity_arguments(p.oid)='target_conversation_id uuid, target_user_id uuid') THEN RAISE EXCEPTION 'R2_5_STAGE_A_B01_MISSING'; END IF;
  IF encode(sha256(convert_to(replace((SELECT prosrc FROM pg_proc WHERE oid='public.respond_private_request(uuid,boolean)'::regprocedure),E'\r\n',E'\n'),'UTF8')),'hex') <> 'd58fa2aab615c38e18c763478f1db7627e65db6133eb9487e50e85c697de75a7' THEN RAISE EXCEPTION 'R2_5_STAGE_A_R24_RESPOND_DRIFT'; END IF;
  IF encode(sha256(convert_to(replace((SELECT prosrc FROM pg_proc WHERE oid='public.send_private_message(uuid,text,text,text,text,text,text,integer,jsonb)'::regprocedure),E'\r\n',E'\n'),'UTF8')),'hex') <> '132f920a59ccf3e7e4a80c85d48640ecb419546f9e3f9b6f01a358d40ab0167f' THEN RAISE EXCEPTION 'R2_5_STAGE_A_R24_MESSAGE_DRIFT'; END IF;
  IF NOT has_table_privilege('authenticated','public.private_messages','UPDATE') OR NOT has_table_privilege('authenticated','public.private_messages','DELETE') THEN RAISE EXCEPTION 'R2_5_STAGE_A_R24_PRIVILEGE_DRIFT'; END IF;
  IF has_table_privilege('authenticated','public.private_requests','INSERT') OR has_table_privilege('authenticated','public.private_messages','INSERT') THEN RAISE EXCEPTION 'R2_5_STAGE_A_R24_DML_REOPENED'; END IF;
END $guard$;
LOCK TABLE public.profiles, public.room_presence, public.blocks IN SHARE ROW EXCLUSIVE MODE;
CREATE FUNCTION public.r25_safe_profile_read(viewer_id uuid, target_id uuid DEFAULT NULL)
RETURNS TABLE(id uuid, username text, display_name text, avatar_url text, pronouns text, age_range text, city text, bio text, interests text[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT p.id,p.username,p.display_name,p.avatar_url,p.pronouns,p.age_range,p.city,p.bio,p.interests
  FROM public.profiles p
  WHERE viewer_id = auth.uid()
    AND p.id = COALESCE(target_id,p.id)
    AND p.is_active = true
    AND (p.id = viewer_id OR p.profile_visible = true)
    AND NOT EXISTS (
      SELECT 1 FROM public.blocks b
      WHERE (b.blocker_id = viewer_id AND b.blocked_id = p.id)
         OR (b.blocker_id = p.id AND b.blocked_id = viewer_id)
    );
$function$;
ALTER FUNCTION public.r25_safe_profile_read(uuid,uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.r25_safe_profile_read(uuid,uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.r25_safe_profile_read(uuid,uuid) TO authenticated, service_role;
CREATE FUNCTION public.r25_safe_presence_read(viewer_id uuid)
RETURNS TABLE(user_id uuid, presence_state text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT rp.user_id,
    CASE WHEN rp.last_seen_at >= now()-interval '5 minutes' THEN 'ACTIVE_NOW'
         WHEN rp.last_seen_at >= now()-interval '15 minutes' THEN 'ACTIVE_RECENTLY'
         ELSE 'NO_STATUS' END
  FROM public.room_presence rp
  JOIN public.profiles p ON p.id = rp.user_id
  WHERE viewer_id = auth.uid()
    AND rp.user_id <> viewer_id
    AND p.is_active = true
    AND p.profile_visible = true
    AND NOT EXISTS (
      SELECT 1 FROM public.blocks b
      WHERE (b.blocker_id = viewer_id AND b.blocked_id = rp.user_id)
         OR (b.blocker_id = rp.user_id AND b.blocked_id = viewer_id)
    );
$function$;
ALTER FUNCTION public.r25_safe_presence_read(uuid) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.r25_safe_presence_read(uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.r25_safe_presence_read(uuid) TO authenticated, service_role;
DO $post$
BEGIN
  IF to_regprocedure('public.r25_safe_profile_read(uuid,uuid)') IS NULL OR to_regprocedure('public.r25_safe_presence_read(uuid)') IS NULL THEN RAISE EXCEPTION 'R2_5_STAGE_A_SURFACE_MISSING'; END IF;
  IF pg_get_function_result('public.r25_safe_profile_read(uuid,uuid)'::regprocedure) <> 'TABLE(id uuid, username text, display_name text, avatar_url text, pronouns text, age_range text, city text, bio text, interests text[])' THEN RAISE EXCEPTION 'R2_5_STAGE_A_PROFILE_CONTRACT'; END IF;
  IF pg_get_function_result('public.r25_safe_presence_read(uuid)'::regprocedure) <> 'TABLE(user_id uuid, presence_state text)' THEN RAISE EXCEPTION 'R2_5_STAGE_A_PRESENCE_CONTRACT'; END IF;
  IF has_function_privilege('anon','public.r25_safe_profile_read(uuid,uuid)'::regprocedure,'EXECUTE') OR has_function_privilege('anon','public.r25_safe_presence_read(uuid)'::regprocedure,'EXECUTE') THEN RAISE EXCEPTION 'R2_5_STAGE_A_ANON_EXPOSURE'; END IF;
  IF NOT has_function_privilege('authenticated','public.r25_safe_profile_read(uuid,uuid)'::regprocedure,'EXECUTE') OR NOT has_function_privilege('authenticated','public.r25_safe_presence_read(uuid)'::regprocedure,'EXECUTE') THEN RAISE EXCEPTION 'R2_5_STAGE_A_AUTH_EXECUTE_MISSING'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.profiles'::regclass AND polname='profiles_public_read') OR NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.room_presence'::regclass AND polname='room_presence_select_public') THEN RAISE EXCEPTION 'R2_5_STAGE_A_RAW_READ_CHANGED'; END IF;
END $post$;
COMMIT;
