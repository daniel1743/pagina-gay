-- ============================================================================
-- M04_PROFILES_ACCESS_RESTRICTED_CANDIDATE.sql
-- Gate: V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1
--
-- PREPARATION ONLY. NOT APPLIED. NOT AUTHORIZED IN THIS GATE.
--
-- Objective:
--   Add profiles.access_restricted with a fail-closed default of false using an
--   explicit additive change. This is the substrate consumed by is_eligible and
--   by moderator/admin flows; it does not rely on CREATE TABLE IF NOT EXISTS.
--
-- Safety:
--   - existing profiles receive false, never true;
--   - no profile is restricted by this migration;
--   - the migration aborts if anon can read the column, authenticated can read
--     it, or authenticated can write it.
--
-- Prerequisite:
--   PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql must be applied first (after its
--   own read-only snapshot). Otherwise a table-level SELECT/UPDATE would make
--   this new column client-visible or client-writable.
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
    raise exception 'M04_ABORT: public.profiles does not exist';
  end if;
end $$;

alter table public.profiles
  add column if not exists access_restricted boolean;

update public.profiles
   set access_restricted = false
 where access_restricted is null;

alter table public.profiles
  alter column access_restricted set default false;

alter table public.profiles
  alter column access_restricted set not null;

do $$
begin
  if not exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'profiles'
       and column_name = 'access_restricted'
       and data_type = 'boolean'
       and is_nullable = 'NO'
       and column_default ilike '%false%'
  ) then
    raise exception 'M04_ABORT: profiles.access_restricted has an unexpected shape';
  end if;

  if has_column_privilege('anon', 'public.profiles', 'access_restricted', 'SELECT') then
    raise exception 'M04_ABORT: anon can read profiles.access_restricted; fix grants first';
  end if;

  if has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'SELECT') then
    raise exception 'M04_ABORT: authenticated can read profiles.access_restricted; apply PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql first';
  end if;

  if has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'UPDATE') then
    raise exception 'M04_ABORT: authenticated can write profiles.access_restricted; fix grants before adding this column';
  end if;
end $$;

commit;

notify pgrst, 'reload schema';

-- Rollback: M04_ROLLBACK.sql
-- Verifier: M04_VERIFIER.sql
