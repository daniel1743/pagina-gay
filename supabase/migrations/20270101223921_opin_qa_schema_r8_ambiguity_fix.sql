create or replace function public.opin_list_comments(p_post_id uuid, p_limit integer default 20, p_before timestamptz default null)
returns table(
  id uuid, post_id uuid, author_id uuid, content text, created_at timestamptz,
  updated_at timestamptz, parent_comment_id uuid, author_display_name text,
  author_avatar_presentation jsonb
)
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_actor uuid := public.opin_require_actor();
  v_limit integer := greatest(1, least(coalesce(p_limit, 20), 20));
begin
  if not exists (select 1 from public.opin_posts p where p.id = p_post_id and p.deleted_at is null and p.is_active) then
    raise exception 'OPIN_NOT_FOUND' using errcode = 'P0002';
  end if;
  if public.safety_blocked_between(v_actor, (select p.author_id from public.opin_posts p where p.id = p_post_id)) then
    raise exception 'BLOCKED' using errcode = '42501';
  end if;
  return query
  select x.*
    from public.opin_comments c
    cross join lateral public._opin_comment_projection(c.id) x
   where c.post_id = p_post_id and c.deleted_at is null
     and c.moderation_status = 'approved' and c.status in ('active','visible')
     and (p_before is null or (c.created_at,c.id) < (p_before,'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid))
   order by c.created_at asc, c.id asc
   limit v_limit;
end;
$$;

create or replace function public.opin_add_comment(p_post_id uuid, p_content text, p_request_id uuid)
returns table(
  id uuid, post_id uuid, author_id uuid, content text, created_at timestamptz,
  updated_at timestamptz, parent_comment_id uuid, author_display_name text,
  author_avatar_presentation jsonb
)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_actor uuid := public.opin_require_actor();
  v_reason text;
  v_hash text := md5(coalesce(p_post_id::text,'') || '|' || coalesce(p_content,'') || '|comment');
  v_cached record;
  v_row public.opin_comments%rowtype;
begin
  if p_post_id is null or p_request_id is null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text, 0));
  select * into v_cached from public.opin_request_ledger where actor_id = v_actor and request_id = p_request_id;
  if found then
    if v_cached.operation <> 'comment' or v_cached.request_hash <> v_hash then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='23505'; end if;
    return query select * from public._opin_comment_projection((v_cached.response->>'id')::uuid); return;
  end if;
  if not exists (select 1 from public.opin_posts p where p.id = p_post_id and p.deleted_at is null and p.is_active) then raise exception 'OPIN_NOT_FOUND' using errcode='P0002'; end if;
  if public.safety_blocked_between(v_actor, (select p.author_id from public.opin_posts p where p.id = p_post_id)) then raise exception 'BLOCKED' using errcode='42501'; end if;
  v_reason := public.opin_moderation_reason(p_content,1000);
  if v_reason is not null then raise exception 'CONTENT_REJECTED:%',v_reason using errcode='22023'; end if;
  perform public.opin_rate_limit(v_actor,'comment',30,600);
  insert into public.opin_comments(post_id,author_id,content,status,moderation_status,idempotency_key)
    values(p_post_id,v_actor,btrim(p_content),'active','approved',p_request_id) returning * into v_row;
  insert into public.opin_request_ledger(actor_id,request_id,operation,request_hash,response)
    values(v_actor,p_request_id,'comment',v_hash,jsonb_build_object('id',v_row.id));
  return query select * from public._opin_comment_projection(v_row.id);
end;
$$;

create or replace function public.opin_reply(p_parent_comment_id uuid, p_content text, p_request_id uuid)
returns table(
  id uuid, post_id uuid, author_id uuid, content text, created_at timestamptz,
  updated_at timestamptz, parent_comment_id uuid, author_display_name text,
  author_avatar_presentation jsonb
)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_actor uuid := public.opin_require_actor();
  v_post_id uuid;
  v_reason text;
  v_hash text := md5(coalesce(p_parent_comment_id::text,'') || '|' || coalesce(p_content,'') || '|reply');
  v_cached record;
  v_row public.opin_comments%rowtype;
begin
  if p_parent_comment_id is null or p_request_id is null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text, 0));
  select * into v_cached from public.opin_request_ledger where actor_id = v_actor and request_id = p_request_id;
  if found then
    if v_cached.operation <> 'reply' or v_cached.request_hash <> v_hash then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='23505'; end if;
    return query select * from public._opin_comment_projection((v_cached.response->>'id')::uuid); return;
  end if;
  select c.post_id into v_post_id from public.opin_comments c
   where c.id = p_parent_comment_id and c.deleted_at is null and c.moderation_status = 'approved' and c.status in ('active','visible');
  if v_post_id is null then raise exception 'PARENT_COMMENT_NOT_FOUND' using errcode='P0002'; end if;
  if not exists (select 1 from public.opin_posts p where p.id = v_post_id and p.deleted_at is null and p.is_active) then raise exception 'OPIN_NOT_FOUND' using errcode='P0002'; end if;
  if public.safety_blocked_between(v_actor, (select p.author_id from public.opin_posts p where p.id = v_post_id)) then raise exception 'BLOCKED' using errcode='42501'; end if;
  v_reason := public.opin_moderation_reason(p_content,1000);
  if v_reason is not null then raise exception 'CONTENT_REJECTED:%',v_reason using errcode='22023'; end if;
  perform public.opin_rate_limit(v_actor,'reply',30,600);
  insert into public.opin_comments(post_id,author_id,content,status,moderation_status,idempotency_key,parent_comment_id)
    values(v_post_id,v_actor,btrim(p_content),'active','approved',p_request_id,p_parent_comment_id) returning * into v_row;
  insert into public.opin_request_ledger(actor_id,request_id,operation,request_hash,response)
    values(v_actor,p_request_id,'reply',v_hash,jsonb_build_object('id',v_row.id));
  return query select * from public._opin_comment_projection(v_row.id);
end;
$$;

create or replace function public.opin_set_reaction(p_post_id uuid, p_reaction text, p_desired boolean, p_request_id uuid)
returns table(post_id uuid, reaction text, active boolean)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
#variable_conflict use_column
declare
  v_actor uuid := public.opin_require_actor();
  v_hash text := md5(coalesce(p_post_id::text,'') || '|' || coalesce(p_reaction,'') || '|' || coalesce(p_desired::text,'') || '|reaction');
  v_cached record;
  v_allowed boolean;
begin
  if p_post_id is null or p_request_id is null or p_reaction is null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text, 0));
  select * into v_cached from public.opin_request_ledger where actor_id = v_actor and request_id = p_request_id;
  if found then
    if v_cached.operation <> 'reaction' or v_cached.request_hash <> v_hash then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='23505'; end if;
    return query select (v_cached.response->>'post_id')::uuid, v_cached.response->>'reaction', (v_cached.response->>'active')::boolean; return;
  end if;
  select p_reaction = any(pr.reactions) into v_allowed from public.product_rules pr where pr.is_active order by pr.created_at desc limit 1;
  if not coalesce(v_allowed,false) then raise exception 'REACTION_NOT_ALLOWED' using errcode='22023'; end if;
  if not exists (select 1 from public.opin_posts p where p.id = p_post_id and p.deleted_at is null and p.is_active) then raise exception 'OPIN_NOT_FOUND' using errcode='P0002'; end if;
  if public.safety_blocked_between(v_actor, (select p.author_id from public.opin_posts p where p.id = p_post_id)) then raise exception 'BLOCKED' using errcode='42501'; end if;
  perform public.opin_rate_limit(v_actor,'reaction',120,600);
  if p_desired then
    insert into public.opin_reactions as r(post_id,user_id,reaction) values(p_post_id,v_actor,p_reaction)
      on conflict (post_id,user_id,reaction) do nothing;
  else
    delete from public.opin_reactions as r where r.post_id = p_post_id and r.user_id = v_actor and r.reaction = p_reaction;
  end if;
  insert into public.opin_request_ledger(actor_id,request_id,operation,request_hash,response)
    values(v_actor,p_request_id,'reaction',v_hash,jsonb_build_object('post_id',p_post_id,'reaction',p_reaction,'active',p_desired));
  return query select p_post_id, p_reaction, p_desired;
end;
$$;
