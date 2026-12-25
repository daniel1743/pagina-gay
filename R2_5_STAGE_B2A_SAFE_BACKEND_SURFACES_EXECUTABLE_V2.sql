-- CHACTIVO V2 R2_5 STAGE B2A production executable candidate V2
-- Adds the two remaining safe backend read surfaces only:
--   public.r25_safe_profile_list(viewer_id, search_text, city_filter,
--                                after_username, after_id, page_size)
--   public.r25_safe_top_participants(viewer_id, room_id, result_limit)
-- Does not retire raw reads, does not deploy callers, does not modify the
-- Stage A surfaces, does not touch R2_4/R2_2/R2_1/B01/PUBLIC_USERS_P0 objects.
-- Every guard fails closed: any unexpected prestate aborts the transaction.
--
-- V2 authorized delta (B2A_D1_INACTIVE_PROFILE_EXCLUSION): r25_safe_top_participants
-- now also requires profiles.is_active = true, so a recently deactivated account
-- with fresh room_presence data is no longer temporarily discoverable.
-- Nothing else differs from V1.
BEGIN;
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='30s';
SET LOCAL idle_in_transaction_session_timeout='60s';
SELECT pg_advisory_xact_lock(20251025);
DO $guard$
BEGIN
  IF current_database() <> 'postgres' OR current_setting('server_version_num') <> '170006' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_WRONG_DATABASE_OR_VERSION'; END IF;
  IF to_regclass('public.profiles')::oid <> 17608 OR to_regclass('public.room_presence')::oid <> 18284 OR to_regclass('public.blocks')::oid <> 18316 OR to_regclass('public.messages')::oid <> 17508 THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_RELATION_IDENTITY_DRIFT'; END IF;
  IF to_regprocedure('public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)') IS NOT NULL OR to_regprocedure('public.r25_safe_top_participants(uuid,text,integer)') IS NOT NULL THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_SURFACE_COLLISION'; END IF;
  IF to_regprocedure('public.r25_safe_profile_read(uuid,uuid)') IS NULL OR to_regprocedure('public.r25_safe_presence_read(uuid)') IS NULL THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_STAGE_A_SURFACE_MISSING'; END IF;
  IF (SELECT encode(sha256(convert_to(concat_ws(E'\x1f',n.nspname,p.proname,pg_get_function_identity_arguments(p.oid),pg_get_function_result(p.oid),l.lanname,ro.rolname,p.prosecdef::text,p.provolatile,p.proparallel,p.proisstrict,p.proleakproof,p.proretset,coalesce(array_to_string(p.proconfig,E'\x1e'),''),replace(replace(coalesce(p.prosrc,''),E'\r\n',E'\n'),E'\r',E'\n'),coalesce(array_to_string(p.proacl,E'\x1e'),''),array_to_string(ARRAY(SELECT r.rolname||'='||has_function_privilege(r.oid,p.oid,'EXECUTE')::text FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role','postgres') ORDER BY r.rolname),E'\x1e')),'UTF8')),'hex') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang JOIN pg_roles ro ON ro.oid=p.proowner WHERE p.oid='public.r25_safe_profile_read(uuid,uuid)'::regprocedure) <> '7194f9d7ae6823b1e5f3b9fb3ad87617c48c65e16d8e3880d42c02c5a73fcc72' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_STAGE_A_PROFILE_FINGERPRINT_DRIFT'; END IF;
  IF (SELECT encode(sha256(convert_to(concat_ws(E'\x1f',n.nspname,p.proname,pg_get_function_identity_arguments(p.oid),pg_get_function_result(p.oid),l.lanname,ro.rolname,p.prosecdef::text,p.provolatile,p.proparallel,p.proisstrict,p.proleakproof,p.proretset,coalesce(array_to_string(p.proconfig,E'\x1e'),''),replace(replace(coalesce(p.prosrc,''),E'\r\n',E'\n'),E'\r',E'\n'),coalesce(array_to_string(p.proacl,E'\x1e'),''),array_to_string(ARRAY(SELECT r.rolname||'='||has_function_privilege(r.oid,p.oid,'EXECUTE')::text FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role','postgres') ORDER BY r.rolname),E'\x1e')),'UTF8')),'hex') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang JOIN pg_roles ro ON ro.oid=p.proowner WHERE p.oid='public.r25_safe_presence_read(uuid)'::regprocedure) <> '780fa3f7e48ae2dd2960a47d35ee3097c18a205300e30e11ba56b091985014d6' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_STAGE_A_PRESENCE_FINGERPRINT_DRIFT'; END IF;
  IF (SELECT encode(sha256(convert_to(concat_ws(E'\x1f',n.nspname,p.proname,pg_get_function_identity_arguments(p.oid),pg_get_function_result(p.oid),l.lanname,ro.rolname,p.prosecdef::text,p.provolatile,p.proparallel,p.proisstrict,p.proleakproof,p.proretset,coalesce(array_to_string(p.proconfig,E'\x1e'),''),replace(replace(coalesce(p.prosrc,''),E'\r\n',E'\n'),E'\r',E'\n'),coalesce(array_to_string(p.proacl,E'\x1e'),''),array_to_string(ARRAY(SELECT r.rolname||'='||has_function_privilege(r.oid,p.oid,'EXECUTE')::text FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role','postgres') ORDER BY r.rolname),E'\x1e')),'UTF8')),'hex') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang JOIN pg_roles ro ON ro.oid=p.proowner WHERE p.oid='public.respond_private_request(uuid,boolean)'::regprocedure) <> '39e22f9dba685833f0bd5e6e9100c837d8d945e3e76707f967fa969d76b884d6' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_R24_RESPOND_FINGERPRINT_DRIFT'; END IF;
  IF (SELECT encode(sha256(convert_to(concat_ws(E'\x1f',n.nspname,p.proname,pg_get_function_identity_arguments(p.oid),pg_get_function_result(p.oid),l.lanname,ro.rolname,p.prosecdef::text,p.provolatile,p.proparallel,p.proisstrict,p.proleakproof,p.proretset,coalesce(array_to_string(p.proconfig,E'\x1e'),''),replace(replace(coalesce(p.prosrc,''),E'\r\n',E'\n'),E'\r',E'\n'),coalesce(array_to_string(p.proacl,E'\x1e'),''),array_to_string(ARRAY(SELECT r.rolname||'='||has_function_privilege(r.oid,p.oid,'EXECUTE')::text FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role','postgres') ORDER BY r.rolname),E'\x1e')),'UTF8')),'hex') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang JOIN pg_roles ro ON ro.oid=p.proowner WHERE p.oid='public.send_private_message(uuid,text,text,text,text,text,text,integer,jsonb)'::regprocedure) <> '87ac9fde3b110f505e71a1781a864a931e88eadfb1f173234d0576bc91fb7f02' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_R24_MESSAGE_FINGERPRINT_DRIFT'; END IF;
  IF (SELECT encode(sha256(convert_to(concat_ws(E'\x1f',n.nspname,p.proname,pg_get_function_identity_arguments(p.oid),pg_get_function_result(p.oid),l.lanname,ro.rolname,p.prosecdef::text,p.provolatile,p.proparallel,p.proisstrict,p.proleakproof,p.proretset,coalesce(array_to_string(p.proconfig,E'\x1e'),''),replace(replace(coalesce(p.prosrc,''),E'\r\n',E'\n'),E'\r',E'\n'),coalesce(array_to_string(p.proacl,E'\x1e'),''),array_to_string(ARRAY(SELECT r.rolname||'='||has_function_privilege(r.oid,p.oid,'EXECUTE')::text FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role','postgres') ORDER BY r.rolname),E'\x1e')),'UTF8')),'hex') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang JOIN pg_roles ro ON ro.oid=p.proowner WHERE p.oid='public.send_private_request(uuid,text)'::regprocedure) <> '955e1e7186fbb55078c042392821f01b9334acde8dab0d583f0ac572ac9011ad' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_R24_SEND_REQUEST_FINGERPRINT_DRIFT'; END IF;
  IF (SELECT encode(sha256(convert_to(pg_get_functiondef('public.is_conversation_member(uuid,uuid)'::regprocedure),'UTF8')),'hex')) <> '10ef68ad693dd50670b5c05adc00d6dce6ecf5d73409f0a7138607530d8f48bc' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_B01_DEFINITION_DRIFT'; END IF;
  IF (SELECT encode(sha256(convert_to(pg_get_functiondef('public.is_conversation_member(uuid)'::regprocedure),'UTF8')),'hex')) <> 'ada4886b2058be12e5cadf6a33377874a9380eeef050d7d38c043beaf7fb3422' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_R22_HELPER_DEFINITION_DRIFT'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.profiles'::regclass AND polname='profiles_public_read') THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_PROFILES_RAW_POLICY_MISSING'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.room_presence'::regclass AND polname='room_presence_select_public') THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_RAW_PRESENCE_POLICY_MISSING'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.profiles'::regclass AND tgname='profiles_protect_system_fields' AND NOT tgisinternal) THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_PROFILES_F1_TRIGGER_MISSING'; END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.profiles'::regclass) OR NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.room_presence'::regclass) OR NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.blocks'::regclass) OR NOT (SELECT relrowsecurity FROM pg_class WHERE oid='public.messages'::regclass) THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_RLS_DISABLED'; END IF;
  IF NOT has_table_privilege('authenticated','public.private_messages','UPDATE') OR NOT has_table_privilege('authenticated','public.private_messages','DELETE') THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_R24_PRIVILEGE_DRIFT'; END IF;
  IF has_table_privilege('authenticated','public.private_requests','INSERT') OR has_table_privilege('authenticated','public.private_messages','INSERT') THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_R24_DML_REOPENED'; END IF;
  IF has_table_privilege('anon','public.notifications','INSERT') OR has_table_privilege('authenticated','public.notifications','INSERT') THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_R21_NOTIFICATIONS_DML_REOPENED'; END IF;
  IF has_table_privilege('anon','public.users','INSERT') OR has_table_privilege('anon','public.users','SELECT') OR has_table_privilege('anon','public.users','UPDATE') OR has_table_privilege('anon','public.users','DELETE') OR has_table_privilege('authenticated','public.users','INSERT') OR has_table_privilege('authenticated','public.users','SELECT') OR has_table_privilege('authenticated','public.users','UPDATE') OR has_table_privilege('authenticated','public.users','DELETE') THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_PUBLIC_USERS_P0_DRIFT'; END IF;
END $guard$;
LOCK TABLE public.profiles, public.room_presence, public.blocks, public.messages IN SHARE ROW EXCLUSIVE MODE;
CREATE FUNCTION public.r25_safe_profile_list(
  viewer_id uuid,
  search_text text DEFAULT NULL,
  city_filter text DEFAULT NULL,
  after_username text DEFAULT NULL,
  after_id uuid DEFAULT NULL,
  page_size integer DEFAULT 25
)
RETURNS TABLE(id uuid, username text, display_name text, avatar_url text, pronouns text,
              age_range text, city text, bio text, interests text[])
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT p.id, p.username, p.display_name, p.avatar_url, p.pronouns,
         p.age_range, p.city, p.bio, p.interests
  FROM public.profiles p
  WHERE auth.uid() = viewer_id
    AND p.is_active = true
    AND p.profile_visible = true
    AND NOT EXISTS (
      SELECT 1 FROM public.blocks b
      WHERE (b.blocker_id = viewer_id AND b.blocked_id = p.id)
         OR (b.blocker_id = p.id AND b.blocked_id = viewer_id)
    )
    AND (search_text IS NULL OR search_text = '' OR
         p.username ILIKE '%' || left(search_text, 80) || '%' OR
         p.display_name ILIKE '%' || left(search_text, 80) || '%' OR
         p.bio ILIKE '%' || left(search_text, 200) || '%')
    AND (city_filter IS NULL OR city_filter = '' OR p.city ILIKE left(city_filter, 80))
    AND (after_username IS NULL OR (lower(p.username), p.id) > (lower(after_username), after_id))
  ORDER BY lower(p.username), p.id
  LIMIT greatest(1, least(coalesce(page_size, 25), 100));
$function$;
ALTER FUNCTION public.r25_safe_profile_list(uuid,text,text,text,uuid,integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.r25_safe_profile_list(uuid,text,text,text,uuid,integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.r25_safe_profile_list(uuid,text,text,text,uuid,integer) TO authenticated, service_role;
CREATE FUNCTION public.r25_safe_top_participants(
  viewer_id uuid,
  room_id text DEFAULT 'principal',
  result_limit integer DEFAULT 6
)
RETURNS TABLE(
  id uuid,
  username text,
  avatar_url text,
  city text,
  messages_count integer,
  activity_score integer,
  presence_state text
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
  WITH scoped AS (
    SELECT left(coalesce(room_id, 'principal'), 80) AS room_key,
           greatest(1, least(coalesce(result_limit, 6), 20)) AS row_limit
  ),
  counts AS (
    SELECT m.author_id AS user_id, count(*)::integer AS messages_count
    FROM public.messages m
    CROSS JOIN scoped s
    WHERE m.room_id = s.room_key
      AND m.deleted_at IS NULL
      AND m.created_at >= now() - interval '30 minutes'
    GROUP BY m.author_id
  ),
  active AS (
    SELECT DISTINCT rp.user_id
    FROM public.room_presence rp
    CROSS JOIN scoped s
    WHERE rp.room_id = s.room_key
      AND rp.is_online = true
      AND rp.last_seen_at >= now() - interval '2 minutes'
  )
  SELECT p.id,
         p.username,
         p.avatar_url,
         p.city,
         coalesce(c.messages_count, 0)::integer AS messages_count,
         coalesce(c.messages_count, 0)::integer AS activity_score,
         'ACTIVE_NOW'::text AS presence_state
  FROM active a
  JOIN public.profiles p ON p.id = a.user_id
  LEFT JOIN counts c ON c.user_id = a.user_id
  CROSS JOIN scoped s
  WHERE viewer_id IS NOT NULL
    AND viewer_id = auth.uid()
    AND p.is_active = true
    AND p.profile_visible = true
    AND p.is_guest = false
    AND NOT EXISTS (
      SELECT 1
      FROM public.blocks b
      WHERE (b.blocker_id = viewer_id AND b.blocked_id = p.id)
         OR (b.blocker_id = p.id AND b.blocked_id = viewer_id)
    )
  ORDER BY coalesce(c.messages_count, 0) DESC,
           lower(p.username) ASC,
           p.id ASC
  LIMIT (SELECT row_limit FROM scoped);
$function$;
ALTER FUNCTION public.r25_safe_top_participants(uuid,text,integer) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.r25_safe_top_participants(uuid,text,integer) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.r25_safe_top_participants(uuid,text,integer) TO authenticated, service_role;
DO $post$
BEGIN
  IF to_regprocedure('public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)') IS NULL OR to_regprocedure('public.r25_safe_top_participants(uuid,text,integer)') IS NULL THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_SURFACE_MISSING'; END IF;
  IF pg_get_function_result('public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)'::regprocedure) <> 'TABLE(id uuid, username text, display_name text, avatar_url text, pronouns text, age_range text, city text, bio text, interests text[])' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_PROFILE_LIST_CONTRACT'; END IF;
  IF pg_get_function_result('public.r25_safe_top_participants(uuid,text,integer)'::regprocedure) <> 'TABLE(id uuid, username text, avatar_url text, city text, messages_count integer, activity_score integer, presence_state text)' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_TOP_PARTICIPANTS_CONTRACT'; END IF;
  IF has_function_privilege('anon','public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)'::regprocedure,'EXECUTE') OR has_function_privilege('anon','public.r25_safe_top_participants(uuid,text,integer)'::regprocedure,'EXECUTE') THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_ANON_EXPOSURE'; END IF;
  IF NOT has_function_privilege('authenticated','public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)'::regprocedure,'EXECUTE') OR NOT has_function_privilege('authenticated','public.r25_safe_top_participants(uuid,text,integer)'::regprocedure,'EXECUTE') THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_AUTH_EXECUTE_MISSING'; END IF;
  IF NOT has_function_privilege('service_role','public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)'::regprocedure,'EXECUTE') OR NOT has_function_privilege('service_role','public.r25_safe_top_participants(uuid,text,integer)'::regprocedure,'EXECUTE') THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_SERVICE_ROLE_EXECUTE_MISSING'; END IF;
  IF NOT (SELECT bool_and(prosecdef) FROM pg_proc WHERE oid IN ('public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)'::regprocedure,'public.r25_safe_top_participants(uuid,text,integer)'::regprocedure)) THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_NOT_SECURITY_DEFINER'; END IF;
  IF NOT (SELECT bool_and(p.proowner = 'postgres'::regrole) FROM pg_proc p WHERE p.oid IN ('public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)'::regprocedure,'public.r25_safe_top_participants(uuid,text,integer)'::regprocedure)) THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_WRONG_OWNER'; END IF;
  IF NOT (SELECT bool_and(proconfig = ARRAY['search_path=public, pg_temp']) FROM pg_proc WHERE oid IN ('public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)'::regprocedure,'public.r25_safe_top_participants(uuid,text,integer)'::regprocedure)) THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_SEARCH_PATH_NOT_PINNED'; END IF;
  IF NOT (SELECT bool_and(provolatile = 's') FROM pg_proc WHERE oid IN ('public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)'::regprocedure,'public.r25_safe_top_participants(uuid,text,integer)'::regprocedure)) THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_VOLATILITY_DRIFT'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.profiles'::regclass AND polname='profiles_public_read') OR NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.room_presence'::regclass AND polname='room_presence_select_public') THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_RAW_READ_CHANGED'; END IF;
END $post$;
COMMIT;
