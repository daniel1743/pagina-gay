-- ============================================================================
-- M01_ROLLBACK.sql
-- Independent rollback for M01_ROOMS_IS_PUBLIC_CANDIDATE.sql.
--
-- PREPARATION ONLY. NOT APPLIED. NOT AUTHORIZED IN THIS GATE.
--
-- This rollback does not delete rooms, profiles, messages or any existing
-- table. It snapshots the values of the new column into a dedicated evidence
-- table before removing the column, so the visibility decision is not lost.
--
-- It aborts if any policy, view or other catalog object already depends on
-- rooms.is_public. Those dependencies must be removed by their own unit first.
-- ============================================================================

begin;

do $$
declare
  v_attnum integer;
  v_dependency record;
begin
  select a.attnum
    into v_attnum
    from pg_attribute a
   where a.attrelid = 'public.rooms'::regclass
     and a.attname = 'is_public'
     and a.attnum > 0
     and not a.attisdropped;

  if v_attnum is null then
    raise notice 'M01_ROLLBACK: rooms.is_public is already absent; nothing to do';
    return;
  end if;

  select d.classid::regclass as dependent_class, d.objid, d.deptype
    into v_dependency
    from pg_depend d
   where d.refclassid = 'pg_class'::regclass
     and d.refobjid = 'public.rooms'::regclass
     and d.refobjsubid = v_attnum
     and d.classid <> 'pg_attrdef'::regclass
   limit 1;

  if v_dependency.dependent_class is not null then
    raise exception
      'M01_ROLLBACK_BLOCKED: dependency % (objid %, deptype %) references rooms.is_public; remove it in its own unit first',
      v_dependency.dependent_class,
      v_dependency.objid,
      v_dependency.deptype;
  end if;

  execute '
    create table if not exists public.m01_rooms_is_public_rollback_snapshot (
      id text primary key,
      is_public boolean not null,
      captured_at timestamptz not null default now()
    )';

  execute '
    insert into public.m01_rooms_is_public_rollback_snapshot (id, is_public, captured_at)
    select id, is_public, now()
      from public.rooms
     where is_public is not null
    on conflict (id) do update
      set is_public = excluded.is_public,
          captured_at = excluded.captured_at';

  execute 'revoke all on table public.m01_rooms_is_public_rollback_snapshot from public, anon, authenticated';
  execute 'grant select on table public.m01_rooms_is_public_rollback_snapshot to service_role';

  execute 'alter table public.rooms drop column is_public';

  raise notice 'M01_ROLLBACK: rooms.is_public removed; values preserved in public.m01_rooms_is_public_rollback_snapshot';
end $$;

commit;

notify pgrst, 'reload schema';
