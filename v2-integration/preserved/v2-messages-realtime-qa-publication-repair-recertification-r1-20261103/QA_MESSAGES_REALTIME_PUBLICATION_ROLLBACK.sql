-- ============================================================================
-- QA_MESSAGES_REALTIME_PUBLICATION_ROLLBACK.sql
-- Gate:   V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1
-- Target: lbabocnkvdxjuddbaarn (QA ONLY)
--
-- CLASSIFICATION: MANUAL_REVIEW_REQUIRED — DO NOT EXECUTE AUTOMATICALLY.
--
-- Why: if public.messages was already a publication member before any attempt,
-- removing it would destroy legitimate state. This rollback may run ONLY when:
--   (a) PRE_PUBLICATION_STATE.md proves MESSAGES_ALREADY_MEMBER = FALSE, and
--   (b) EXECUTION_RECEIPT.md proves THIS gate added it (REPAIR_OK), and
--   (c) the Owner has reviewed and authorized the rollback.
--
-- Fail-closed: without the explicit transaction-local authorization setting
-- below (uncommented by a human in this same transaction), the DO block raises
-- and nothing is changed.
-- ============================================================================

-- MANUAL STEP: uncomment ONLY after (a), (b) and (c) above are satisfied.
-- select set_config(
--   'chactivo.repair_rollback_authorized',
--   'V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_R1_MANUAL_REVIEW',
--   true
-- );

begin;

do $rollback$
declare
  v_pub_exists     boolean;
  v_for_all        boolean;
  v_is_member      boolean;
  v_before         text[];
  v_after          text[];
begin
  -- Authorization gate (must be set by a human in this transaction)
  if coalesce(current_setting('chactivo.repair_rollback_authorized', true), '')
     <> 'V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_R1_MANUAL_REVIEW' then
    raise exception
      'ROLLBACK_NOT_AUTHORIZED: manual review required; see QA_MESSAGES_REALTIME_PUBLICATION_ROLLBACK.sql header';
  end if;

  select exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    into v_pub_exists;
  if not v_pub_exists then
    raise exception 'GUARD_FAIL[publication_missing]';
  end if;

  select p.puballtables into v_for_all
    from pg_publication p
   where p.pubname = 'supabase_realtime';
  if v_for_all then
    raise exception 'GUARD_FAIL[for_all_tables]: refusing rollback on FOR ALL TABLES';
  end if;

  select exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
       and tablename = 'messages'
  ) into v_is_member;
  if not v_is_member then
    raise notice 'NOOP[not_member]: public.messages is not in supabase_realtime; nothing to roll back';
    return;
  end if;

  select coalesce(
           array_agg(schemaname || '.' || tablename order by schemaname, tablename),
           '{}'::text[]
         )
    into v_before
    from pg_publication_tables
   where pubname = 'supabase_realtime';
  raise notice 'PRE_ROLLBACK_MEMBERS[%]: %', cardinality(v_before), v_before;

  execute 'alter publication supabase_realtime drop table public.messages';

  select coalesce(
           array_agg(schemaname || '.' || tablename order by schemaname, tablename),
           '{}'::text[]
         )
    into v_after
    from pg_publication_tables
   where pubname = 'supabase_realtime';
  raise notice 'POST_ROLLBACK_MEMBERS[%]: %', cardinality(v_after), v_after;

  if ('public.messages' = any(v_after)) then
    raise exception 'POST_VERIFY_FAIL[messages_still_member]';
  end if;

  if cardinality(v_after) <> cardinality(v_before) - 1 then
    raise exception 'POST_VERIFY_FAIL[member_count_delta]: before=% after=%',
      cardinality(v_before), cardinality(v_after);
  end if;

  raise notice 'ROLLBACK_OK: public.messages removed from supabase_realtime (pre=% post=%)',
    cardinality(v_before), cardinality(v_after);
end
$rollback$;

commit;
