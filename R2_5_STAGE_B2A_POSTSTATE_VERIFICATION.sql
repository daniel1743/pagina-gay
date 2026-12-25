-- R2_5 Stage B2A V2 — Production poststate verification (READ ONLY).
-- Run only after R2_5_STAGE_B2A_SAFE_BACKEND_SURFACES_EXECUTABLE_V2.sql commits.
-- Reads catalogs only: no business rows, no writes, no DDL.
-- Returns one JSON document; paste it back verbatim.
BEGIN;
SET TRANSACTION ISOLATION LEVEL REPEATABLE READ;
SET TRANSACTION READ ONLY;
SET LOCAL statement_timeout = '30s';

WITH sigs(sig) AS (
  VALUES
    ('public.r25_safe_profile_read(uuid,uuid)'::regprocedure),
    ('public.r25_safe_presence_read(uuid)'::regprocedure),
    ('public.respond_private_request(uuid,boolean)'::regprocedure),
    ('public.send_private_message(uuid,text,text,text,text,text,text,integer,jsonb)'::regprocedure),
    ('public.send_private_request(uuid,text)'::regprocedure),
    ('public.is_conversation_member(uuid,uuid)'::regprocedure),
    ('public.is_conversation_member(uuid)'::regprocedure),
    ('public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)'::regprocedure),
    ('public.r25_safe_top_participants(uuid,text,integer)'::regprocedure)
),
rows AS (
  SELECT s.sig,
         n.nspname,
         p.proname,
         p.prosecdef,
         p.provolatile,
         p.proparallel,
         p.proisstrict,
         p.proleakproof,
         p.proretset,
         p.proconfig,
         p.prosrc,
         p.proacl,
         ro.rolname AS owner,
         encode(sha256(convert_to(pg_get_functiondef(p.oid), 'UTF8')), 'hex') AS definition_sha256,
         encode(sha256(convert_to(replace(replace(coalesce(p.prosrc,''), E'\r\n', E'\n'), E'\r', E'\n'), 'UTF8')), 'hex') AS prosrc_sha256,
         encode(sha256(convert_to(concat_ws(E'\x1f',
           n.nspname, p.proname, pg_get_function_identity_arguments(p.oid), pg_get_function_result(p.oid),
           l.lanname, ro.rolname, p.prosecdef::text, p.provolatile, p.proparallel, p.proisstrict,
           p.proleakproof, p.proretset, coalesce(array_to_string(p.proconfig, E'\x1e'), ''),
           replace(replace(coalesce(p.prosrc,''), E'\r\n', E'\n'), E'\r', E'\n'),
           coalesce(array_to_string(p.proacl, E'\x1e'), ''),
           array_to_string(ARRAY(
             SELECT r.rolname || '=' || has_function_privilege(r.oid, p.oid, 'EXECUTE')::text
             FROM pg_roles r
             WHERE r.rolname IN ('anon','authenticated','service_role','postgres')
             ORDER BY r.rolname), E'\x1e')
         ), 'UTF8')), 'hex') AS fingerprint,
         has_function_privilege('anon', s.sig, 'EXECUTE') AS anon_execute,
         has_function_privilege('authenticated', s.sig, 'EXECUTE') AS authenticated_execute,
         has_function_privilege('service_role', s.sig, 'EXECUTE') AS service_role_execute,
         NOT EXISTS (SELECT 1 FROM aclexplode(coalesce(p.proacl, '{}'::aclitem[])) a WHERE a.grantee = 0) AS public_denied
  FROM sigs s
  JOIN pg_proc p ON p.oid = s.sig
  JOIN pg_namespace n ON n.oid = p.pronamespace
  JOIN pg_language l ON l.oid = p.prolang
  JOIN pg_roles ro ON ro.oid = p.proowner
)
SELECT jsonb_pretty(jsonb_build_object(
  'artifact', 'R2_5_STAGE_B2A_POSTSTATE_VERIFICATION',
  'database', current_database(),
  'current_user', current_user,
  'server_version_num', current_setting('server_version_num'),
  'transaction_read_only', current_setting('transaction_read_only'),
  'fingerprints', (SELECT jsonb_object_agg(r.sig::text, r.fingerprint) FROM rows r),
  'security', (SELECT jsonb_object_agg(r.sig::text, jsonb_build_object(
      'owner', r.owner,
      'security_definer', r.prosecdef,
      'search_path', r.proconfig,
      'volatility', r.provolatile,
      'parallel', r.proparallel,
      'strict', r.proisstrict,
      'leakproof', r.proleakproof,
      'returns_set', r.proretset,
      'anon_execute', r.anon_execute,
      'authenticated_execute', r.authenticated_execute,
      'service_role_execute', r.service_role_execute,
      'public_denied', r.public_denied,
      'prosrc_sha256', r.prosrc_sha256
    )) FROM rows r),
  'identity_args', (SELECT jsonb_object_agg(r.sig::text, pg_get_function_identity_arguments(r.sig)) FROM rows r),
  'result_types', (SELECT jsonb_object_agg(r.sig::text, pg_get_function_result(r.sig)) FROM rows r),
  'top_participants_has_is_active_exclusion',
    (SELECT r.prosrc LIKE '%p.is_active = true%' FROM rows r WHERE r.proname = 'r25_safe_top_participants'
       AND r.sig = 'public.r25_safe_top_participants(uuid,text,integer)'::regprocedure),
  'raw_policies', jsonb_build_object(
    'profiles_public_read', EXISTS (SELECT 1 FROM pg_policy WHERE polrelid = 'public.profiles'::regclass AND polname = 'profiles_public_read'),
    'room_presence_select_public', EXISTS (SELECT 1 FROM pg_policy WHERE polrelid = 'public.room_presence'::regclass AND polname = 'room_presence_select_public'),
    'room_presence_public_read', EXISTS (SELECT 1 FROM pg_policy WHERE polrelid = 'public.room_presence'::regclass AND polname = 'room_presence_public_read')
  ),
  'rls_enabled', jsonb_build_object(
    'profiles', (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.profiles'::regclass),
    'room_presence', (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.room_presence'::regclass),
    'blocks', (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.blocks'::regclass),
    'messages', (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.messages'::regclass)
  ),
  'f1_trigger', EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = 'public.profiles'::regclass AND tgname = 'profiles_protect_system_fields' AND NOT tgisinternal),
  'b2a_search_path_exact', (SELECT bool_and(r.proconfig = ARRAY['search_path=public, pg_temp']::text[])
                              FROM rows r
                             WHERE r.sig IN ('public.r25_safe_profile_list(uuid,text,text,text,uuid,integer)'::regprocedure,
                                             'public.r25_safe_top_participants(uuid,text,integer)'::regprocedure))
) );
COMMIT;
