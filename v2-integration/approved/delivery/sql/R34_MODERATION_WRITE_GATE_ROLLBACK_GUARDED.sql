-- CHACTIVO V2 · R34 · MODERATION WRITE GATE ROLLBACK · LOCAL ONLY
-- This reopens direct authenticated INSERT. It must not run while the server
-- endpoint is the only moderated write path unless Daniel explicitly approves.

begin;

do $guard$
begin
  if to_regclass('public.messages') is null then
    raise exception 'ROLLBACK_ABORT: public.messages is missing';
  end if;
  if not has_table_privilege('service_role', 'public.messages', 'INSERT') then
    raise exception 'ROLLBACK_ABORT: service_role INSERT is not available';
  end if;
  if to_regclass('public.message_moderation_locks') is not null then
    if exists (select 1 from public.message_moderation_locks limit 1) then
      raise exception 'ROLLBACK_ABORT: an active moderation lease exists';
    end if;
  end if;
end $guard$;

revoke all on function public.moderation_lock_acquire(text, uuid, integer) from service_role;
revoke all on function public.moderation_lock_release(text, uuid) from service_role;
revoke all on function public.moderated_message_insert(text, uuid, uuid, text, uuid, text, uuid) from service_role;
drop function if exists public.moderated_message_insert(text, uuid, uuid, text, uuid, text, uuid);
drop function if exists public.moderation_lock_acquire(text, uuid, integer);
drop function if exists public.moderation_lock_release(text, uuid);
drop table if exists public.message_moderation_locks;
grant insert on public.messages to authenticated;

commit;
