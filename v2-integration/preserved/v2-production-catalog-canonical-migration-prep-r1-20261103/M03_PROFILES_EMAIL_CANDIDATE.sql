-- ============================================================================
-- M03_PROFILES_EMAIL_CANDIDATE.sql
-- Gate: V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1
--
-- PREPARATION ONLY. NOT APPLIED. NOT AUTHORIZED IN THIS GATE.
--
-- Objective:
--   Add profiles.email as a nullable text column using an explicit additive
--   change. This is the missing substrate that the auth profile trigger and the
--   identity ledger require; it does not rely on CREATE TABLE IF NOT EXISTS.
--
-- Safety:
--   - no backfill from auth.users;
--   - no data is copied, invented or exposed;
--   - the migration aborts if the column would immediately be readable by
--     anon, readable by authenticated, or writable by authenticated.
--
-- Prerequisite:
--   PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql must be applied first (after its
--   own read-only snapshot). If authenticated still has table-level SELECT on
--   profiles, adding this column would expose it and this unit must stop.
-- ============================================================================

begin;

do $$
begin
  if not exists (
    select 1
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relname = 'profiles'
       and c.relkind = 'r'
  ) then
    raise exception 'M03_ABORT: public.profiles does not exist';
  end if;
end $$;

alter table public.profiles
  add column if not exists email text;

do $$
begin
  if not exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'profiles'
       and column_name = 'email'
       and data_type = 'text'
       and is_nullable = 'YES'
  ) then
    raise exception 'M03_ABORT: profiles.email was not created as nullable text';
  end if;

  if has_column_privilege('anon', 'public.profiles', 'email', 'SELECT') then
    raise exception 'M03_ABORT: anon can read profiles.email; fix grants before adding this column';
  end if;

  if has_column_privilege('authenticated', 'public.profiles', 'email', 'SELECT') then
    raise exception 'M03_ABORT: authenticated can read profiles.email; apply PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql first';
  end if;

  if has_column_privilege('authenticated', 'public.profiles', 'email', 'UPDATE') then
    raise exception 'M03_ABORT: authenticated can write profiles.email; fix grants before adding this column';
  end if;
end $$;

commit;

notify pgrst, 'reload schema';

-- Rollback: M03_ROLLBACK.sql
-- Verifier: M03_VERIFIER.sql
