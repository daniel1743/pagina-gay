-- ============================================================================
-- CHACTIVO V2 — R2_1 NOTIFICATION CLIENT-INSERT LOCKDOWN — APPLY DRAFT
-- PACKET_ID: R2_1_NOTIFICATIONS_CLIENT_INSERT_LOCKDOWN
-- EXECUTE: false
-- AUTHORIZATION: NOT GRANTED. Draft for review only. Do not run.
-- ============================================================================
-- Fresh read-only capture: 2026-10-22T20:01:00.971511Z
-- Project ref: uvggszuvxdrdbaaedqyr
-- Channel: official Supabase read-only query endpoint (psql over session pooler)
-- Evidence: R2_EVIDENCE/10_catalog.out.json, 14_counts.out.json,
--           15_function_hashes.out.json, 17_function_probe.out.json
--
-- WHY THIS PACKET EXISTS
--   public.notifications has an INSERT policy "Anyone can create notifications"
--   FOR ALL ROLES (roles={public}) WITH CHECK (true), and anon/authenticated
--   hold the table INSERT privilege. Any client can therefore fabricate a
--   server-origin notification for an arbitrary user_id. The FK to public.users
--   is not authorization: public.users itself accepts client INSERT.
--
-- DESIRED MODEL
--   client_insert:false
--   trusted_server_insert:true   (SECURITY DEFINER producers owned by postgres,
--                                 plus service_role)
--   recipient_read_own:true
--   recipient_mark_own_read:true
--
-- BLAST RADIUS
--   Exactly one policy and one privilege, for two client roles:
--     - DROP POLICY "Anyone can create notifications" ON public.notifications
--     - REVOKE INSERT ON public.notifications FROM anon, authenticated
--   Nothing else: columns, RLS flag, other policies, other privileges,
--   service_role, FK, indexes, realtime publication, triggers, producers.
--   The client does not INSERT notifications directly. Its Supabase read/update
--   paths use user_id = auth.uid().
--
-- NOT IN THIS PACKET (recorded, not fixed)
--   - public.users remains client-writable/readable until R2_3.
--   - anon keeps SELECT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER/MAINTAIN
--     privileges. RLS denies the DML policies, but TRUNCATE is outside RLS.
--   - notifications.user_id still references public.users(id).
--   - notification schema drift (read/body/notification_type) is R2_3.
--   - the absence of public.create_system_notification is R2_3/R4.
--
-- PRESTATE RECORDED (must match exactly, otherwise ABORT)
--   Table: public.notifications, owner postgres, RLS=true, FORCE=false
--   relacl: {postgres=arwdDxtm/postgres,anon=arwdDxtm/postgres,
--            authenticated=arwdDxtm/postgres,service_role=arwdDxtm/postgres}
--   Policies (8):
--     Anyone can create notifications  INSERT  roles={public}  check=true
--     Users can read own notifications SELECT roles={public}  using=(auth.uid()=user_id)
--     Users can update own notifications UPDATE roles={public} using=(auth.uid()=user_id)
--     notifications_own_delete          DELETE  roles={authenticated} using=(user_id=auth.uid())
--     notifications_own_read            SELECT  roles={authenticated} using=(user_id=auth.uid())
--     notifications_own_update          UPDATE  roles={authenticated} using/check=(user_id=auth.uid())
--     notifications_owner_select        SELECT  roles={authenticated} using=(user_id=auth.uid())
--     notifications_owner_update        UPDATE  roles={authenticated} using/check=(user_id=auth.uid())
--   Trusted producers (3), all SECURITY DEFINER owned by postgres:
--     send_private_request(uuid,text)        md5 a8e6d110c316687c97d8acf37a13e63a
--     respond_private_request(uuid,boolean)  md5 d03bfe3ac94f79f824b63a1b94192aa5
--     send_private_message(...)              md5 afb8ad6e7cb676440291d23053481f04
--   No notification triggers. No public.create_system_notification (17_function_probe).
-- ============================================================================

\set ON_ERROR_STOP on

begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- DRAFT_ONLY_LATCH: unconditional. The authorized execution variant must
-- be a NEW reviewed file; do not remove this block informally.
do $r2_draft_only_latch$
begin
  raise exception 'DRAFT_ONLY: R2_1 apply is not authorized; do not run';
end
$r2_draft_only_latch$;


-- ---------------------------------------------------------------------------
-- PRESTATE GUARD — fail closed on any drift
-- ---------------------------------------------------------------------------
do $r2_1_pre$
declare
  v_acl text;
  v_policy record;
  v_insert_policies integer;
  v_other_policies text[];
  v_writers text[];
begin
  if to_regclass('public.notifications') is null then
    raise exception 'R2_1_PRESTATE_FAILED: public.notifications missing';
  end if;

  if (select relrowsecurity from pg_class where oid = 'public.notifications'::regclass) is not true then
    raise exception 'R2_1_PRESTATE_FAILED: RLS not enabled on notifications';
  end if;

  select relacl::text into v_acl
  from pg_class where oid = 'public.notifications'::regclass;
  if v_acl is distinct from
     '{postgres=arwdDxtm/postgres,anon=arwdDxtm/postgres,authenticated=arwdDxtm/postgres,service_role=arwdDxtm/postgres}' then
    raise exception 'R2_1_PRESTATE_FAILED: notifications ACL drifted: %', v_acl;
  end if;

  if not has_table_privilege('anon', 'public.notifications', 'INSERT')
     or not has_table_privilege('authenticated', 'public.notifications', 'INSERT')
     or not has_table_privilege('service_role', 'public.notifications', 'INSERT') then
    raise exception 'R2_1_PRESTATE_FAILED: expected INSERT for anon/authenticated/service_role';
  end if;

  select count(*) into v_insert_policies
  from pg_policies
  where schemaname = 'public' and tablename = 'notifications' and cmd = 'INSERT';
  if v_insert_policies <> 1 then
    raise exception 'R2_1_PRESTATE_FAILED: expected exactly 1 INSERT policy, found %', v_insert_policies;
  end if;

  select * into v_policy
  from pg_policies
  where schemaname = 'public' and tablename = 'notifications'
    and policyname = 'Anyone can create notifications';
  if not found then
    raise exception 'R2_1_PRESTATE_FAILED: target policy missing';
  end if;
  if v_policy.permissive <> 'PERMISSIVE'
     or v_policy.roles::text[] <> array['public']::text[]
     or v_policy.qual is not null
     or v_policy.with_check is distinct from 'true' then
    raise exception 'R2_1_PRESTATE_FAILED: target policy definition drifted';
  end if;

  select array_agg(policyname::text order by policyname) into v_other_policies
  from pg_policies
  where schemaname = 'public' and tablename = 'notifications' and cmd <> 'INSERT';
  if v_other_policies is distinct from array[
       'Users can read own notifications',
       'Users can update own notifications',
       'notifications_own_delete',
       'notifications_own_read',
       'notifications_own_update',
       'notifications_owner_select',
       'notifications_owner_update']::text[] then
    raise exception 'R2_1_PRESTATE_FAILED: non-INSERT policy set drifted: %', v_other_policies;
  end if;

  select array_agg(p.proname::text order by p.proname) into v_writers
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and (p.prosrc ilike '%insert into public.notifications%'
      or p.prosrc ilike '%insert into notifications%'
      or p.prosrc ilike '%update public.notifications%'
      or p.prosrc ilike '%delete from public.notifications%');
  if v_writers is distinct from array[
       'respond_private_request',
       'send_private_message',
       'send_private_request']::text[] then
    raise exception 'R2_1_PRESTATE_FAILED: notification producer set drifted: %', v_writers;
  end if;

  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'create_system_notification'
  ) then
    raise exception 'R2_1_PRESTATE_FAILED: unexpected create_system_notification appeared; re-audit producers';
  end if;

  if exists (
    select 1 from pg_trigger
    where tgrelid = 'public.notifications'::regclass and not tgisinternal
  ) then
    raise exception 'R2_1_PRESTATE_FAILED: unexpected notification trigger appeared';
  end if;
end
$r2_1_pre$;

-- ---------------------------------------------------------------------------
-- MINIMAL APPLY
-- ---------------------------------------------------------------------------
drop policy "Anyone can create notifications" on public.notifications;
revoke insert on table public.notifications from anon, authenticated;

-- ---------------------------------------------------------------------------
-- POSTCONDITION
-- ---------------------------------------------------------------------------
do $r2_1_post$
declare
  v_insert_policies integer;
  v_remaining text[];
begin
  select count(*) into v_insert_policies
  from pg_policies
  where schemaname = 'public' and tablename = 'notifications' and cmd = 'INSERT';
  if v_insert_policies <> 0 then
    raise exception 'R2_1_POSTCONDITION_FAILED: INSERT policy still present';
  end if;

  if has_table_privilege('anon', 'public.notifications', 'INSERT')
     or has_table_privilege('authenticated', 'public.notifications', 'INSERT') then
    raise exception 'R2_1_POSTCONDITION_FAILED: client INSERT privilege survived';
  end if;

  if not has_table_privilege('service_role', 'public.notifications', 'INSERT') then
    raise exception 'R2_1_POSTCONDITION_FAILED: service_role lost INSERT';
  end if;

  if not has_table_privilege('authenticated', 'public.notifications', 'SELECT')
     or not has_table_privilege('authenticated', 'public.notifications', 'UPDATE')
     or not has_table_privilege('anon', 'public.notifications', 'SELECT') then
    raise exception 'R2_1_POSTCONDITION_FAILED: unrelated client read/update privilege changed';
  end if;

  select array_agg(policyname::text order by policyname) into v_remaining
  from pg_policies
  where schemaname = 'public' and tablename = 'notifications';
  if v_remaining is distinct from array[
       'Users can read own notifications',
       'Users can update own notifications',
       'notifications_own_delete',
       'notifications_own_read',
       'notifications_own_update',
       'notifications_owner_select',
       'notifications_owner_update']::text[] then
    raise exception 'R2_1_POSTCONDITION_FAILED: policy set unexpected: %', v_remaining;
  end if;
end
$r2_1_post$;

commit;

-- ============================================================================
-- ROLLBACK: see R2_1_NOTIFICATION_LOCKDOWN_ROLLBACK_DRAFT.sql
-- NOTE: the rollback reopens arbitrary client insertion. It requires a separate
-- explicit authorization after the apply is committed and verified.
-- ============================================================================
