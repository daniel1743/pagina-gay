-- ============================================================================
-- READ_ONLY_VERIFIER — V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CLOSURE_R1
-- Sólo SELECT sobre catálogo. No crea, no modifica, no borra.
--
-- Devuelve `check_name | expected | actual | pass` para pegar en el ticket.
-- Ejecutar DESPUÉS del candidato de privilegios; antes, las filas de SELECT
-- marcan fail y demuestran exactamente la brecha (email legible).
-- ============================================================================

with
profile_columns as (
  select
    coalesce(has_table_privilege('authenticated', 'public.profiles', 'SELECT'), false) as auth_table_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'email', 'SELECT'), false) as auth_email_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'display_name', 'SELECT'), false) as auth_name_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'bio', 'SELECT'), false) as auth_bio_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'city', 'SELECT'), false) as auth_city_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'SELECT'), false) as auth_restricted_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'is_guest', 'SELECT'), false) as auth_guest_select,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE'), false) as auth_name_update,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'bio', 'UPDATE'), false) as auth_bio_update,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'city', 'UPDATE'), false) as auth_city_update,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'email', 'UPDATE'), false) as auth_email_update,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'UPDATE'), false) as auth_restricted_update,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'is_guest', 'UPDATE'), false) as auth_guest_update,
    coalesce(has_column_privilege('authenticated', 'public.profiles', 'profile_visible', 'UPDATE'), false) as auth_visible_update,
    coalesce(has_table_privilege('anon', 'public.profiles', 'SELECT'), false) as anon_table_select
),
rls as (
  select
    coalesce((select relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname = 'public' and c.relname = 'profiles'), false) as enabled,
    exists (select 1 from pg_policies
             where schemaname = 'public' and tablename = 'profiles' and policyname = 'profiles_select_visible') as select_policy,
    exists (select 1 from pg_policies
             where schemaname = 'public' and tablename = 'profiles' and policyname = 'profiles_update_self') as update_policy
),
substrate as (
  select
    to_regprocedure('public.person_card(uuid)') is not null as person_card,
    to_regprocedure('public.is_eligible(uuid)') is not null as is_eligible,
    to_regprocedure('public.safety_block(uuid,text)') is not null as safety_block,
    to_regprocedure('public.safety_unblock(uuid,text)') is not null as safety_unblock,
    to_regprocedure('public.safety_blocked_between(uuid,uuid)') is not null as blocked_between,
    to_regprocedure('public.safety_report(text,uuid,text,text,text)') is not null as safety_report,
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
             where table_schema = 'public' and table_name = 'reports' and column_name = 'status') as status
)
select * from (
  select 'AUTH_TABLE_SELECT_REVOKED' as check_name, 'false' as expected, p.auth_table_select::text as actual, p.auth_table_select = false as pass from profile_columns p
  union all select 'AUTH_EMAIL_SELECT_REVOKED', 'false', p.auth_email_select::text, p.auth_email_select = false from profile_columns p
  union all select 'AUTH_NAME_SELECT_GRANTED', 'true', p.auth_name_select::text, p.auth_name_select from profile_columns p
  union all select 'AUTH_BIO_SELECT_GRANTED', 'true', p.auth_bio_select::text, p.auth_bio_select from profile_columns p
  union all select 'AUTH_CITY_SELECT_GRANTED', 'true', p.auth_city_select::text, p.auth_city_select from profile_columns p
  union all select 'AUTH_RESTRICTED_SELECT_REVOKED', 'false', p.auth_restricted_select::text, p.auth_restricted_select = false from profile_columns p
  union all select 'AUTH_GUEST_SELECT_REVOKED', 'false', p.auth_guest_select::text, p.auth_guest_select = false from profile_columns p
  union all select 'AUTH_NAME_UPDATE_GRANTED', 'true', p.auth_name_update::text, p.auth_name_update from profile_columns p
  union all select 'AUTH_BIO_UPDATE_GRANTED', 'true', p.auth_bio_update::text, p.auth_bio_update from profile_columns p
  union all select 'AUTH_CITY_UPDATE_GRANTED', 'true', p.auth_city_update::text, p.auth_city_update from profile_columns p
  union all select 'AUTH_EMAIL_UPDATE_REVOKED', 'false', p.auth_email_update::text, p.auth_email_update = false from profile_columns p
  union all select 'AUTH_RESTRICTED_UPDATE_REVOKED', 'false', p.auth_restricted_update::text, p.auth_restricted_update = false from profile_columns p
  union all select 'AUTH_GUEST_UPDATE_REVOKED', 'false', p.auth_guest_update::text, p.auth_guest_update = false from profile_columns p
  union all select 'AUTH_VISIBLE_UPDATE_REVOKED', 'false', p.auth_visible_update::text, p.auth_visible_update = false from profile_columns p
  union all select 'ANON_TABLE_SELECT_REVOKED', 'false', p.anon_table_select::text, p.anon_table_select = false from profile_columns p
  union all select 'PROFILES_RLS_ENABLED', 'true', r.enabled::text, r.enabled from rls r
  union all select 'PROFILES_SELECT_POLICY', 'true', r.select_policy::text, r.select_policy from rls r
  union all select 'PROFILES_UPDATE_POLICY', 'true', r.update_policy::text, r.update_policy from rls r
  union all select 'PERSON_CARD_RPC', 'true', s.person_card::text, s.person_card from substrate s
  union all select 'IS_ELIGIBLE_RPC', 'true', s.is_eligible::text, s.is_eligible from substrate s
  union all select 'SAFETY_BLOCK_RPC', 'true', s.safety_block::text, s.safety_block from substrate s
  union all select 'SAFETY_UNBLOCK_RPC', 'true', s.safety_unblock::text, s.safety_unblock from substrate s
  union all select 'SAFETY_BLOCKED_BETWEEN_RPC', 'true', s.blocked_between::text, s.blocked_between from substrate s
  union all select 'SAFETY_REPORT_RPC', 'true', s.safety_report::text, s.safety_report from substrate s
  union all select 'PROFILE_PRIVACY_TABLE', 'true', s.profile_privacy::text, s.profile_privacy from substrate s
  union all select 'BLOCKS_TABLE', 'true', s.blocks::text, s.blocks from substrate s
  union all select 'REPORTS_TABLE', 'true', s.reports::text, s.reports from substrate s
  union all select 'REPORTS_REPORTER_ID', 'true', c.reporter_id::text, c.reporter_id from report_columns c
  union all select 'REPORTS_CLIENT_MUTATION_ID', 'true', c.client_mutation_id::text, c.client_mutation_id from report_columns c
  union all select 'REPORTS_TARGET_USER_ID', 'true', c.target_user_id::text, c.target_user_id from report_columns c
  union all select 'REPORTS_STATUS', 'true', c.status::text, c.status from report_columns c
) report
order by check_name;
