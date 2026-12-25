-- ============================================================================
-- QA_MESSAGES_REALTIME_PUBLICATION_REPAIR.sql
-- Gate:   V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1
-- Target: lbabocnkvdxjuddbaarn  (QA ONLY)
--         uvggszuvxdrdbaaedqyr  (PRODUCTION) IS ABSOLUTELY FORBIDDEN
--
-- Scope: add EXACTLY public.messages to supabase_realtime. Nothing else.
-- Runs in ONE transaction. Every guard is fail-closed: on any failure the
-- transaction aborts and the publication is left unchanged.
--
-- Execution procedure: see EXECUTION_RECEIPT.md. Run once, in the QA SQL
-- Editor, as the publication owner (postgres).
-- ============================================================================

begin;

do $repair$
declare
  v_pub_exists      boolean;
  v_for_all         boolean;
  v_messages_exists boolean;
  v_already_member  boolean;
  v_qa_marker       bigint;
  v_principal       boolean;
  v_before          text[];
  v_after           text[];
begin
  -- Guard 1: publication exists
  select exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    into v_pub_exists;
  if not v_pub_exists then
    raise exception 'GUARD_FAIL[publication_missing]: supabase_realtime does not exist';
  end if;

  -- Guard 2: publication is NOT FOR ALL TABLES
  select p.puballtables into v_for_all
    from pg_publication p
   where p.pubname = 'supabase_realtime';
  if v_for_all then
    raise exception 'GUARD_FAIL[for_all_tables]: supabase_realtime is FOR ALL TABLES; STOP per gate';
  end if;

  -- Guard 3: public.messages exists as a table (ordinary or partitioned)
  select exists (
    select 1
      from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relname = 'messages'
       and c.relkind in ('r', 'p')
  ) into v_messages_exists;
  if not v_messages_exists then
    raise exception 'GUARD_FAIL[messages_missing]: public.messages is not a table';
  end if;

  -- Guard 4: messages not already a member (if it is, NO-OP, no re-add)
  select exists (
    select 1
      from pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
       and tablename = 'messages'
  ) into v_already_member;
  if v_already_member then
    raise notice 'NOOP[already_member]: public.messages already in supabase_realtime; no change';
    return;
  end if;

  -- Guard 5: QA environment marker (data-based, not circuitumstantial).
  -- This exact import batch belongs to the QA Principal500 foundation.
  select count(*) into v_qa_marker
    from public.messages
   where import_batch = 'principal500-qa-retry-r1-20261103-1210';
  if v_qa_marker = 0 then
    raise exception 'GUARD_FAIL[not_qa]: QA Principal500 marker batch absent; refusing to run';
  end if;

  -- Guard 6: certified QA principal room present
  select exists (select 1 from public.rooms where id = 'principal')
    into v_principal;
  if not v_principal then
    raise exception 'GUARD_FAIL[principal_missing]: principal room absent; not the certified QA base';
  end if;

  -- Capture members before (evidence for the receipt)
  select coalesce(
           array_agg(schemaname || '.' || tablename order by schemaname, tablename),
           '{}'::text[]
         )
    into v_before
    from pg_publication_tables
   where pubname = 'supabase_realtime';
  raise notice 'PRE_MEMBERS[%]: %', cardinality(v_before), v_before;

  -- The ONLY mutation
  execute 'alter publication supabase_realtime add table public.messages';

  -- Capture members after
  select coalesce(
           array_agg(schemaname || '.' || tablename order by schemaname, tablename),
           '{}'::text[]
         )
    into v_after
    from pg_publication_tables
   where pubname = 'supabase_realtime';
  raise notice 'POST_MEMBERS[%]: %', cardinality(v_after), v_after;

  -- Post-verify 1: messages is now a member
  if not ('public.messages' = any(v_after)) then
    raise exception 'POST_VERIFY_FAIL[messages_not_member]';
  end if;

  -- Post-verify 2: exactly one member was added
  if cardinality(v_after) <> cardinality(v_before) + 1 then
    raise exception 'POST_VERIFY_FAIL[member_count_delta]: before=% after=%',
      cardinality(v_before), cardinality(v_after);
  end if;

  -- Post-verify 3: no pre-existing member was removed
  if exists (
    select 1
      from unnest(v_before) b
     where b <> 'public.messages'
       and not exists (select 1 from unnest(v_after) a where a = b)
  ) then
    raise exception 'POST_VERIFY_FAIL[existing_member_removed]';
  end if;

  raise notice 'REPAIR_OK: public.messages added to supabase_realtime (pre=% post=%)',
    cardinality(v_before), cardinality(v_after);
end
$repair$;

commit;
