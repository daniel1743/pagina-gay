alter table public.opin_posts
  add column if not exists updated_at timestamptz;

update public.opin_posts
   set updated_at = coalesce(updated_at, created_at, now())
 where updated_at is null;

alter table public.opin_posts
  alter column updated_at set default now(),
  alter column updated_at set not null;

alter table public.esencias
  add column if not exists deleted_at timestamptz;

alter table public.opin_request_ledger
  drop constraint if exists opin_request_ledger_operation_check;

alter table public.opin_request_ledger
  add constraint opin_request_ledger_operation_check check (
    operation = any (array[
      'opin_create','comment','reply','reaction','inbox_message',
      'notifications_mark_read','inbox_mark_read',
      'opin_update','opin_remove','opin_remove_comment'
    ]::text[])
  );

create or replace function public._opin_post_projection(target_post_id uuid)
returns table(
  id uuid, author_id uuid, content text, status text, created_at timestamptz,
  updated_at timestamptz, reaction_counts jsonb, comment_count bigint,
  author_display_name text, author_avatar_presentation jsonb
)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select p.id, p.author_id, p.content, p.status, p.created_at, p.updated_at,
    coalesce((
      select jsonb_object_agg(x.reaction, x.total)
      from (
        select r.reaction, count(*)::integer as total
          from public.opin_reactions r
         where r.post_id = p.id
         group by r.reaction
      ) x
    ), '{}'::jsonb),
    (select count(*)::bigint from public.opin_comments c
      where c.post_id = p.id and c.deleted_at is null
        and c.moderation_status = 'approved'
        and c.status in ('active','visible')),
    coalesce(nullif(pr.display_name, ''), pr.username),
    public.opin_avatar_json(p.author_id)
  from public.opin_posts p
  join public.profiles pr on pr.id = p.author_id
  where p.id = target_post_id;
$$;

create or replace function public.opin_update(p_post_id uuid, p_content text, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_actor uuid := public.opin_require_actor();
  v_reason text;
  v_hash text := md5(coalesce(p_post_id::text,'') || '|' || coalesce(p_content,'') || '|opin_update');
  v_cached record;
  v_post public.opin_posts%rowtype;
begin
  if p_post_id is null or p_request_id is null then
    raise exception 'INVALID_INPUT' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text, 0));
  select * into v_cached from public.opin_request_ledger
   where actor_id = v_actor and request_id = p_request_id;
  if found then
    if v_cached.operation <> 'opin_update' or v_cached.request_hash <> v_hash then
      raise exception 'IDEMPOTENCY_CONFLICT' using errcode = '23505';
    end if;
    return (select to_jsonb(x) from public._opin_post_projection((v_cached.response->>'post_id')::uuid) x);
  end if;
  select * into v_post from public.opin_posts p where p.id = p_post_id;
  if not found then raise exception 'OPIN_NOT_FOUND' using errcode = 'P0002'; end if;
  if v_post.author_id is distinct from v_actor then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if v_post.deleted_at is not null or not v_post.is_active then raise exception 'OPIN_NOT_ACTIVE' using errcode = '42501'; end if;
  v_reason := public.opin_moderation_reason(p_content, 3000);
  if v_reason is not null then raise exception 'CONTENT_REJECTED:%', v_reason using errcode = '22023'; end if;
  update public.opin_posts p
     set content = btrim(p_content), updated_at = now()
   where p.id = p_post_id and p.author_id = v_actor;
  insert into public.opin_request_ledger(actor_id,request_id,operation,request_hash,response)
    values(v_actor,p_request_id,'opin_update',v_hash,jsonb_build_object('post_id',p_post_id));
  return (select to_jsonb(x) from public._opin_post_projection(p_post_id) x);
end;
$$;

create or replace function public.opin_remove(p_post_id uuid, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_actor uuid := public.opin_require_actor();
  v_hash text := md5(coalesce(p_post_id::text,'') || '|opin_remove');
  v_cached record;
  v_post public.opin_posts%rowtype;
begin
  if p_post_id is null or p_request_id is null then
    raise exception 'INVALID_INPUT' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text, 0));
  select * into v_cached from public.opin_request_ledger
   where actor_id = v_actor and request_id = p_request_id;
  if found then
    if v_cached.operation <> 'opin_remove' or v_cached.request_hash <> v_hash then
      raise exception 'IDEMPOTENCY_CONFLICT' using errcode = '23505';
    end if;
    return jsonb_build_object('ok', true, 'postId', p_post_id);
  end if;
  select * into v_post from public.opin_posts p where p.id = p_post_id;
  if not found then raise exception 'OPIN_NOT_FOUND' using errcode = 'P0002'; end if;
  if v_post.author_id is distinct from v_actor then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if v_post.deleted_at is null then
    update public.opin_posts p
       set deleted_at = now(), is_active = false, status = 'deleted', updated_at = now()
     where p.id = p_post_id and p.author_id = v_actor and p.deleted_at is null;
  end if;
  insert into public.opin_request_ledger(actor_id,request_id,operation,request_hash,response)
    values(v_actor,p_request_id,'opin_remove',v_hash,jsonb_build_object('ok',true,'postId',p_post_id));
  return jsonb_build_object('ok', true, 'postId', p_post_id);
end;
$$;

create or replace function public.opin_remove_comment(p_comment_id uuid, p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_actor uuid := public.opin_require_actor();
  v_hash text := md5(coalesce(p_comment_id::text,'') || '|opin_remove_comment');
  v_cached record;
  v_comment public.opin_comments%rowtype;
begin
  if p_comment_id is null or p_request_id is null then
    raise exception 'INVALID_INPUT' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text, 0));
  select * into v_cached from public.opin_request_ledger
   where actor_id = v_actor and request_id = p_request_id;
  if found then
    if v_cached.operation <> 'opin_remove_comment' or v_cached.request_hash <> v_hash then
      raise exception 'IDEMPOTENCY_CONFLICT' using errcode = '23505';
    end if;
    return jsonb_build_object('ok', true, 'commentId', p_comment_id);
  end if;
  select * into v_comment from public.opin_comments c where c.id = p_comment_id;
  if not found then raise exception 'COMMENT_NOT_FOUND' using errcode = 'P0002'; end if;
  if v_comment.author_id is distinct from v_actor then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if v_comment.deleted_at is null then
    update public.opin_comments c
       set deleted_at = now(), status = 'deleted', updated_at = now()
     where c.id = p_comment_id and c.author_id = v_actor and c.deleted_at is null;
  end if;
  insert into public.opin_request_ledger(actor_id,request_id,operation,request_hash,response)
    values(v_actor,p_request_id,'opin_remove_comment',v_hash,jsonb_build_object('ok',true,'commentId',p_comment_id));
  return jsonb_build_object('ok', true, 'commentId', p_comment_id);
end;
$$;

create or replace function public.list_esencias_mvp(target_before timestamptz default null, target_limit integer default 20)
returns table(
  id uuid, user_id uuid, message text, created_at timestamptz, expires_at timestamptz,
  author_username text, author_display_name text, author_avatar_url text,
  author_avatar_ref text, author_avatar_kind text, is_new boolean,
  author_can_open_profile boolean, can_remove boolean
)
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  safe_limit integer := greatest(1, least(coalesce(target_limit, 20), 50));
begin
  if actor_id is null or not public.esencias_actor_eligible(actor_id) then raise exception 'ESSENCES_NOT_ELIGIBLE'; end if;
  return query
  select e.id, e.user_id, e.message, e.created_at, e.expires_at,
         p.username, coalesce(nullif(p.display_name, ''), p.username),
         avatar.avatar_ref, avatar.avatar_ref, avatar.avatar_kind,
         e.created_at >= now() - interval '72 hours',
         coalesce(p.profile_visible, false), e.user_id = actor_id
  from public.esencias e
  join public.profiles p on p.id = e.user_id
  left join lateral public.esencias_avatar_projection(e.user_id) avatar on true
  where e.moderation_state = 'approved' and e.expires_at > now()
    and e.deleted_at is null
    and (target_before is null or (e.created_at, e.id) < (target_before, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid))
    and not public.esencias_pair_blocked(actor_id, e.user_id)
    and not exists (
      select 1 from public.moderation_actions ma
      where ma.target_user_id = e.user_id and ma.revoked_at is null
        and (ma.expires_at is null or ma.expires_at > now())
        and ma.action_type in ('perm_ban', 'temp_ban', 'suspend', 'shadowban')
        and e.user_id <> actor_id
    )
  order by e.created_at desc, e.id desc limit safe_limit;
end;
$$;

create or replace function public.delete_esencia_mvp(target_essence_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.esencias%rowtype;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not public.esencias_actor_eligible(v_actor) then raise exception 'ESSENCES_NOT_ELIGIBLE' using errcode = '42501'; end if;
  select * into v_row from public.esencias e where e.id = target_essence_id;
  if not found then raise exception 'ESSENCE_NOT_FOUND' using errcode = 'P0002'; end if;
  if v_row.user_id is distinct from v_actor then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if v_row.deleted_at is null then
    update public.esencias e set deleted_at = now()
     where e.id = target_essence_id and e.user_id = v_actor and e.deleted_at is null;
  end if;
  return jsonb_build_object('ok', true, 'essenceId', target_essence_id);
end;
$$;

create or replace function public.room_delete_message(p_message_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.messages%rowtype;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not public.is_eligible(v_actor) then raise exception 'NOT_ELIGIBLE' using errcode = '42501'; end if;
  select * into v_row from public.messages m where m.id = p_message_id;
  if not found then raise exception 'MESSAGE_NOT_FOUND' using errcode = 'P0002'; end if;
  if v_row.author_id is distinct from v_actor then raise exception 'FORBIDDEN' using errcode = '42501'; end if;
  if v_row.deleted_at is null then
    update public.messages m set deleted_at = now()
     where m.id = p_message_id and m.author_id = v_actor and m.deleted_at is null;
  end if;
  return jsonb_build_object('ok', true, 'messageId', p_message_id);
end;
$$;

revoke insert, update, delete on table public.opin_posts, public.opin_comments, public.esencias, public.messages from anon, authenticated;

revoke all on function public.opin_update(uuid,text,uuid) from public, anon, authenticated;
grant execute on function public.opin_update(uuid,text,uuid) to authenticated, service_role;
revoke all on function public.opin_remove(uuid,uuid) from public, anon, authenticated;
grant execute on function public.opin_remove(uuid,uuid) to authenticated, service_role;
revoke all on function public.opin_remove_comment(uuid,uuid) from public, anon, authenticated;
grant execute on function public.opin_remove_comment(uuid,uuid) to authenticated, service_role;
revoke all on function public.delete_esencia_mvp(uuid) from public, anon, authenticated;
grant execute on function public.delete_esencia_mvp(uuid) to authenticated, service_role;
revoke all on function public.room_delete_message(uuid) from public, anon, authenticated;
grant execute on function public.room_delete_message(uuid) to authenticated, service_role;

commit;
