-- ============================================================================
-- CHACTIVO V2 — PRODUCTION RLS / GRANTS VERIFIER (READ-ONLY)
-- GATE: V2_PRODUCTION_RLS_GRANTS_REALTIME_CANDIDATE_PREP_R1
-- STEP: P04 POST_VERIFIER
-- MODE: READ_ONLY — NO CREATE, NO ALTER, NO GRANT, NO DELETE
--
-- Devuelve check_name | expected | actual | pass.
-- Ejecutar SIEMPRE después del candidato P04. Antes del candidato, las filas
-- de policies/grants marcan FAIL y documentan exactamente la brecha.
--
-- No usa SQL dinámico. No escribe. No contacta QA.
-- ============================================================================

with
obj as (
  select
    to_regclass('public.profiles')                  is not null as profiles_present,
    to_regclass('public.rooms')                     is not null as rooms_present,
    to_regclass('public.messages')                  is not null as messages_present,
    to_regclass('public.blocks')                    is not null as blocks_present,
    to_regclass('public.reports')                   is not null as reports_present,
    to_regclass('public.onboarding_completions')    is not null as onboarding_completions_present,
    to_regclass('public.onboarding_policy_receipts') is not null as onboarding_receipts_present,
    to_regclass('public.profile_privacy')           is not null as profile_privacy_present,
    to_regclass('public.product_rules')             is not null as product_rules_present,
    to_regclass('public.platform_settings')         is not null as platform_settings_present,
    to_regclass('public.profile_photo_versions')    is not null as photo_versions_present,
    to_regclass('public.photo_reveal_requests')     is not null as photo_requests_present,
    to_regclass('public.photo_reveal_events')       is not null as photo_events_present,
    to_regclass('public.photo_reveal_events_id_seq') is not null as photo_events_seq_present
),
priv as (
  select
    case when to_regclass('public.profiles') is not null
      then has_table_privilege('authenticated','public.profiles','SELECT') else null end as auth_profiles_table_select,
    case when to_regclass('public.profiles') is not null
      then has_any_column_privilege('anon','public.profiles','SELECT') else null end as anon_profiles_any_select,
    case when to_regclass('public.profiles') is not null
      then has_column_privilege('authenticated','public.profiles','display_name','SELECT') else null end as auth_name_select,
    case when to_regclass('public.profiles') is not null
      then has_column_privilege('authenticated','public.profiles','display_name','UPDATE') else null end as auth_name_update,
    case when to_regclass('public.profiles') is not null
      then has_column_privilege('authenticated','public.profiles','email','SELECT') else null end as auth_email_select,
    case when to_regclass('public.profiles') is not null
      then has_column_privilege('authenticated','public.profiles','email','UPDATE') else null end as auth_email_update,
    case when to_regclass('public.profiles') is not null
      then has_column_privilege('authenticated','public.profiles','access_restricted','SELECT') else null end as auth_restricted_select,
    case when to_regclass('public.profiles') is not null
      then has_column_privilege('authenticated','public.profiles','is_guest','SELECT') else null end as auth_guest_select,
    case when to_regclass('public.rooms') is not null
      then has_table_privilege('anon','public.rooms','SELECT') else null end as anon_rooms_select,
    case when to_regclass('public.rooms') is not null
      then has_table_privilege('authenticated','public.rooms','SELECT') else null end as auth_rooms_select,
    case when to_regclass('public.rooms') is not null
      then has_table_privilege('authenticated','public.rooms','INSERT') else null end as auth_rooms_insert,
    case when to_regclass('public.rooms') is not null
      then has_table_privilege('authenticated','public.rooms','UPDATE') else null end as auth_rooms_update,
    case when to_regclass('public.rooms') is not null
      then has_table_privilege('authenticated','public.rooms','DELETE') else null end as auth_rooms_delete,
    case when to_regclass('public.messages') is not null
      then has_table_privilege('anon','public.messages','SELECT') else null end as anon_messages_select,
    case when to_regclass('public.messages') is not null
      then has_table_privilege('authenticated','public.messages','SELECT') else null end as auth_messages_select,
    case when to_regclass('public.messages') is not null
      then has_table_privilege('authenticated','public.messages','INSERT') else null end as auth_messages_insert,
    case when to_regclass('public.messages') is not null
      then has_table_privilege('authenticated','public.messages','UPDATE') else null end as auth_messages_update,
    case when to_regclass('public.messages') is not null
      then has_table_privilege('authenticated','public.messages','DELETE') else null end as auth_messages_delete,
    case when to_regclass('public.blocks') is not null
      then has_table_privilege('anon','public.blocks','SELECT') else null end as anon_blocks_select,
    case when to_regclass('public.blocks') is not null
      then has_table_privilege('authenticated','public.blocks','SELECT') else null end as auth_blocks_select,
    case when to_regclass('public.reports') is not null
      then has_table_privilege('anon','public.reports','SELECT') else null end as anon_reports_select,
    case when to_regclass('public.reports') is not null
      then has_table_privilege('authenticated','public.reports','SELECT') else null end as auth_reports_select,
    case when to_regclass('public.onboarding_completions') is not null
      then has_table_privilege('anon','public.onboarding_completions','SELECT') else null end as anon_onboarding_select,
    case when to_regclass('public.onboarding_completions') is not null
      then has_table_privilege('authenticated','public.onboarding_completions','SELECT') else null end as auth_onboarding_select,
    case when to_regclass('public.onboarding_policy_receipts') is not null
      then has_table_privilege('authenticated','public.onboarding_policy_receipts','SELECT') else null end as auth_receipts_select,
    case when to_regclass('public.profile_privacy') is not null
      then has_table_privilege('authenticated','public.profile_privacy','SELECT') else null end as auth_privacy_select,
    case when to_regclass('public.product_rules') is not null
      then has_table_privilege('authenticated','public.product_rules','SELECT') else null end as auth_rules_select,
    case when to_regclass('public.platform_settings') is not null
      then has_table_privilege('authenticated','public.platform_settings','SELECT') else null end as auth_settings_select,
    case when to_regclass('public.profile_photo_versions') is not null
      then has_table_privilege('authenticated','public.profile_photo_versions','SELECT') else null end as auth_photo_versions_select,
    case when to_regclass('public.photo_reveal_requests') is not null
      then has_table_privilege('authenticated','public.photo_reveal_requests','SELECT') else null end as auth_photo_requests_select,
    case when to_regclass('public.photo_reveal_events') is not null
      then has_table_privilege('authenticated','public.photo_reveal_events','SELECT') else null end as auth_photo_events_select,
    case when to_regclass('public.profiles') is not null
      then has_table_privilege('service_role','public.profiles','SELECT') else null end as svc_profiles_select,
    case when to_regclass('public.messages') is not null
      then has_table_privilege('service_role','public.messages','SELECT') else null end as svc_messages_select,
    case when to_regclass('public.photo_reveal_events_id_seq') is not null
      then has_sequence_privilege('service_role','public.photo_reveal_events_id_seq','USAGE') else null end as svc_photo_seq_usage,
    case when to_regclass('public.photo_reveal_events_id_seq') is not null
      then has_sequence_privilege('authenticated','public.photo_reveal_events_id_seq','USAGE') else null end as auth_photo_seq_usage
),
rls as (
  select
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='profiles'), false) as profiles_rls,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='rooms'), false) as rooms_rls,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='messages'), false) as messages_rls,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='blocks'), false) as blocks_rls,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='reports'), false) as reports_rls,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='onboarding_completions'), false) as onboarding_rls,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='onboarding_policy_receipts'), false) as receipts_rls,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='profile_privacy'), false) as privacy_rls,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='product_rules'), false) as rules_rls,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='platform_settings'), false) as settings_rls,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='profile_photo_versions'), false) as photo_versions_rls,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='photo_reveal_requests'), false) as photo_requests_rls,
    coalesce((select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
               where n.nspname='public' and c.relname='photo_reveal_events'), false) as photo_events_rls
),
pol as (
  select
    exists (select 1 from pg_policies where schemaname='public' and tablename='profiles'
             and policyname='profiles_select_self_or_visible' and cmd='r'
             and 'authenticated' = any(roles)
             and lower(coalesce(qual,'')) like '%profile_visible%'
             and lower(coalesce(qual,'')) like '%auth.uid%') as profiles_select_ok,
    exists (select 1 from pg_policies where schemaname='public' and tablename='profiles'
             and policyname='profiles_update_self' and cmd='w'
             and 'authenticated' = any(roles)
             and lower(coalesce(qual,'')) like '%auth.uid%'
             and lower(coalesce(with_check,'')) like '%auth.uid%') as profiles_update_ok,
    exists (select 1 from pg_policies where schemaname='public' and tablename='profiles'
             and policyname='profiles_select_visible') as profiles_old_name_present,
    (select count(*) from pg_policies where schemaname='public' and tablename='profiles'
      and cmd in ('r','*') and policyname <> 'profiles_select_self_or_visible') as profiles_extra_select,
    (select count(*) from pg_policies where schemaname='public' and tablename='profiles'
      and cmd in ('w','*') and policyname <> 'profiles_update_self') as profiles_extra_update,
    exists (select 1 from pg_policies where schemaname='public' and tablename='rooms'
             and policyname='rooms_select_active' and cmd='r'
             and 'authenticated' = any(roles)
             and lower(coalesce(qual,'')) like '%is_active%'
             and lower(coalesce(qual,'')) like '%is_public%') as rooms_select_ok,
    (select count(*) from pg_policies where schemaname='public' and tablename='rooms'
      and cmd in ('r','*') and policyname <> 'rooms_select_active') as rooms_extra_select,
    exists (select 1 from pg_policies where schemaname='public' and tablename='messages'
             and policyname='messages_select_public' and cmd='r'
             and 'authenticated' = any(roles)
             and lower(coalesce(qual,'')) like '%deleted_at%'
             and lower(coalesce(qual,'')) like '%is_public%') as messages_select_ok,
    exists (select 1 from pg_policies where schemaname='public' and tablename='messages'
             and policyname='messages_insert_author' and cmd='a'
             and 'authenticated' = any(roles)
             and lower(coalesce(with_check,'')) like '%author_id%'
             and lower(coalesce(with_check,'')) like '%is_eligible%'
             and lower(coalesce(with_check,'')) like '%legacy_source%'
             and lower(coalesce(with_check,'')) like '%media_bucket%') as messages_insert_ok,
    (select count(*) from pg_policies where schemaname='public' and tablename='messages'
      and cmd in ('r','*') and policyname <> 'messages_select_public') as messages_extra_select,
    (select count(*) from pg_policies where schemaname='public' and tablename='messages'
      and cmd in ('a','*') and policyname <> 'messages_insert_author') as messages_extra_insert,
    exists (select 1 from pg_policies where schemaname='public' and tablename='blocks'
             and policyname='blocks_select_own' and cmd='r'
             and 'authenticated' = any(roles)) as blocks_select_ok,
    exists (select 1 from pg_policies where schemaname='public' and tablename='reports'
             and policyname='reports_select_own' and cmd='r'
             and 'authenticated' = any(roles)) as reports_select_ok,
    exists (select 1 from pg_policies where schemaname='public' and tablename='onboarding_completions'
             and policyname='onboarding_completions_own_read' and cmd='r'
             and 'authenticated' = any(roles)) as onboarding_select_ok,
    exists (select 1 from pg_policies where schemaname='public' and tablename='profile_privacy'
             and policyname='profile_privacy_own_read' and cmd='r'
             and 'authenticated' = any(roles)) as privacy_select_ok,
    exists (select 1 from pg_policies where schemaname='storage' and tablename='objects'
             and policyname='profile_original_owner_insert' and cmd='a'
             and 'authenticated' = any(roles)) as storage_policy_ok
),
fn as (
  select
    to_regprocedure('public.is_eligible(uuid)') is not null as is_eligible_present,
    case when to_regprocedure('public.is_eligible(uuid)') is not null
      then has_function_privilege('authenticated','public.is_eligible(uuid)','EXECUTE') else null end as is_eligible_auth,
    case when to_regprocedure('public.is_eligible(uuid)') is not null
      then has_function_privilege('anon','public.is_eligible(uuid)','EXECUTE') else null end as is_eligible_anon,
    case when to_regprocedure('public.app_get_rules()') is not null
      then has_function_privilege('authenticated','public.app_get_rules()','EXECUTE') else null end as app_rules_auth,
    case when to_regprocedure('public.person_card(uuid)') is not null
      then has_function_privilege('authenticated','public.person_card(uuid)','EXECUTE') else null end as person_card_auth,
    case when to_regprocedure('public.safety_block(uuid,text)') is not null
      then has_function_privilege('authenticated','public.safety_block(uuid,text)','EXECUTE') else null end as safety_block_auth,
    case when to_regprocedure('public.safety_report(text,uuid,text,text,text)') is not null
      then has_function_privilege('authenticated','public.safety_report(text,uuid,text,text,text)','EXECUTE') else null end as safety_report_auth,
    case when to_regprocedure('public.safety_report_status(text)') is not null
      then has_function_privilege('authenticated','public.safety_report_status(text)','EXECUTE') else null end as safety_status_auth,
    case when to_regprocedure('public.photo_set_derivative(uuid,text,integer)') is not null
      then has_function_privilege('authenticated','public.photo_set_derivative(uuid,text,integer)','EXECUTE') else null end as photo_derivative_auth,
    case when to_regprocedure('public.photo_set_derivative(uuid,text,integer)') is not null
      then has_function_privilege('service_role','public.photo_set_derivative(uuid,text,integer)','EXECUTE') else null end as photo_derivative_svc,
    case when to_regprocedure('public.photo_rules()') is not null
      then has_function_privilege('authenticated','public.photo_rules()','EXECUTE') else null end as photo_rules_auth
),
pub as (
  select exists (select 1 from pg_publication where pubname='supabase_realtime') as realtime_pub_present,
         exists (select 1 from pg_publication_tables
                  where pubname='supabase_realtime' and schemaname='public' and tablename='messages') as messages_published,
         (select c.relreplident::text from pg_class c join pg_namespace n on n.oid=c.relnamespace
           where n.nspname='public' and c.relname='messages') as messages_replica_identity
)
select * from (
  -- Presencia de objetos
  select 'PROFILES_PRESENT' as check_name, 'true' as expected, o.profiles_present::text as actual, o.profiles_present as pass from obj o
  union all select 'ROOMS_PRESENT', 'true', o.rooms_present::text, o.rooms_present from obj o
  union all select 'MESSAGES_PRESENT', 'true', o.messages_present::text, o.messages_present from obj o
  union all select 'BLOCKS_PRESENT', 'true', o.blocks_present::text, o.blocks_present from obj o
  union all select 'REPORTS_PRESENT', 'true', o.reports_present::text, o.reports_present from obj o
  union all select 'ONBOARDING_COMPLETIONS_PRESENT', 'true', o.onboarding_completions_present::text, o.onboarding_completions_present from obj o
  union all select 'ONBOARDING_RECEIPTS_PRESENT', 'true', o.onboarding_receipts_present::text, o.onboarding_receipts_present from obj o
  union all select 'PROFILE_PRIVACY_PRESENT', 'true', o.profile_privacy_present::text, o.profile_privacy_present from obj o
  union all select 'PRODUCT_RULES_PRESENT', 'true', o.product_rules_present::text, o.product_rules_present from obj o
  union all select 'PLATFORM_SETTINGS_PRESENT', 'true', o.platform_settings_present::text, o.platform_settings_present from obj o
  union all select 'PHOTO_VERSIONS_PRESENT', 'true', o.photo_versions_present::text, o.photo_versions_present from obj o
  union all select 'PHOTO_REQUESTS_PRESENT', 'true', o.photo_requests_present::text, o.photo_requests_present from obj o
  union all select 'PHOTO_EVENTS_PRESENT', 'true', o.photo_events_present::text, o.photo_events_present from obj o

  -- Profiles
  union all select 'PROFILES_RLS_ENABLED', 'true', r.profiles_rls::text, r.profiles_rls from rls r
  union all select 'PROFILES_SELECT_POLICY_OK', 'true', p.profiles_select_ok::text, p.profiles_select_ok from pol p
  union all select 'PROFILES_UPDATE_POLICY_OK', 'true', p.profiles_update_ok::text, p.profiles_update_ok from pol p
  union all select 'PROFILES_OLD_POLICY_NAME_ABSENT', 'false', p.profiles_old_name_present::text, p.profiles_old_name_present = false from pol p
  union all select 'PROFILES_EXTRA_SELECT_POLICIES', '0', p.profiles_extra_select::text, p.profiles_extra_select = 0 from pol p
  union all select 'PROFILES_EXTRA_UPDATE_POLICIES', '0', p.profiles_extra_update::text, p.profiles_extra_update = 0 from pol p
  union all select 'PROFILES_AUTH_TABLE_SELECT_REVOKED', 'false', v.auth_profiles_table_select::text, v.auth_profiles_table_select = false from priv v
  union all select 'PROFILES_ANON_ANY_SELECT_REVOKED', 'false', v.anon_profiles_any_select::text, v.anon_profiles_any_select = false from priv v
  union all select 'PROFILES_AUTH_NAME_SELECT', 'true', v.auth_name_select::text, v.auth_name_select from priv v
  union all select 'PROFILES_AUTH_NAME_UPDATE', 'true', v.auth_name_update::text, v.auth_name_update from priv v
  union all select 'PROFILES_AUTH_EMAIL_SELECT_REVOKED', 'false', v.auth_email_select::text, v.auth_email_select = false from priv v
  union all select 'PROFILES_AUTH_EMAIL_UPDATE_REVOKED', 'false', v.auth_email_update::text, v.auth_email_update = false from priv v
  union all select 'PROFILES_AUTH_RESTRICTED_SELECT_REVOKED', 'false', v.auth_restricted_select::text, v.auth_restricted_select = false from priv v
  union all select 'PROFILES_AUTH_GUEST_SELECT_REVOKED', 'false', v.auth_guest_select::text, v.auth_guest_select = false from priv v
  union all select 'PROFILES_SERVICE_ROLE_SELECT', 'true', v.svc_profiles_select::text, v.svc_profiles_select from priv v

  -- Rooms
  union all select 'ROOMS_RLS_ENABLED', 'true', r.rooms_rls::text, r.rooms_rls from rls r
  union all select 'ROOMS_SELECT_POLICY_OK', 'true', p.rooms_select_ok::text, p.rooms_select_ok from pol p
  union all select 'ROOMS_EXTRA_SELECT_POLICIES', '0', p.rooms_extra_select::text, p.rooms_extra_select = 0 from pol p
  union all select 'ROOMS_ANON_SELECT_REVOKED', 'false', v.anon_rooms_select::text, v.anon_rooms_select = false from priv v
  union all select 'ROOMS_AUTH_SELECT_GRANTED', 'true', v.auth_rooms_select::text, v.auth_rooms_select from priv v
  union all select 'ROOMS_AUTH_INSERT_REVOKED', 'false', v.auth_rooms_insert::text, v.auth_rooms_insert = false from priv v
  union all select 'ROOMS_AUTH_UPDATE_REVOKED', 'false', v.auth_rooms_update::text, v.auth_rooms_update = false from priv v
  union all select 'ROOMS_AUTH_DELETE_REVOKED', 'false', v.auth_rooms_delete::text, v.auth_rooms_delete = false from priv v

  -- Messages
  union all select 'MESSAGES_RLS_ENABLED', 'true', r.messages_rls::text, r.messages_rls from rls r
  union all select 'MESSAGES_SELECT_POLICY_OK', 'true', p.messages_select_ok::text, p.messages_select_ok from pol p
  union all select 'MESSAGES_INSERT_POLICY_OK', 'true', p.messages_insert_ok::text, p.messages_insert_ok from pol p
  union all select 'MESSAGES_EXTRA_SELECT_POLICIES', '0', p.messages_extra_select::text, p.messages_extra_select = 0 from pol p
  union all select 'MESSAGES_EXTRA_INSERT_POLICIES', '0', p.messages_extra_insert::text, p.messages_extra_insert = 0 from pol p
  union all select 'MESSAGES_ANON_SELECT_REVOKED', 'false', v.anon_messages_select::text, v.anon_messages_select = false from priv v
  union all select 'MESSAGES_AUTH_SELECT_GRANTED', 'true', v.auth_messages_select::text, v.auth_messages_select from priv v
  union all select 'MESSAGES_AUTH_INSERT_GRANTED', 'true', v.auth_messages_insert::text, v.auth_messages_insert from priv v
  union all select 'MESSAGES_AUTH_UPDATE_REVOKED', 'false', v.auth_messages_update::text, v.auth_messages_update = false from priv v
  union all select 'MESSAGES_AUTH_DELETE_REVOKED', 'false', v.auth_messages_delete::text, v.auth_messages_delete = false from priv v
  union all select 'MESSAGES_SERVICE_ROLE_SELECT', 'true', v.svc_messages_select::text, v.svc_messages_select from priv v

  -- Blocks / reports
  union all select 'BLOCKS_RLS_ENABLED', 'true', r.blocks_rls::text, r.blocks_rls from rls r
  union all select 'BLOCKS_SELECT_POLICY_OK', 'true', p.blocks_select_ok::text, p.blocks_select_ok from pol p
  union all select 'BLOCKS_ANON_SELECT_REVOKED', 'false', v.anon_blocks_select::text, v.anon_blocks_select = false from priv v
  union all select 'BLOCKS_AUTH_SELECT_GRANTED', 'true', v.auth_blocks_select::text, v.auth_blocks_select from priv v
  union all select 'REPORTS_RLS_ENABLED', 'true', r.reports_rls::text, r.reports_rls from rls r
  union all select 'REPORTS_SELECT_POLICY_OK', 'true', p.reports_select_ok::text, p.reports_select_ok from pol p
  union all select 'REPORTS_ANON_SELECT_REVOKED', 'false', v.anon_reports_select::text, v.anon_reports_select = false from priv v
  union all select 'REPORTS_AUTH_SELECT_GRANTED', 'true', v.auth_reports_select::text, v.auth_reports_select from priv v

  -- Onboarding / privacy / settings
  union all select 'ONBOARDING_RLS_ENABLED', 'true', r.onboarding_rls::text, r.onboarding_rls from rls r
  union all select 'ONBOARDING_SELECT_POLICY_OK', 'true', p.onboarding_select_ok::text, p.onboarding_select_ok from pol p
  union all select 'ONBOARDING_ANON_SELECT_REVOKED', 'false', v.anon_onboarding_select::text, v.anon_onboarding_select = false from priv v
  union all select 'ONBOARDING_AUTH_SELECT_GRANTED', 'true', v.auth_onboarding_select::text, v.auth_onboarding_select from priv v
  union all select 'ONBOARDING_RECEIPTS_RLS_ENABLED', 'true', r.receipts_rls::text, r.receipts_rls from rls r
  union all select 'ONBOARDING_RECEIPTS_AUTH_SELECT_REVOKED', 'false', v.auth_receipts_select::text, v.auth_receipts_select = false from priv v
  union all select 'PROFILE_PRIVACY_RLS_ENABLED', 'true', r.privacy_rls::text, r.privacy_rls from rls r
  union all select 'PROFILE_PRIVACY_POLICY_OK', 'true', p.privacy_select_ok::text, p.privacy_select_ok from pol p
  union all select 'PROFILE_PRIVACY_AUTH_SELECT_REVOKED', 'false', v.auth_privacy_select::text, v.auth_privacy_select = false from priv v
  union all select 'PRODUCT_RULES_RLS_ENABLED', 'true', r.rules_rls::text, r.rules_rls from rls r
  union all select 'PRODUCT_RULES_AUTH_SELECT_REVOKED', 'false', v.auth_rules_select::text, v.auth_rules_select = false from priv v
  union all select 'PLATFORM_SETTINGS_RLS_ENABLED', 'true', r.settings_rls::text, r.settings_rls from rls r
  union all select 'PLATFORM_SETTINGS_AUTH_SELECT_REVOKED', 'false', v.auth_settings_select::text, v.auth_settings_select = false from priv v

  -- Photo P1
  union all select 'PHOTO_VERSIONS_RLS_ENABLED', 'true', r.photo_versions_rls::text, r.photo_versions_rls from rls r
  union all select 'PHOTO_VERSIONS_AUTH_SELECT_REVOKED', 'false', v.auth_photo_versions_select::text, v.auth_photo_versions_select = false from priv v
  union all select 'PHOTO_REQUESTS_RLS_ENABLED', 'true', r.photo_requests_rls::text, r.photo_requests_rls from rls r
  union all select 'PHOTO_REQUESTS_AUTH_SELECT_REVOKED', 'false', v.auth_photo_requests_select::text, v.auth_photo_requests_select = false from priv v
  union all select 'PHOTO_EVENTS_RLS_ENABLED', 'true', r.photo_events_rls::text, r.photo_events_rls from rls r
  union all select 'PHOTO_EVENTS_AUTH_SELECT_REVOKED', 'false', v.auth_photo_events_select::text, v.auth_photo_events_select = false from priv v
  union all select 'PHOTO_EVENTS_SEQ_SERVICE_USAGE', 'true', v.svc_photo_seq_usage::text, v.svc_photo_seq_usage from priv v
  union all select 'PHOTO_EVENTS_SEQ_AUTH_USAGE_REVOKED', 'false', v.auth_photo_seq_usage::text, v.auth_photo_seq_usage = false from priv v
  union all select 'STORAGE_POLICY_PROFILE_ORIGINAL_INSERT_OK', 'true', p.storage_policy_ok::text, p.storage_policy_ok from pol p

  -- Funciones / RPC
  union all select 'IS_ELIGIBLE_PRESENT', 'true', f.is_eligible_present::text, f.is_eligible_present from fn f
  union all select 'IS_ELIGIBLE_AUTH_EXECUTE', 'true', f.is_eligible_auth::text, f.is_eligible_auth from fn f
  union all select 'IS_ELIGIBLE_ANON_EXECUTE_REVOKED', 'false', f.is_eligible_anon::text, f.is_eligible_anon = false from fn f
  union all select 'APP_GET_RULES_AUTH_EXECUTE', 'true', f.app_rules_auth::text, f.app_rules_auth from fn f
  union all select 'PERSON_CARD_AUTH_EXECUTE', 'true', f.person_card_auth::text, f.person_card_auth from fn f
  union all select 'SAFETY_BLOCK_AUTH_EXECUTE', 'true', f.safety_block_auth::text, f.safety_block_auth from fn f
  union all select 'SAFETY_REPORT_AUTH_EXECUTE', 'true', f.safety_report_auth::text, f.safety_report_auth from fn f
  union all select 'SAFETY_REPORT_STATUS_AUTH_EXECUTE_REVOKED', 'false', f.safety_status_auth::text, f.safety_status_auth = false from fn f
  union all select 'PHOTO_SET_DERIVATIVE_AUTH_EXECUTE_REVOKED', 'false', f.photo_derivative_auth::text, f.photo_derivative_auth = false from fn f
  union all select 'PHOTO_SET_DERIVATIVE_SERVICE_EXECUTE', 'true', f.photo_derivative_svc::text, f.photo_derivative_svc from fn f
  union all select 'PHOTO_RULES_AUTH_EXECUTE', 'true', f.photo_rules_auth::text, f.photo_rules_auth from fn f

  -- Realtime prerequisites: INFO en P04; el FAIL/PASS de publication vive en
  -- PRODUCTION_REALTIME_PUBLICATION_VERIFIER_READONLY.sql (P05).
  union all select 'REALTIME_PUBLICATION_PRESENT_INFO', 'INFO_P05', p.realtime_pub_present::text, true from pub p
  union all select 'MESSAGES_PUBLISHED_INFO', 'INFO_P05', p.messages_published::text, true from pub p
  union all select 'MESSAGES_REPLICA_IDENTITY_INFO', 'INFO', coalesce(p.messages_replica_identity,'missing'), true from pub p
) t;
