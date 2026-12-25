-- ============================================================================
-- CHACTIVO V2 — R2_2 MEMBERSHIP left_at PRIVACY — ROLLBACK DRAFT
-- PACKET_ID: R2_2_MEMBERSHIP_LEFT_AT_HELPER
-- EXECUTE: false
-- AUTHORIZATION: NOT GRANTED. Draft for review only. Do not run.
-- ============================================================================
-- Restores the exact captured one-UUID definition:
--   md5(pg_get_functiondef) = 1254cabcb5a718a598b7a5e843d90572
-- It restores legacy exposure: a departed member with a conversation_members
-- row becomes "member" again. Requires separate explicit authorization.
--
-- REQUIRED INPUT BEFORE USE
--   Replace <R2_2_POST_APPLY_MD5> with the NOTICE emitted by the apply
--   transaction. The guard refuses to run while the placeholder remains.
-- ============================================================================

\set ON_ERROR_STOP on

begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- DRAFT_ONLY_LATCH: unconditional. The authorized execution variant must
-- be a NEW reviewed file; do not remove this block informally.
do $r2_draft_only_latch$
begin
  raise exception 'DRAFT_ONLY: R2_2 rollback is not authorized; do not run';
end
$r2_draft_only_latch$;


do $r2_2_rb_pre$
declare
  v_md5 text;
  v_b01_md5 text;
  v_owner text;
  v_secdef boolean;
  v_vol char;
  v_config text[];
  v_acl text;
begin
  if '<R2_2_POST_APPLY_MD5>' like '<%' then
    raise exception 'R2_2_ROLLBACK_REFUSED: post-apply md5 placeholder not filled';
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

  if v_md5 is distinct from '<R2_2_POST_APPLY_MD5>' then
    raise exception 'R2_2_ROLLBACK_REFUSED: definition is not the recorded poststate: %', v_md5;
  end if;
  if not exists (
    select 1 from pg_proc p
    where p.oid = 'public.is_conversation_member(uuid)'::regprocedure
      and p.prosrc ilike '%left_at is null%'
  ) then
    raise exception 'R2_2_ROLLBACK_REFUSED: poststate lacks left_at predicate';
  end if;
  if v_owner <> 'postgres' or v_secdef is not true or v_vol <> 's'
     or v_config is distinct from array['search_path=public'] then
    raise exception 'R2_2_ROLLBACK_REFUSED: helper attributes changed';
  end if;
  if v_acl is distinct from
     '{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres,service_role=X/postgres}' then
    raise exception 'R2_2_ROLLBACK_REFUSED: helper ACL changed: %', v_acl;
  end if;

  select md5(pg_get_functiondef(p.oid)) into v_b01_md5
  from pg_proc p
  where p.oid = 'public.is_conversation_member(uuid,uuid)'::regprocedure;
  if v_b01_md5 is distinct from 'ca446fb529e6221b8ab4aff3abecf1a7' then
    raise exception 'R2_2_ROLLBACK_REFUSED: B01 changed; out of scope';
  end if;
end
$r2_2_rb_pre$;

-- Restore the exact captured definition (no left_at predicate).
create or replace function public.is_conversation_member(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = p_conversation_id and user_id = auth.uid()
  );
$function$;

do $r2_2_rb_post$
declare
  v_md5 text;
  v_b01_md5 text;
begin
  select md5(pg_get_functiondef(p.oid)) into v_md5
  from pg_proc p
  where p.oid = 'public.is_conversation_member(uuid)'::regprocedure;

  if v_md5 is distinct from '1254cabcb5a718a598b7a5e843d90572' then
    raise exception 'R2_2_ROLLBACK_FAILED: restored definition md5 % does not match captured 1254cabcb5a718a598b7a5e843d90572', v_md5;
  end if;

  select md5(pg_get_functiondef(p.oid)) into v_b01_md5
  from pg_proc p
  where p.oid = 'public.is_conversation_member(uuid,uuid)'::regprocedure;
  if v_b01_md5 is distinct from 'ca446fb529e6221b8ab4aff3abecf1a7' then
    raise exception 'R2_2_ROLLBACK_FAILED: B01 changed';
  end if;
end
$r2_2_rb_post$;

commit;

-- ============================================================================
-- END OF ROLLBACK. Legacy left_at exposure is restored by design.
-- ============================================================================
