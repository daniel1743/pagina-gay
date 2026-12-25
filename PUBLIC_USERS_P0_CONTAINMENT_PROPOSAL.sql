-- =====================================================================
-- PUBLIC_USERS_P0_CONTAINMENT_PROPOSAL.sql
-- CHACTIVO_V2 · R2 PUBLIC USERS LEGACY CONTAINMENT · P0
--
-- DRAFT — NOT AUTHORIZED TO EXECUTE IN PRODUCTION.
-- Requires separate explicit owner authorization. This file was executed
-- only against a throwaway local cluster (127.0.0.1:55432, initdb).
--
-- SCOPE (smallest reversible containment):
--   1. stop untrusted client identity manufacture  (INSERT from anon/authenticated)
--   2. stop inappropriate email exposure           (SELECT from anon/authenticated)
--   3. remove the permissive RLS policies that authorize both
--
-- OUT OF SCOPE — deliberately untouched:
--   * the table itself, its columns, its data (none), its OIDs
--   * inbound FKs messages.user_id and notifications.user_id
--   * RLS enablement on the table
--   * grants held by service_role, postgres and the table owner
--   * every other table, policy, function and trigger in the database
--
-- WHY THIS IS SAFE (evidence: R2_PUBLIC_USERS_EVIDENCE, 2026-10-22):
--   public.users has 0 rows; no view, function, trigger or policy anywhere
--   references it; profiles.id -> auth.users(id) is the canonical identity;
--   the canonical client never queries public.users; the only structural
--   dependencies are two FKs from tables that are themselves empty.
--
-- ROLLBACK: PUBLIC_USERS_P0_CONTAINMENT_ROLLBACK.sql restores the exact
-- grant set and the three policy definitions captured on 2026-10-22.
-- =====================================================================

\set ON_ERROR_STOP on

begin;

-- Lock safety: fail fast rather than queue behind a long transaction.
set local lock_timeout = '5s';
set local statement_timeout = '30s';

-- ---------------------------------------------------------------------
-- GUARD 1 — DESTINATION
-- Abort unless this is the chactivo database shape we audited.
-- ---------------------------------------------------------------------
do $guard_destination$
declare
  v_users oid := to_regclass('public.users');
begin
  if current_database() <> 'postgres' then
    raise exception 'ABORT_DESTINATION: unexpected database %', current_database();
  end if;
  if v_users is null then
    raise exception 'ABORT_DESTINATION: public.users does not exist';
  end if;
  if (select relkind from pg_class where oid = v_users) <> 'r' then
    raise exception 'ABORT_DESTINATION: public.users is not an ordinary table';
  end if;
  if pg_get_userbyid((select relowner from pg_class where oid = v_users)) <> 'postgres' then
    raise exception 'ABORT_DESTINATION: public.users owner is not postgres';
  end if;
  -- chactivo-specific landmarks
  if to_regclass('public.profiles') is null
     or to_regclass('public.notifications') is null
     or to_regclass('public.messages') is null then
    raise exception 'ABORT_DESTINATION: expected chactivo tables are missing';
  end if;
  if not exists (
    select 1 from pg_constraint
    where contype = 'f'
      and conrelid = to_regclass('public.profiles')
      and confrelid = to_regclass('auth.users')
  ) then
    raise exception 'ABORT_DESTINATION: profiles -> auth.users FK not found';
  end if;
end
$guard_destination$;

-- ---------------------------------------------------------------------
-- GUARD 2 — FRESH PRESTATE
-- Abort unless the captured state still holds exactly.
-- ---------------------------------------------------------------------
do $guard_prestate$
declare
  v_users oid := to_regclass('public.users');
  v_policies int;
  v_fks int;
begin
  if (select count(*) from public.users) <> 0 then
    raise exception 'ABORT_PRESTATE: public.users is no longer empty (%). Re-audit required.',
      (select count(*) from public.users);
  end if;
  if (select count(*) from public.messages) <> 0 then
    raise exception 'ABORT_PRESTATE: public.messages is no longer empty (%). Dependent rows exist.',
      (select count(*) from public.messages);
  end if;
  if (select count(*) from public.notifications) <> 0 then
    raise exception 'ABORT_PRESTATE: public.notifications is no longer empty (%). Dependent rows exist.',
      (select count(*) from public.notifications);
  end if;

  select count(*) into v_policies from pg_policy where polrelid = v_users;
  if v_policies <> 3 then
    raise exception 'ABORT_PRESTATE: expected 3 policies on public.users, found %.', v_policies;
  end if;

  if not exists (select 1 from pg_policy
                 where polrelid = v_users and polname = 'Anyone can create user'
                   and polcmd = 'a' and polpermissive and polqual is null) then
    raise exception 'ABORT_PRESTATE: policy "Anyone can create user" changed.';
  end if;
  if not exists (select 1 from pg_policy
                 where polrelid = v_users and polname = 'Users can read all profiles'
                   and polcmd = 'r' and polpermissive
                   and pg_get_expr(polqual, polrelid) = 'true') then
    raise exception 'ABORT_PRESTATE: policy "Users can read all profiles" changed.';
  end if;
  if not exists (select 1 from pg_policy
                 where polrelid = v_users and polname = 'Users can update own profile'
                   and polcmd = 'w' and polpermissive) then
    raise exception 'ABORT_PRESTATE: policy "Users can update own profile" changed.';
  end if;

  select count(*) into v_fks from pg_constraint where contype = 'f' and confrelid = v_users;
  if v_fks <> 2 then
    raise exception 'ABORT_PRESTATE: expected 2 inbound FKs to public.users, found %.', v_fks;
  end if;

  if not (select relrowsecurity from pg_class where oid = v_users) then
    raise exception 'ABORT_PRESTATE: RLS is not enabled on public.users.';
  end if;
  if not has_table_privilege('anon', 'public.users', 'SELECT')
     or not has_table_privilege('anon', 'public.users', 'INSERT') then
    raise exception 'ABORT_PRESTATE: anon no longer holds SELECT/INSERT; already contained?';
  end if;
  if not has_table_privilege('authenticated', 'public.users', 'SELECT')
     or not has_table_privilege('authenticated', 'public.users', 'INSERT') then
    raise exception 'ABORT_PRESTATE: authenticated no longer holds SELECT/INSERT; already contained?';
  end if;

  raise notice 'PRESTATE OK: users=0 messages=0 notifications=0 policies=3 inbound_fks=2 rls=on';
end
$guard_prestate$;

-- ---------------------------------------------------------------------
-- CONTAINMENT — two kinds of privilege change only:
--   (a) client role grants revoked, (b) permissive policies removed
-- ---------------------------------------------------------------------
revoke all on table public.users from anon;
revoke all on table public.users from authenticated;

drop policy if exists "Anyone can create user"     on public.users;
drop policy if exists "Users can read all profiles" on public.users;
drop policy if exists "Users can update own profile" on public.users;

-- ---------------------------------------------------------------------
-- POSTCONDITIONS — verify, then commit only if all hold
-- ---------------------------------------------------------------------
do $postcondition$
declare
  v_users oid := to_regclass('public.users');
begin
  if has_table_privilege('anon', 'public.users', 'SELECT')
     or has_table_privilege('anon', 'public.users', 'INSERT')
     or has_table_privilege('anon', 'public.users', 'UPDATE')
     or has_table_privilege('anon', 'public.users', 'DELETE')
     or has_table_privilege('anon', 'public.users', 'TRUNCATE')
     or has_table_privilege('anon', 'public.users', 'REFERENCES')
     or has_table_privilege('anon', 'public.users', 'TRIGGER') then
    raise exception 'POSTCONDITION_FAILED: anon still holds a table privilege.';
  end if;

  if has_table_privilege('authenticated', 'public.users', 'SELECT')
     or has_table_privilege('authenticated', 'public.users', 'INSERT')
     or has_table_privilege('authenticated', 'public.users', 'UPDATE')
     or has_table_privilege('authenticated', 'public.users', 'DELETE')
     or has_table_privilege('authenticated', 'public.users', 'TRUNCATE')
     or has_table_privilege('authenticated', 'public.users', 'REFERENCES')
     or has_table_privilege('authenticated', 'public.users', 'TRIGGER') then
    raise exception 'POSTCONDITION_FAILED: authenticated still holds a table privilege.';
  end if;

  if exists (select 1 from pg_policy where polrelid = v_users) then
    raise exception 'POSTCONDITION_FAILED: policies remain on public.users.';
  end if;

  -- trusted paths must be untouched
  if not has_table_privilege('service_role', 'public.users', 'SELECT')
     or not has_table_privilege('service_role', 'public.users', 'INSERT') then
    raise exception 'POSTCONDITION_FAILED: service_role lost privileges.';
  end if;
  if not has_table_privilege('postgres', 'public.users', 'INSERT') then
    raise exception 'POSTCONDITION_FAILED: postgres lost privileges.';
  end if;

  -- structure and dependencies must be untouched
  if (select count(*) from pg_constraint where contype = 'f' and confrelid = v_users) <> 2 then
    raise exception 'POSTCONDITION_FAILED: inbound FK count changed.';
  end if;
  if not (select relrowsecurity from pg_class where oid = v_users) then
    raise exception 'POSTCONDITION_FAILED: RLS was disabled.';
  end if;
  if (select count(*) from public.users) <> 0 then
    raise exception 'POSTCONDITION_FAILED: row count changed.';
  end if;
  if (select count(*) from information_schema.columns
      where table_schema = 'public' and table_name = 'users') <> 9 then
    raise exception 'POSTCONDITION_FAILED: column set changed.';
  end if;

  raise notice 'POSTSTATE OK: client privileges revoked, policies removed, structure and FKs intact.';
end
$postcondition$;

commit;
