-- ============================================================================
-- M01_ROOMS_IS_PUBLIC_CANDIDATE.sql
-- Gate: V2_PRODUCTION_CATALOG_AND_CANONICAL_MIGRATION_PREP_R1
--
-- PREPARATION ONLY. NOT APPLIED. NOT AUTHORIZED IN THIS GATE.
--
-- Objective:
--   Add rooms.is_public with a fail-closed default, keep every legacy room
--   non-public, and expose only the row id='principal'.
--
-- Safety:
--   - additive column; no room is deleted or deactivated;
--   - no automatic public backfill of the 9 legacy rooms;
--   - principal must exist and be active before visibility is enabled;
--   - exactly one active public room is required at the end;
--   - any failed guard raises and rolls back the transaction.
--
-- Dependency:
--   This unit is independent of RLS and grants. RLS changes are separate and
--   remain BLOCKED_BY_CATALOG_CAPTURE.
-- ============================================================================

begin;

-- 1. Fail if the target table is absent.
do $$
begin
  if not exists (
    select 1
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relname = 'rooms'
       and c.relkind = 'r'
  ) then
    raise exception 'M01_ABORT: public.rooms does not exist';
  end if;
end $$;

-- 2. Add the column without imposing NOT NULL until existing rows are set.
alter table public.rooms
  add column if not exists is_public boolean;

-- 3. Any pre-existing NULL becomes non-public. This is the fail-closed value.
update public.rooms
   set is_public = false
 where is_public is null;

-- 4. Future inserts default to non-public, including rooms created by V1.
alter table public.rooms
  alter column is_public set default false;

alter table public.rooms
  alter column is_public set not null;

-- 5. Principal must exist, be unique and be active before it is made public.
do $$
declare
  v_principal_rows integer;
  v_principal_active boolean;
begin
  select count(*), bool_and(is_active)
    into v_principal_rows, v_principal_active
    from public.rooms
   where id = 'principal';

  if v_principal_rows <> 1 then
    raise exception 'M01_ABORT: expected exactly one principal room, found %', v_principal_rows;
  end if;

  if v_principal_active is distinct from true then
    raise exception 'M01_ABORT: principal room exists but is not active';
  end if;
end $$;

-- 6. Keep every legacy room out of the V2 public contract.
update public.rooms
   set is_public = false
 where id <> 'principal'
   and is_public is distinct from false;

-- 7. Enable visibility only for the verified principal row.
update public.rooms
   set is_public = true
 where id = 'principal'
   and is_active = true
   and is_public is distinct from true;

-- 8. Final structural and data guard.
do $$
declare
  v_active_public integer;
  v_non_principal_public integer;
  v_principal_public boolean;
begin
  select count(*)
    into v_active_public
    from public.rooms
   where is_active
     and is_public;

  select count(*)
    into v_non_principal_public
    from public.rooms
   where id <> 'principal'
     and is_public;

  select is_public
    into v_principal_public
    from public.rooms
   where id = 'principal';

  if v_active_public <> 1 then
    raise exception 'M01_ABORT: expected one active public room, found %', v_active_public;
  end if;

  if v_non_principal_public <> 0 then
    raise exception 'M01_ABORT: % non-principal rooms are public', v_non_principal_public;
  end if;

  if v_principal_public is distinct from true then
    raise exception 'M01_ABORT: principal room is not public';
  end if;
end $$;

commit;

notify pgrst, 'reload schema';

-- Rollback: M01_ROLLBACK.sql
-- Verifier: M01_VERIFIER.sql
