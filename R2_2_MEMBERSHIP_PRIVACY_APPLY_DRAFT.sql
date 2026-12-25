-- ============================================================================
-- CHACTIVO V2 — R2_2 MEMBERSHIP left_at PRIVACY — APPLY DRAFT
-- PACKET_ID: R2_2_MEMBERSHIP_LEFT_AT_HELPER
-- EXECUTE: false
-- AUTHORIZATION: NOT GRANTED. Draft for review only. Do not run.
-- ============================================================================
-- Fresh read-only capture: 2026-10-22T20:01:00.971511Z
-- Project ref: uvggszuvxdrdbaaedqyr
-- Evidence: R2_EVIDENCE/10_catalog.out.json, 15_function_hashes.out.json
--
-- WHY THIS PACKET EXISTS
--   public.is_conversation_member(p_conversation_id uuid) is the legacy
--   one-UUID overload. It returns true for ANY row in conversation_members,
--   including rows with left_at set. Four policies consume this exact overload:
--     conversations.conversations_member_read
--     conversation_members.conversation_members_member_read
--     private_messages.private_messages_member_read
--     private_messages.private_messages_own_update (WITH CHECK)
--   A departed member therefore keeps read access to conversation metadata and
--   messages, and can still pass the update CHECK, through those policies.
--
-- DESIRED MODEL
--   Active membership := conversation_members row with left_at IS NULL.
--
-- CHANGE (one object)
--   CREATE OR REPLACE public.is_conversation_member(uuid) adding:
--       and left_at is null
--   Owner postgres, SECURITY DEFINER, STABLE, search_path=public, and the
--   existing ACL are preserved by CREATE OR REPLACE (and asserted).
--
-- NOT IN THIS PACKET
--   - B01 overload is_conversation_member(uuid, uuid) is DO_NOT_CHANGE.
--   - conversations_member_read keeps OR created_by = auth.uid(); the creator
--     can still read conversation metadata after leaving. That requires a
--     separate policy packet (R2_2-B) and is not fixed by this helper.
--   - conversation_members_member_read keeps OR user_id = auth.uid(): a departed
--     user can still read their own membership row (their conversation_id).
--   - No leave path exists today: authenticated has no INSERT/UPDATE/DELETE on
--     conversation_members and there is no leave RPC. The defect is latent.
--   - No storage policy currently consumes the helper; no chat-private bucket.
--   - PUBLIC/anon EXECUTE on the helper is not changed. For anon, auth.uid() is
--     NULL, so the helper returns false; no membership oracle is opened.
--
-- PRESTATE RECORDED (exact)
--   md5(pg_get_functiondef) = 1254cabcb5a718a598b7a5e843d90572
--   owner = postgres, prosecdef = true, provolatile = 's'
--   proconfig = {search_path=public}
--   proacl = {=X/postgres,postgres=X/postgres,anon=X/postgres,
--             authenticated=X/postgres,service_role=X/postgres}
--   B01 md5 = ca446fb529e6221b8ab4aff3abecf1a7 (must not change)
-- ============================================================================

\set ON_ERROR_STOP on

begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- DRAFT_ONLY_LATCH: unconditional. The authorized execution variant must
-- be a NEW reviewed file; do not remove this block informally.
do $r2_draft_only_latch$
begin
  raise exception 'DRAFT_ONLY: R2_2 apply is not authorized; do not run';
end
$r2_draft_only_latch$;


-- ---------------------------------------------------------------------------
-- PRESTATE GUARD — exact definition, exact B01, exact attributes
-- ---------------------------------------------------------------------------
do $r2_2_pre$
declare
  v_md5 text;
  v_b01_md5 text;
  v_owner text;
  v_secdef boolean;
  v_vol char;
  v_config text[];
  v_acl text;
begin
  if to_regprocedure('public.is_conversation_member(uuid)') is null then
    raise exception 'R2_2_PRESTATE_FAILED: one-UUID helper missing';
  end if;
  if to_regprocedure('public.is_conversation_member(uuid,uuid)') is null then
    raise exception 'R2_2_PRESTATE_FAILED: B01 two-UUID helper missing';
  end if;

  select md5(pg_get_functiondef(p.oid)),
         pg_get_userbyid(p.proowner),
         p.prosecdef,
         p.provolatile,
         p.proconfig,
         p.proacl::text
    into v_md5, v_owner, v_secdef, v_vol, v_config, v_acl
  from pg_proc p
  where p.oid = 'public.is_conversation_member(uuid)'::regprocedure;

  if v_md5 is distinct from '1254cabcb5a718a598b7a5e843d90572' then
    raise exception 'R2_2_PRESTATE_FAILED: one-UUID definition drifted: %', v_md5;
  end if;
  if v_owner <> 'postgres' or v_secdef is not true or v_vol <> 's'
     or v_config is distinct from array['search_path=public'] then
    raise exception 'R2_2_PRESTATE_FAILED: helper attributes drifted';
  end if;
  if v_acl is distinct from
     '{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}' then
    raise exception 'R2_2_PRESTATE_FAILED: helper ACL drifted: %', v_acl;
  end if;

  select md5(pg_get_functiondef(p.oid)) into v_b01_md5
  from pg_proc p
  where p.oid = 'public.is_conversation_member(uuid,uuid)'::regprocedure;
  if v_b01_md5 is distinct from 'ca446fb529e6221b8ab4aff3abecf1a7' then
    raise exception 'R2_2_PRESTATE_FAILED: B01 definition drifted: %', v_b01_md5;
  end if;

  if exists (
    select 1
    from pg_proc p
    where p.oid = 'public.is_conversation_member(uuid)'::regprocedure
      and p.prosrc ilike '%left_at%'
  ) then
    raise exception 'R2_2_PRESTATE_FAILED: helper already references left_at; re-audit';
  end if;
end
$r2_2_pre$;

-- ---------------------------------------------------------------------------
-- MINIMAL APPLY — same signature, language, volatility, security, search_path
-- ---------------------------------------------------------------------------
create or replace function public.is_conversation_member(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = p_conversation_id
      and user_id = auth.uid()
      and left_at is null
  );
$function$;

-- ---------------------------------------------------------------------------
-- POSTCONDITION
-- ---------------------------------------------------------------------------
do $r2_2_post$
declare
  v_md5 text;
  v_owner text;
  v_secdef boolean;
  v_vol char;
  v_config text[];
  v_acl text;
  v_b01_md5 text;
  v_consumers text[];
begin
  select md5(pg_get_functiondef(p.oid)),
         pg_get_userbyid(p.proowner),
         p.prosecdef,
         p.provolatile,
         p.proconfig,
         p.proacl::text
    into v_md5, v_owner, v_secdef, v_vol, v_config, v_acl
  from pg_proc p
  where p.oid = 'public.is_conversation_member(uuid)'::regprocedure;

  if not exists (
    select 1 from pg_proc p
    where p.oid = 'public.is_conversation_member(uuid)'::regprocedure
      and p.prosrc ilike '%left_at is null%'
  ) then
    raise exception 'R2_2_POSTCONDITION_FAILED: left_at predicate absent';
  end if;
  if v_owner <> 'postgres' or v_secdef is not true or v_vol <> 's'
     or v_config is distinct from array['search_path=public'] then
    raise exception 'R2_2_POSTCONDITION_FAILED: helper attributes changed';
  end if;
  if v_acl is distinct from
     '{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}' then
    raise exception 'R2_2_POSTCONDITION_FAILED: helper ACL changed: %', v_acl;
  end if;

  select md5(pg_get_functiondef(p.oid)) into v_b01_md5
  from pg_proc p
  where p.oid = 'public.is_conversation_member(uuid,uuid)'::regprocedure;
  if v_b01_md5 is distinct from 'ca446fb529e6221b8ab4aff3abecf1a7' then
    raise exception 'R2_2_POSTCONDITION_FAILED: B01 changed';
  end if;

  select array_agg(tablename || '.' || policyname order by tablename, policyname)
    into v_consumers
  from pg_policies
  where schemaname = 'public'
    and (
      (qual ilike '%is_conversation_member(%' and qual not ilike '%is_conversation_member(%,%')
      or (with_check ilike '%is_conversation_member(%' and with_check not ilike '%is_conversation_member(%,%')
    );
  if v_consumers is distinct from array[
       'conversation_members.conversation_members_member_read',
       'conversations.conversations_member_read',
       'private_messages.private_messages_member_read',
       'private_messages.private_messages_own_update']::text[] then
    raise exception 'R2_2_POSTCONDITION_FAILED: one-UUID consumer set changed: %', v_consumers;
  end if;

  raise notice 'R2_2 post-apply definition md5 = % (record for rollback)', v_md5;
end
$r2_2_post$;

commit;

-- ============================================================================
-- RECORD the NOTICE value in private evidence before any rollback authorization.
-- ROLLBACK: see R2_2_MEMBERSHIP_PRIVACY_ROLLBACK_DRAFT.sql; it refuses to run
-- until the post-apply md5 is filled in.
-- ============================================================================
