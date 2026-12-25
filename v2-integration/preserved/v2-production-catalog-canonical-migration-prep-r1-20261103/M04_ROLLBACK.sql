-- ============================================================================
-- M04_ROLLBACK.sql
-- Independent rollback for M04_PROFILES_ACCESS_RESTRICTED_CANDIDATE.sql.
--
-- PREPARATION ONLY. NOT APPLIED. NOT AUTHORIZED IN THIS GATE.
--
-- Removes the additive column only when no profile is restricted. If any
-- profile has access_restricted=true, the rollback aborts rather than erasing a
-- moderation decision. No table, profile or grant is removed.
-- ============================================================================

begin;

do $$
declare
  v_has_column boolean;
  v_has_restricted boolean;
begin
  select exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'profiles'
       and column_name = 'access_restricted'
  ) into v_has_column;

  if not v_has_column then
    raise notice 'M04_ROLLBACK: profiles.access_restricted is already absent; nothing to do';
    return;
  end if;

  execute 'select exists (select 1 from public.profiles where access_restricted is true)'
    into v_has_restricted;

  if v_has_restricted then
    raise exception 'M04_ROLLBACK_BLOCKED: profiles.access_restricted contains true values; archive or confirm before removal';
  end if;

  execute 'alter table public.profiles drop column access_restricted';
end $$;

commit;

notify pgrst, 'reload schema';
