-- =====================================================================
-- PUBLIC_USERS_P0_CONTAINMENT_ROLLBACK.sql
-- CHACTIVO_V2 · R2 PUBLIC USERS LEGACY CONTAINMENT · P0
--
-- DRAFT — NOT AUTHORIZED TO EXECUTE IN PRODUCTION.
--
-- Semantics: restores the EXACT pre-containment security model captured
-- on 2026-10-22 (grants + three policy definitions), i.e. returns the
-- surface to the known-vulnerable-but-audited state. Rollback is a
-- security regression by definition; it exists so the P0 change is
-- reversible without reconstructing the model from memory.
--
-- It does NOT restore data (containment never removed any) and does NOT
-- touch FKs, columns, or any other table.
-- =====================================================================

\set ON_ERROR_STOP on

begin;

set local lock_timeout = '5s';
set local statement_timeout = '30s';

-- GUARD: only run against a contained public.users in the expected shape.
do $guard$
declare
  v_users oid := to_regclass('public.users');
begin
  if v_users is null then
    raise exception 'ABORT_DESTINATION: public.users does not exist';
  end if;
  if current_database() <> 'postgres' then
    raise exception 'ABORT_DESTINATION: unexpected database %', current_database();
  end if;
  if exists (select 1 from pg_policy where polrelid = v_users) then
    raise exception 'ABORT_PRESTATE: policies already present; not in contained state.';
  end if;
  if has_table_privilege('anon', 'public.users', 'INSERT') then
    raise exception 'ABORT_PRESTATE: anon already holds INSERT; not in contained state.';
  end if;
  if (select count(*) from public.users) <> 0 then
    raise exception 'ABORT_PRESTATE: public.users is not empty; refusing to restore permissive access over data.';
  end if;
end
$guard$;

-- Restore the Supabase default grant set on this table.
grant all on table public.users to anon;
grant all on table public.users to authenticated;

-- Restore the three policies with their captured definitions.
create policy "Anyone can create user" on public.users
  as permissive for insert to public
  with check (true);

create policy "Users can read all profiles" on public.users
  as permissive for select to public
  using (true);

create policy "Users can update own profile" on public.users
  as permissive for update to public
  using (((auth.uid())::text = (id)::text));

-- POSTCONDITIONS: the security surface is back to the audited state.
do $postcondition$
declare
  v_users oid := to_regclass('public.users');
begin
  if (select count(*) from pg_policy where polrelid = v_users) <> 3 then
    raise exception 'ROLLBACK_FAILED: policy count is not 3.';
  end if;
  if not has_table_privilege('anon', 'public.users', 'INSERT')
     or not has_table_privilege('anon', 'public.users', 'SELECT') then
    raise exception 'ROLLBACK_FAILED: anon privileges not restored.';
  end if;
  if not has_table_privilege('authenticated', 'public.users', 'INSERT')
     or not has_table_privilege('authenticated', 'public.users', 'SELECT') then
    raise exception 'ROLLBACK_FAILED: authenticated privileges not restored.';
  end if;
  if not exists (select 1 from pg_policy
                 where polrelid = v_users and polname = 'Anyone can create user'
                   and polcmd = 'a' and polpermissive and polqual is null) then
    raise exception 'ROLLBACK_FAILED: "Anyone can create user" not restored identically.';
  end if;
  if not exists (select 1 from pg_policy
                 where polrelid = v_users and polname = 'Users can read all profiles'
                   and polcmd = 'r' and pg_get_expr(polqual, polrelid) = 'true') then
    raise exception 'ROLLBACK_FAILED: "Users can read all profiles" not restored identically.';
  end if;
  if (select count(*) from pg_constraint where contype = 'f' and confrelid = v_users) <> 2 then
    raise exception 'ROLLBACK_FAILED: inbound FK count changed.';
  end if;
  raise notice 'ROLLBACK OK: audited prestate restored.';
end
$postcondition$;

commit;
