-- CH-01 B01 — RLS recursion hotfix ROLLBACK (frozen; do not edit)
-- Restores the certified post-Step2 definition (SECURITY INVOKER) and its grants.

create or replace function public.is_conversation_member(
  target_conversation_id uuid,
  target_user_id uuid
)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = coalesce(target_user_id, auth.uid())
      and cm.left_at is null
  );
$$;

grant execute on function public.is_conversation_member(uuid, uuid) to public;
grant execute on function public.is_conversation_member(uuid, uuid) to anon;
grant execute on function public.is_conversation_member(uuid, uuid) to authenticated;
grant execute on function public.is_conversation_member(uuid, uuid) to service_role;
