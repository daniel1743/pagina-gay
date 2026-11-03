\pset pager off
\pset format unaligned
\pset tuples_only on
begin read only;
do $guard$
begin
  if current_setting('transaction_read_only') <> 'on' then
    raise exception 'READ_ONLY_GUARD_FAILED';
  end if;
end
$guard$;
select jsonb_pretty(jsonb_build_object(
  'transaction_read_only', current_setting('transaction_read_only'),
  'counts_only_no_rows', true,
  'auth_users', (select count(*) from auth.users),
  'public_users', (select count(*) from public.users),
  'profiles', (select count(*) from public.profiles),
  'public_users_missing_from_auth', (
    select count(*) from public.users u
    where not exists (select 1 from auth.users a where a.id = u.id)
  ),
  'auth_users_missing_from_public_users', (
    select count(*) from auth.users a
    where not exists (select 1 from public.users u where u.id = a.id)
  ),
  'profiles_missing_from_public_users', (
    select count(*) from public.profiles p
    where not exists (select 1 from public.users u where u.id = p.id)
  ),
  'notifications', (select count(*) from public.notifications),
  'notifications_user_id_not_in_public_users', (
    select count(*) from public.notifications n
    where not exists (select 1 from public.users u where u.id = n.user_id)
  ),
  'notifications_user_id_not_in_auth_users', (
    select count(*) from public.notifications n
    where not exists (select 1 from auth.users a where a.id = n.user_id)
  ),
  'notifications_read_true', (select count(*) from public.notifications where read is true),
  'notifications_is_read_true', (select count(*) from public.notifications where is_read is true),
  'notifications_is_read_only', (
    select count(*) from public.notifications where is_read is true and read is false
  ),
  'notifications_body_nonempty', (select count(*) from public.notifications where coalesce(body, '') <> ''),
  'notifications_message_empty', (select count(*) from public.notifications where coalesce(message, '') = ''),
  'notifications_with_actor_id', (select count(*) from public.notifications where actor_id is not null),
  'conversations', (select count(*) from public.conversations),
  'conversation_members', (select count(*) from public.conversation_members),
  'conversation_members_departed', (select count(*) from public.conversation_members where left_at is not null),
  'private_requests', (select count(*) from public.private_requests),
  'private_requests_by_status', (
    select coalesce(jsonb_object_agg(status, n), '{}'::jsonb)
    from (select status, count(*) as n from public.private_requests group by status) s
  ),
  'private_messages', (select count(*) from public.private_messages),
  'private_messages_author_null', (select count(*) from public.private_messages where author_id is null),
  'private_messages_author_differs_from_sender', (
    select count(*) from public.private_messages where author_id is not null and sender_id <> author_id
  ),
  'private_message_receipts', (select count(*) from public.private_message_receipts),
  'room_presence', (select count(*) from public.room_presence),
  'room_presence_in_private_with', (select count(*) from public.room_presence where in_private_with is not null),
  'blocks', (select count(*) from public.blocks),
  'profiles_inactive', (select count(*) from public.profiles where is_active is false),
  'profiles_not_visible', (select count(*) from public.profiles where profile_visible is false),
  'profiles_not_visible_but_active', (
    select count(*) from public.profiles where profile_visible is false and is_active is true
  ),
  'user_preferences', (select count(*) from public.user_preferences),
  'user_preferences_private_disallowed', (
    select count(*) from public.user_preferences where allow_private_requests is false
  ),
  'user_preferences_online_hidden', (
    select count(*) from public.user_preferences where show_online_status is false
  )
));
commit;
