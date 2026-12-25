-- ============================================================================
-- M03_ROLLBACK.sql
-- Independent rollback for M03_PROFILES_EMAIL_CANDIDATE.sql.
--
-- PREPARATION ONLY. NOT APPLIED. NOT AUTHORIZED IN THIS GATE.
--
-- Removes the additive column only when it contains no email values. If any
-- profile has an email, the rollback aborts rather than destroying identity
-- evidence. No table, profile or grant is removed.
-- ============================================================================

begin;

do $$
declare
  v_has_column boolean;
  v_has_values boolean;
begin
  select exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'profiles'
       and column_name = 'email'
  ) into v_has_column;

  if not v_has_column then
    raise notice 'M03_ROLLBACK: profiles.email is already absent; nothing to do';
    return;
  end if;

  execute 'select exists (select 1 from public.profiles where email is not null)'
    into v_has_values;

  if v_has_values then
    raise exception 'M03_ROLLBACK_BLOCKED: profiles.email contains values; archive or confirm before removal';
  end if;

  execute 'alter table public.profiles drop column email';
end $$;

commit;

notify pgrst, 'reload schema';
