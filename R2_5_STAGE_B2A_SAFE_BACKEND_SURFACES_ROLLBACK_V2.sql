-- CHACTIVO V2 R2_5 STAGE B2A rollback V2
-- Removes exactly the two surfaces created by
-- R2_5_STAGE_B2A_SAFE_BACKEND_SURFACES_EXECUTABLE_V2.sql and nothing else.
-- Refuses to run unless both surfaces are present with their certified V2
-- poststate fingerprints (profile_list 8cb493f6…, top_participants e3174af1…),
-- so it can never drop a foreign or drifted object.
-- No CASCADE: any dependent object aborts the transaction.
BEGIN;
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='30s';
SET LOCAL idle_in_transaction_session_timeout='60s';
SELECT pg_advisory_xact_lock(20251025);
DO $guard$
BEGIN
  IF current_database() <> 'postgres' OR current_setting('server_version_num') <> '170006' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_ROLLBACK_WRONG_DATABASE_OR_VERSION'; END IF;
  IF to_regprocedure('public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)') IS NULL OR to_regprocedure('public.r25_safe_top_participants(uuid,text,integer)') IS NULL THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_ROLLBACK_SURFACE_MISSING'; END IF;
  IF (SELECT encode(sha256(convert_to(concat_ws(E'\x1f',n.nspname,p.proname,pg_get_function_identity_arguments(p.oid),pg_get_function_result(p.oid),l.lanname,ro.rolname,p.prosecdef::text,p.provolatile,p.proparallel,p.proisstrict,p.proleakproof,p.proretset,coalesce(array_to_string(p.proconfig,E'\x1e'),''),replace(replace(coalesce(p.prosrc,''),E'\r\n',E'\n'),E'\r',E'\n'),coalesce(array_to_string(p.proacl,E'\x1e'),''),array_to_string(ARRAY(SELECT r.rolname||'='||has_function_privilege(r.oid,p.oid,'EXECUTE')::text FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role','postgres') ORDER BY r.rolname),E'\x1e')),'UTF8')),'hex') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang JOIN pg_roles ro ON ro.oid=p.proowner WHERE p.oid='public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)'::regprocedure) <> '8cb493f6d2df65c7e4ae20b621cac4ffde11a146b304113fc2d47bb316c74bff' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_ROLLBACK_PROFILE_LIST_FINGERPRINT_DRIFT'; END IF;
  IF (SELECT encode(sha256(convert_to(concat_ws(E'\x1f',n.nspname,p.proname,pg_get_function_identity_arguments(p.oid),pg_get_function_result(p.oid),l.lanname,ro.rolname,p.prosecdef::text,p.provolatile,p.proparallel,p.proisstrict,p.proleakproof,p.proretset,coalesce(array_to_string(p.proconfig,E'\x1e'),''),replace(replace(coalesce(p.prosrc,''),E'\r\n',E'\n'),E'\r',E'\n'),coalesce(array_to_string(p.proacl,E'\x1e'),''),array_to_string(ARRAY(SELECT r.rolname||'='||has_function_privilege(r.oid,p.oid,'EXECUTE')::text FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role','postgres') ORDER BY r.rolname),E'\x1e')),'UTF8')),'hex') FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang JOIN pg_roles ro ON ro.oid=p.proowner WHERE p.oid='public.r25_safe_top_participants(uuid,text,integer)'::regprocedure) <> 'e3174af11521515e97607fda1b839c51f6d5fe3ab5b396cd4ddebcadf362ec96' THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_ROLLBACK_TOP_PARTICIPANTS_FINGERPRINT_DRIFT'; END IF;
  IF to_regprocedure('public.r25_safe_profile_read(uuid,uuid)') IS NULL OR to_regprocedure('public.r25_safe_presence_read(uuid)') IS NULL THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_ROLLBACK_STAGE_A_SURFACE_MISSING'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.profiles'::regclass AND polname='profiles_public_read') OR NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.room_presence'::regclass AND polname='room_presence_select_public') THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_ROLLBACK_RAW_READ_CHANGED'; END IF;
END $guard$;
DROP FUNCTION public.r25_safe_profile_list(uuid,text,text,text,uuid,integer);
DROP FUNCTION public.r25_safe_top_participants(uuid,text,integer);
DO $post$
BEGIN
  IF to_regprocedure('public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)') IS NOT NULL OR to_regprocedure('public.r25_safe_top_participants(uuid,text,integer)') IS NOT NULL THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_ROLLBACK_SURFACE_STILL_PRESENT'; END IF;
  IF to_regprocedure('public.r25_safe_profile_read(uuid,uuid)') IS NULL OR to_regprocedure('public.r25_safe_presence_read(uuid)') IS NULL THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_ROLLBACK_STAGE_A_LOST'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.profiles'::regclass AND polname='profiles_public_read') THEN RAISE EXCEPTION 'R2_5_STAGE_B2A_ROLLBACK_PROFILES_RAW_POLICY_LOST'; END IF;
END $post$;
COMMIT;
