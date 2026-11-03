-- CH-01 B01 — RLS recursion hotfix (frozen candidate; do not edit)
-- Object: public.is_conversation_member(uuid, uuid)
-- Effect: SECURITY DEFINER + anti-oracle guard. Policies unchanged.

create or replace function public.is_conversation_member(
  target_conversation_id uuid,
  target_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = coalesce(target_user_id, auth.uid())
      and cm.left_at is null
  )
  and (
    target_user_id is null
    or target_user_id = auth.uid()
    or exists (
      select 1
      from public.conversation_members self_m
      where self_m.conversation_id = target_conversation_id
        and self_m.user_id = auth.uid()
        and self_m.left_at is null
    )
  );
$$;

revoke all
  on function public.is_conversation_member(uuid, uuid)
  from public, anon;

grant execute
  on function public.is_conversation_member(uuid, uuid)
  to authenticated, service_role;
