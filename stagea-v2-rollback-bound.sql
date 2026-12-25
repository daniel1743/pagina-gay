-- CHACTIVO V2 R2_5 STAGE A rollback V2; authorization required separately.
BEGIN;
SET LOCAL lock_timeout='3s'; SET LOCAL statement_timeout='30s'; SET LOCAL idle_in_transaction_session_timeout='60s';
SELECT pg_advisory_xact_lock(20251025);
DO $guard$
BEGIN
  IF current_database() <> 'r22_exec_isolated' OR current_setting('server_version_num') <> '170011' THEN RAISE EXCEPTION 'R2_5_STAGE_A_ROLLBACK_WRONG_DATABASE_OR_VERSION'; END IF;
  IF to_regprocedure('public.r25_safe_profile_read(uuid,uuid)') IS NULL OR to_regprocedure('public.r25_safe_presence_read(uuid)') IS NULL THEN RAISE EXCEPTION 'R2_5_STAGE_A_ROLLBACK_STATE_MISSING'; END IF;
  IF NOT has_function_privilege('authenticated','public.r25_safe_profile_read(uuid,uuid)'::regprocedure,'EXECUTE') OR has_function_privilege('anon','public.r25_safe_profile_read(uuid,uuid)'::regprocedure,'EXECUTE') THEN RAISE EXCEPTION 'R2_5_STAGE_A_ROLLBACK_PRIVILEGE_DRIFT'; END IF;
END $guard$;
DROP FUNCTION public.r25_safe_profile_read(uuid,uuid);
DROP FUNCTION public.r25_safe_presence_read(uuid);
DO $post$
BEGIN
  IF to_regprocedure('public.r25_safe_profile_read(uuid,uuid)') IS NOT NULL OR to_regprocedure('public.r25_safe_presence_read(uuid)') IS NOT NULL THEN RAISE EXCEPTION 'R2_5_STAGE_A_ROLLBACK_FAILED'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.profiles'::regclass AND polname='profiles_public_read') OR NOT EXISTS (SELECT 1 FROM pg_policy WHERE polrelid='public.room_presence'::regclass AND polname='room_presence_select_public') THEN RAISE EXCEPTION 'R2_5_STAGE_A_ROLLBACK_RAW_READ_CHANGED'; END IF;
END $post$;
COMMIT;
