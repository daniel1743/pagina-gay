-- ============================================================================
-- READ_ONLY_VERIFIER — V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1
-- Sólo SELECT sobre catálogo. No crea, modifica ni borra.
--
-- Uso:
--   * QA: ejecutar después de QA_REPAIR_ONEPASTE.sql.
--   * Production: ejecutar ANTES de aplicar candidatos (foto real) y después.
--
-- Devuelve check_name | expected | actual | pass.
-- ============================================================================

with
profile_privileges as (
  select
    coalesce(has_table_privilege('authenticated', 'public.profiles', 'SELECT'), false) as auth_table_select,
    coalesce(has_any_column_privilege('authenticated', 'public.profiles', 'SELECT'), false) as auth_any_column_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'email', 'SELECT'), false) as auth_email_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'is_guest', 'SELECT'), false) as auth_guest_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'SELECT'), false) as auth_restricted_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'community_policy_version', 'SELECT'), false) as auth_policy_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'display_name', 'SELECT'), false) as auth_name_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'bio', 'SELECT'), false) as auth_bio_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'city', 'SELECT'), false) as auth_city_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE'), false) as auth_name_update,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'bio', 'UPDATE'), false) as auth_bio_update,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'city', 'UPDATE'), false) as auth_city_update,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'email', 'UPDATE'), false) as auth_email_update,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'UPDATE'), false) as auth_restricted_update,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'is_guest', 'UPDATE'), false) as auth_guest_update,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'profile_visible', 'UPDATE'), false) as auth_visible_update,
    coalesce(has_any_column_privilege('anon', 'public.profiles', 'SELECT'), false) as anon_any_select,
    coalesce(has_table_privilege('authenticated', 'public.profiles', 'INSERT'), false) as auth_insert,
    coalesce(has_table_privilege('authenticated', 'public.profiles', 'DELETE'), false) as auth_delete
),
rls as (
  select
    coalesce((select relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname = 'public' and c.relname = 'profiles'), false) as enabled,
    exists (select 1 from pg_policies
             where schemaname = 'public' and tablename = 'profiles' and cmd = 'SELECT') as select_policy,
    exists (select 1 from pg_policies
             where schemaname = 'public' and tablename = 'profiles' and cmd = 'UPDATE') as update_policy
),
report_privileges as (
  select
    coalesce(has_table_privilege('authenticated', 'public.reports', 'INSERT'), false) as auth_insert,
    coalesce(has_table_privilege('authenticated', 'public.reports', 'UPDATE'), false) as auth_update,
    coalesce(has_table_privilege('authenticated', 'public.reports', 'DELETE'), false) as auth_delete,
    coalesce(has_table_privilege('anon', 'public.reports', 'INSERT'), false) as anon_insert
),
substrate as (
  select
    to_regprocedure('public.person_card(uuid)') is not null as person_card,
    to_regprocedure('public.is_eligible(uuid)') is not null as is_eligible,
    to_regprocedure('public.safety_block(uuid,text)') is not null as safety_block,
    to_regprocedure('public.safety_unblock(uuid,text)') is not null as safety_unblock,
    to_regprocedure('public.safety_blocked_between(uuid,uuid)') is not null as blocked_between,
    to_regprocedure('public.safety_report(text,uuid,text,text,text)') is not null as safety_report,
    to_regprocedure('public.safety_report_status(text)') is not null as safety_report_status,
    to_regclass('public.profile_privacy') is not null as profile_privacy,
    to_regclass('public.blocks') is not null as blocks,
    to_regclass('public.reports') is not null as reports
),
report_columns as (
  select
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'reports' and column_name = 'reporter_id') as reporter_id,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'reports' and column_name = 'client_mutation_id') as client_mutation_id,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'reports' and column_name = 'target_user_id') as target_user_id,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'reports' and column_name = 'status') as status,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'reports' and column_name = 'target_id') as target_id
),
target_columns as (
  select
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'profiles' and column_name = 'profile_visible') as profile_visible,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'profiles' and column_name = 'access_restricted') as access_restricted,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'opin_posts' and column_name = 'status') as opin_status,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'opin_posts' and column_name = 'deleted_at') as opin_deleted,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'opin_comments' and column_name = 'status') as comment_status,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'opin_comments' and column_name = 'deleted_at') as comment_deleted,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'messages' and column_name = 'deleted_at') as message_deleted,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'messages' and column_name = 'room_id') as message_room,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'rooms' and column_name = 'is_active') as room_active,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'rooms' and column_name = 'is_public') as room_public,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'private_messages' and column_name = 'deleted_at') as pm_deleted,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'private_messages' and column_name = 'sender_id') as pm_sender,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'private_messages' and column_name = 'conversation_id') as pm_conversation,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'conversation_members' and column_name = 'user_id') as cm_user,
    exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'conversation_members' and column_name = 'left_at') as cm_left
),
safety_def as (
  select pg_get_functiondef('public.safety_report(text,uuid,text,text,text)'::regprocedure) as def
)
select * from (
  select 'AUTH_TABLE_SELECT_REVOKED' as check_name, 'false' as expected, p.auth_table_select::text as actual, p.auth_table_select = false as pass from profile_privileges p
  union all select 'AUTH_ANY_COLUMN_SELECT_PRESENT', 'true', p.auth_any_column_select::text, p.auth_any_column_select from profile_privileges p
  union all select 'AUTH_EMAIL_SELECT_REVOKED', 'false', p.auth_email_select::text, p.auth_email_select = false from profile_privileges p
  union all select 'AUTH_GUEST_SELECT_REVOKED', 'false', p.auth_guest_select::text, p.auth_guest_select = false from profile_privileges p
  union all select 'AUTH_RESTRICTED_SELECT_REVOKED', 'false', p.auth_restricted_select::text, p.auth_restricted_select = false from profile_privileges p
  union all select 'AUTH_POLICY_VERSION_SELECT_REVOKED', 'false', p.auth_policy_select::text, p.auth_policy_select = false from profile_privileges p
  union all select 'AUTH_NAME_SELECT_GRANTED', 'true', p.auth_name_select::text, p.auth_name_select from profile_privileges p
  union all select 'AUTH_BIO_SELECT_GRANTED', 'true', p.auth_bio_select::text, p.auth_bio_select from profile_privileges p
  union all select 'AUTH_CITY_SELECT_GRANTED', 'true', p.auth_city_select::text, p.auth_city_select from profile_privileges p
  union all select 'AUTH_NAME_UPDATE_GRANTED', 'true', p.auth_name_update::text, p.auth_name_update from profile_privileges p
  union all select 'AUTH_BIO_UPDATE_GRANTED', 'true', p.auth_bio_update::text, p.auth_bio_update from profile_privileges p
  union all select 'AUTH_CITY_UPDATE_GRANTED', 'true', p.auth_city_update::text, p.auth_city_update from profile_privileges p
  union all select 'AUTH_EMAIL_UPDATE_REVOKED', 'false', p.auth_email_update::text, p.auth_email_update = false from profile_privileges p
  union all select 'AUTH_RESTRICTED_UPDATE_REVOKED', 'false', p.auth_restricted_update::text, p.auth_restricted_update = false from profile_privileges p
  union all select 'AUTH_GUEST_UPDATE_REVOKED', 'false', p.auth_guest_update::text, p.auth_guest_update = false from profile_privileges p
  union all select 'AUTH_VISIBLE_UPDATE_REVOKED', 'false', p.auth_visible_update::text, p.auth_visible_update = false from profile_privileges p
  union all select 'AUTH_PROFILE_INSERT_REVOKED', 'false', p.auth_insert::text, p.auth_insert = false from profile_privileges p
  union all select 'AUTH_PROFILE_DELETE_REVOKED', 'false', p.auth_delete::text, p.auth_delete = false from profile_privileges p
  union all select 'ANON_ANY_SELECT_REVOKED', 'false', p.anon_any_select::text, p.anon_any_select = false from profile_privileges p
  union all select 'PROFILES_RLS_ENABLED', 'true', r.enabled::text, r.enabled from rls r
  union all select 'PROFILES_SELECT_POLICY', 'true', r.select_policy::text, r.select_policy from rls r
  union all select 'PROFILES_UPDATE_POLICY', 'true', r.update_policy::text, r.update_policy from rls r
  union all select 'REPORTS_AUTH_INSERT_REVOKED', 'false', p.auth_insert::text, p.auth_insert = false from report_privileges p
  union all select 'REPORTS_AUTH_UPDATE_REVOKED', 'false', p.auth_update::text, p.auth_update = false from report_privileges p
  union all select 'REPORTS_AUTH_DELETE_REVOKED', 'false', p.auth_delete::text, p.auth_delete = false from report_privileges p
  union all select 'REPORTS_ANON_INSERT_REVOKED', 'false', p.anon_insert::text, p.anon_insert = false from report_privileges p
  union all select 'PERSON_CARD_RPC', 'true', s.person_card::text, s.person_card from substrate s
  union all select 'IS_ELIGIBLE_RPC', 'true', s.is_eligible::text, s.is_eligible from substrate s
  union all select 'SAFETY_BLOCK_RPC', 'true', s.safety_block::text, s.safety_block from substrate s
  union all select 'SAFETY_UNBLOCK_RPC', 'true', s.safety_unblock::text, s.safety_unblock from substrate s
  union all select 'SAFETY_BLOCKED_BETWEEN_RPC', 'true', s.blocked_between::text, s.blocked_between from substrate s
  union all select 'SAFETY_REPORT_RPC', 'true', s.safety_report::text, s.safety_report from substrate s
  union all select 'SAFETY_REPORT_STATUS_RPC', 'true', s.safety_report_status::text, s.safety_report_status from substrate s
  union all select 'SAFETY_REPORT_PROFILE_VALIDATION', 'true', (position('target profile not found or not visible' in d.def) > 0)::text, position('target profile not found or not visible' in d.def) > 0 from safety_def d
  union all select 'SAFETY_REPORT_OPIN_VALIDATION', 'true', (position('target opin not found or not visible' in d.def) > 0)::text, position('target opin not found or not visible' in d.def) > 0 from safety_def d
  union all select 'SAFETY_REPORT_COMMENT_VALIDATION', 'true', (position('target comment not found or not visible' in d.def) > 0)::text, position('target comment not found or not visible' in d.def) > 0 from safety_def d
  union all select 'SAFETY_REPORT_MESSAGE_VALIDATION', 'true', (position('target message not found or not visible' in d.def) > 0)::text, position('target message not found or not visible' in d.def) > 0 from safety_def d
  union all select 'SAFETY_REPORT_ANON_EXECUTE_REVOKED', 'false', has_function_privilege('anon', 'public.safety_report(text,uuid,text,text,text)', 'EXECUTE')::text, has_function_privilege('anon', 'public.safety_report(text,uuid,text,text,text)', 'EXECUTE') = false
  union all select 'SAFETY_REPORT_AUTH_EXECUTE_GRANTED', 'true', has_function_privilege('authenticated', 'public.safety_report(text,uuid,text,text,text)', 'EXECUTE')::text, has_function_privilege('authenticated', 'public.safety_report(text,uuid,text,text,text)', 'EXECUTE')
  union all select 'PROFILE_PRIVACY_TABLE', 'true', s.profile_privacy::text, s.profile_privacy from substrate s
  union all select 'BLOCKS_TABLE', 'true', s.blocks::text, s.blocks from substrate s
  union all select 'REPORTS_TABLE', 'true', s.reports::text, s.reports from substrate s
  union all select 'REPORTS_REPORTER_ID', 'true', c.reporter_id::text, c.reporter_id from report_columns c
  union all select 'REPORTS_CLIENT_MUTATION_ID', 'true', c.client_mutation_id::text, c.client_mutation_id from report_columns c
  union all select 'REPORTS_TARGET_ID', 'true', c.target_id::text, c.target_id from report_columns c
  union all select 'REPORTS_TARGET_USER_ID', 'true', c.target_user_id::text, c.target_user_id from report_columns c
  union all select 'REPORTS_STATUS', 'true', c.status::text, c.status from report_columns c
  union all select 'TARGET_PROFILE_COLUMNS', 'true', (t.profile_visible and t.access_restricted)::text, t.profile_visible and t.access_restricted from target_columns t
  union all select 'TARGET_OPIN_COLUMNS', 'true', (t.opin_status and t.opin_deleted)::text, t.opin_status and t.opin_deleted from target_columns t
  union all select 'TARGET_COMMENT_COLUMNS', 'true', (t.comment_status and t.comment_deleted)::text, t.comment_status and t.comment_deleted from target_columns t
  union all select 'TARGET_MESSAGE_COLUMNS', 'true', (t.message_deleted and t.message_room and t.room_active and t.room_public and t.pm_deleted and t.pm_sender and t.pm_conversation and t.cm_user and t.cm_left)::text, t.message_deleted and t.message_room and t.room_active and t.room_public and t.pm_deleted and t.pm_sender and t.pm_conversation and t.cm_user and t.cm_left from target_columns t
) report
order by check_name;
