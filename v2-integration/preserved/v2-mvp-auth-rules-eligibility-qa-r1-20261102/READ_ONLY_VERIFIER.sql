-- ============================================================================
-- READ_ONLY_VERIFIER — V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1
-- Sólo SELECT. No crea, no modifica, no borra. Seguro en QA y en Production.
--
-- Devuelve una tabla `check_name | expected | actual | pass` para que el dueño
-- pueda pegarla en el ticket de release.
-- ============================================================================

with
users as (
  select count(*)::bigint as n from auth.users
),
coverage as (
  select
    count(*) filter (where p.n = 0)::bigint as without_profile,
    count(*) filter (where p.n > 1)::bigint as duplicated
  from (
    select u.id, (select count(*) from public.profiles pr where pr.id = u.id) as n
    from auth.users u
  ) p
),
trigger_state as (
  select coalesce(max(case when t.tgenabled <> 'D' then 1 else 0 end), 0)::int as enabled
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'auth'
    and c.relname = 'users'
    and t.tgname = 'on_auth_user_created_profile'
),
required_functions as (
  select
    to_regprocedure('public.onboarding_get_state()') is not null as get_state,
    to_regprocedure('public.onboarding_accept_policy_age(text,text,boolean,text)') is not null as accept_policy_age,
    to_regprocedure('public.onboarding_complete(text,text)') is not null as complete,
    to_regprocedure('public.is_eligible(uuid)') is not null as is_eligible,
    to_regprocedure('public.app_get_rules()') is not null as app_get_rules,
    to_regprocedure('public.photo_get_rules()') is not null as photo_get_rules
),
required_tables as (
  select
    to_regclass('public.onboarding_policy_receipts') is not null as policy_receipts,
    to_regclass('public.onboarding_completions') is not null as completions,
    to_regclass('public.profile_photo_versions') is not null as photo_versions
),
settings as (
  select
    exists (select 1 from public.product_rules where is_active) as product_rules,
    (select value from public.platform_settings where key = 'photo_rules') is not null as photo_rules
),
restricted_column as (
  select exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'profiles' and column_name = 'access_restricted'
  ) as present
)
select * from (
  select 'AUTH_USERS_READABLE' as check_name, '>= 0' as expected, users.n::text as actual, users.n >= 0 as pass from users
  union all
  select 'USERS_WITHOUT_PROFILE', '0', coverage.without_profile::text, coverage.without_profile = 0 from coverage
  union all
  select 'USERS_WITH_DUPLICATE_PROFILE', '0', coverage.duplicated::text, coverage.duplicated = 0 from coverage
  union all
  select 'PROFILE_BOOTSTRAP_TRIGGER_ENABLED', '1', trigger_state.enabled::text, trigger_state.enabled = 1 from trigger_state
  union all
  select 'ONBOARDING_GET_STATE', 'true', required_functions.get_state::text, required_functions.get_state from required_functions
  union all
  select 'ONBOARDING_ACCEPT_POLICY_AGE', 'true', required_functions.accept_policy_age::text, required_functions.accept_policy_age from required_functions
  union all
  select 'ONBOARDING_COMPLETE', 'true', required_functions.complete::text, required_functions.complete from required_functions
  union all
  select 'IS_ELIGIBLE', 'true', required_functions.is_eligible::text, required_functions.is_eligible from required_functions
  union all
  select 'APP_GET_RULES', 'true', required_functions.app_get_rules::text, required_functions.app_get_rules from required_functions
  union all
  select 'PHOTO_GET_RULES', 'true', required_functions.photo_get_rules::text, required_functions.photo_get_rules from required_functions
  union all
  select 'TABLE_ONBOARDING_POLICY_RECEIPTS', 'true', required_tables.policy_receipts::text, required_tables.policy_receipts from required_tables
  union all
  select 'TABLE_ONBOARDING_COMPLETIONS', 'true', required_tables.completions::text, required_tables.completions from required_tables
  union all
  select 'TABLE_PROFILE_PHOTO_VERSIONS', 'true', required_tables.photo_versions::text, required_tables.photo_versions from required_tables
  union all
  select 'PRODUCT_RULES_ACTIVE_ROW', 'true', settings.product_rules::text, settings.product_rules from settings
  union all
  select 'PLATFORM_SETTING_PHOTO_RULES', 'true', settings.photo_rules::text, settings.photo_rules from settings
  union all
  select 'PROFILES_ACCESS_RESTRICTED_COLUMN', 'true', restricted_column.present::text, restricted_column.present from restricted_column
) report
order by check_name;
