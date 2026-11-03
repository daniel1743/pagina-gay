-- ============================================================================
-- CHACTIVO V2 — R2_1 NOTIFICATION CLIENT-INSERT LOCKDOWN — ROLLBACK DRAFT
-- PACKET_ID: R2_1_NOTIFICATIONS_CLIENT_INSERT_LOCKDOWN
-- EXECUTE: false
-- AUTHORIZATION: NOT GRANTED. Draft for review only. Do not run.
-- ============================================================================
-- Restores the exact semantic prestate captured on 2026-10-22T20:01:00Z:
--   - policy "Anyone can create notifications" INSERT PERMISSIVE roles={public}
--     WITH CHECK (true)
--   - INSERT privilege on public.notifications for anon and authenticated
--
-- WHAT THIS ROLLBACK DOES NOT DO
--   It does not restore the privileged ACL *representation*. The prestate had a
--   single ALL entry per role (anon=arwdDxtm/postgres). After apply + rollback,
--   each role has the same effective privileges with INSERT granted separately;
--   the ACL text may differ. Effective privileges are asserted post-rollback.
--
-- WARNING
--   This rollback reopens arbitrary notification insertion for every client,
--   including anon. It requires separate explicit authorization after the apply
--   has been committed and verified. Never run it as part of an apply window.
-- ============================================================================

\set ON_ERROR_STOP on

begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- DRAFT_ONLY_LATCH: unconditional. The authorized execution variant must
-- be a NEW reviewed file; do not remove this block informally.
do $r2_draft_only_latch$
begin
  raise exception 'DRAFT_ONLY: R2_1 rollback is not authorized; do not run';
end
$r2_draft_only_latch$;


-- ---------------------------------------------------------------------------
-- POST-APPLY GUARD — fail closed if the container drifted
-- ---------------------------------------------------------------------------
do $r2_1_rb_pre$
declare
  v_insert_policies integer;
  v_remaining text[];
  v_writers text[];
begin
  select count(*) into v_insert_policies
  from pg_policies
  where schemaname = 'public' and tablename = 'notifications' and cmd = 'INSERT';
  if v_insert_policies <> 0 then
    raise exception 'R2_1_ROLLBACK_REFUSED: an INSERT policy already exists';
  end if;

  if has_table_privilege('anon', 'public.notifications', 'INSERT')
     or has_table_privilege('authenticated', 'public.notifications', 'INSERT') then
    raise exception 'R2_1_ROLLBACK_REFUSED: client INSERT privilege already present';
  end if;

  if not has_table_privilege('service_role', 'public.notifications', 'INSERT') then
    raise exception 'R2_1_ROLLBACK_REFUSED: service_role INSERT missing; not the R2_1 poststate';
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
    raise exception 'R2_1_ROLLBACK_REFUSED: policy set is not the R2_1 poststate: %', v_remaining;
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
    raise exception 'R2_1_ROLLBACK_REFUSED: producer set drifted: %', v_writers;
  end if;
end
$r2_1_rb_pre$;

-- ---------------------------------------------------------------------------
-- ROLLBACK
-- ---------------------------------------------------------------------------
create policy "Anyone can create notifications"
  on public.notifications
  as permissive
  for insert
  to public
  with check (true);

grant insert on table public.notifications to anon, authenticated;

-- ---------------------------------------------------------------------------
-- POST-ROLLBACK ASSERTION
-- ---------------------------------------------------------------------------
do $r2_1_rb_post$
declare
  v_policy record;
begin
  if not has_table_privilege('anon', 'public.notifications', 'INSERT')
     or not has_table_privilege('authenticated', 'public.notifications', 'INSERT') then
    raise exception 'R2_1_ROLLBACK_FAILED: INSERT not restored';
  end if;

  select * into v_policy
  from pg_policies
  where schemaname = 'public' and tablename = 'notifications'
    and policyname = 'Anyone can create notifications';
  if not found
     or v_policy.permissive <> 'PERMISSIVE'
     or v_policy.cmd <> 'INSERT'
     or v_policy.roles::text[] <> array['public']::text[]
     or v_policy.qual is not null
     or v_policy.with_check is distinct from 'true' then
    raise exception 'R2_1_ROLLBACK_FAILED: restored policy is not the captured prestate';
  end if;

  if not has_table_privilege('service_role', 'public.notifications', 'INSERT')
     or not has_table_privilege('authenticated', 'public.notifications', 'SELECT')
     or not has_table_privilege('authenticated', 'public.notifications', 'UPDATE') then
    raise exception 'R2_1_ROLLBACK_FAILED: unrelated privileges changed';
  end if;
end
$r2_1_rb_post$;

commit;

-- ============================================================================
-- END OF ROLLBACK. This state is insecure by design: client INSERT is open.
-- ============================================================================
