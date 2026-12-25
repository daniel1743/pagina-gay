-- ============================================================================
-- M02_ROLLBACK.sql
-- Independent rollback for M02_MESSAGES_COMPAT_CANDIDATE.sql.
--
-- PREPARATION ONLY. NOT APPLIED. NOT AUTHORIZED IN THIS GATE.
--
-- Removes only the M02 trigger/function and the two additive columns.
-- It does NOT touch messages.username, any message row, any index, any FK or
-- any table. Columns with real values are not removed: the rollback aborts and
-- requires an explicit owner decision and archive.
-- ============================================================================

begin;

-- 1. Remove the M02 trigger and function. This changes no data.
do $$
begin
  execute 'drop trigger if exists m02_messages_fill_username on public.messages';
  execute 'drop function if exists public.m02_messages_fill_username()';
end $$;

-- 2. Remove the additive columns only when they contain no evidence.
do $$
declare
  v_has_legacy boolean;
  v_has_historical boolean;
  v_has_values boolean;
begin
  select exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'messages'
       and column_name = 'legacy_source'
  ) into v_has_legacy;

  select exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'messages'
       and column_name = 'historical_author'
  ) into v_has_historical;

  if v_has_legacy then
    execute 'select exists (select 1 from public.messages where legacy_source is not null)'
      into v_has_values;
    if v_has_values then
      raise exception 'M02_ROLLBACK_BLOCKED: messages.legacy_source contains values; archive or confirm before removal';
    end if;
  end if;

  if v_has_historical then
    execute 'select exists (select 1 from public.messages where historical_author is not null)'
      into v_has_values;
    if v_has_values then
      raise exception 'M02_ROLLBACK_BLOCKED: messages.historical_author contains values; archive or confirm before removal';
    end if;
  end if;

  if v_has_legacy then
    execute 'alter table public.messages drop column legacy_source';
  end if;

  if v_has_historical then
    execute 'alter table public.messages drop column historical_author';
  end if;

  if not v_has_legacy and not v_has_historical then
    raise notice 'M02_ROLLBACK: provenance columns already absent; nothing to remove';
  end if;
end $$;

commit;

notify pgrst, 'reload schema';
