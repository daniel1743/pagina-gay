-- CHACTIVO_OPIN_QA_SCHEMA_R8
-- QA-only, forward-only. Reconciles the real QA schema; does not apply R6/R7.
-- No direct table writes are exposed. Social operations are RPC-only.

begin;

alter table public.opin_comments
  add column if not exists parent_comment_id uuid,
  add column if not exists moderation_status text not null default 'approved',
  add column if not exists idempotency_key uuid;

alter table public.opin_comments
  drop constraint if exists opin_comments_moderation_status_check;
alter table public.opin_comments
  add constraint opin_comments_moderation_status_check
  check (moderation_status in ('approved', 'held', 'rejected'));

alter table public.opin_comments
  drop constraint if exists opin_comments_parent_not_self_ck;
alter table public.opin_comments
  add constraint opin_comments_parent_not_self_ck
  check (parent_comment_id is null or parent_comment_id <> id);

alter table public.opin_comments
  drop constraint if exists opin_comments_parent_fk;
alter table public.opin_comments
  add constraint opin_comments_parent_fk
  foreign key (parent_comment_id) references public.opin_comments(id) on delete cascade;

create index if not exists opin_comments_parent_created_idx
  on public.opin_comments (parent_comment_id, created_at desc);
create unique index if not exists opin_comments_author_idempotency_uidx
  on public.opin_comments (author_id, idempotency_key)
  where idempotency_key is not null;

create table if not exists public.opin_reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.opin_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null check (char_length(reaction) between 1 and 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (post_id, user_id, reaction)
);

create index if not exists opin_reactions_post_created_idx
  on public.opin_reactions (post_id, created_at desc);
create index if not exists opin_reactions_user_idx
  on public.opin_reactions (user_id, created_at desc);

create table if not exists public.opin_inbox_messages (
  id uuid primary key default gen_random_uuid(),
  sender_user_id uuid not null references public.profiles(id) on delete cascade,
  recipient_user_id uuid not null references public.profiles(id) on delete cascade,
  opin_post_id uuid not null references public.opin_posts(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 500),
  moderation_status text not null default 'approved'
    check (moderation_status in ('approved', 'held', 'rejected')),
  idempotency_key uuid not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender_user_id <> recipient_user_id),
  unique (sender_user_id, idempotency_key)
);

create index if not exists opin_inbox_recipient_created_idx
  on public.opin_inbox_messages (recipient_user_id, created_at desc);
create index if not exists opin_inbox_sender_created_idx
  on public.opin_inbox_messages (sender_user_id, created_at desc);

create table if not exists public.opin_request_ledger (
  actor_id uuid not null references public.profiles(id) on delete cascade,
  request_id uuid not null,
  operation text not null check (operation in (
    'opin_create', 'comment', 'reply', 'reaction', 'inbox_message',
    'notifications_mark_read', 'inbox_mark_read'
  )),
  request_hash text not null check (request_hash ~ '^[0-9a-f]{32}$'),
  response jsonb not null,
  created_at timestamptz not null default now(),
  primary key (actor_id, request_id)
);

create index if not exists opin_request_ledger_created_idx
  on public.opin_request_ledger (actor_id, operation, created_at desc);

alter table public.opin_reactions enable row level security;
alter table public.opin_inbox_messages enable row level security;
alter table public.opin_request_ledger enable row level security;

-- These tables are intentionally RPC-only. Existing direct OPIN table reads are
-- revoked so image_url/contact_value and other raw columns cannot leak.
revoke all on table public.opin_posts from anon, authenticated;
revoke all on table public.opin_comments from anon, authenticated;
revoke all on table public.opin_reactions from anon, authenticated;
revoke all on table public.opin_inbox_messages from anon, authenticated;
revoke all on table public.opin_request_ledger from anon, authenticated;

create or replace function public.opin_avatar_json(target_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_ref text;
  v_kind text;
  v_version text;
  v_handle text;
  v_variant integer;
begin
  select avatar_ref, avatar_kind
    into v_ref, v_kind
    from public.esencias_avatar_projection(target_user_id)
   limit 1;

  if v_kind = 'profile-blurred'
     and v_ref ~ '^/api/photo/blur[?]h=pv:[0-9a-f-]+&v=[0-9a-f-]+$' then
    v_handle := substring(v_ref from 'h=(pv:[0-9a-f-]+)');
    v_version := substring(v_ref from 'v=([0-9a-f-]+)$');
    if v_handle is not null and v_version is not null and lower(substr(v_handle, 4)) = lower(v_version) then
      return jsonb_build_object(
        'kind', 'blurred',
        'photoVersion', v_version,
        'presentationHandle', v_handle
      );
    end if;
  end if;

  if v_kind = 'temporary-avatar'
     and v_ref ~ '^/temporary-avatars/avatar-temporal-[0-9]{3}[.]webp$' then
    v_variant := substring(v_ref from 'avatar-temporal-([0-9]{3})')::integer;
    if v_variant between 1 and 60 then
      return jsonb_build_object('kind', 'temporary-avatar', 'variant', v_variant);
    end if;
  end if;

  return jsonb_build_object('kind', 'none');
end;
$$;

create or replace function public.opin_moderation_reason(target_content text, max_length integer)
returns text
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_text text := btrim(coalesce(target_content, ''));
  v_normalized text := lower(v_text);
begin
  if char_length(v_text) < 1 or char_length(v_text) > max_length then return 'CONTENT_LENGTH'; end if;
  if v_text ~ '[[:cntrl:]]' then return 'CONTROL_CHARACTERS'; end if;
  if v_normalized ~ '(^|[^[:alnum:]])https?://' or v_normalized ~ '(^|[^[:alnum:]])www[.]' then
    return 'CONTACT_LINK_NOT_ALLOWED';
  end if;
  if v_normalized ~ '[[:alnum:]._%+-]+@[[:alnum:].-]+[.][[:alpha:]]{2,}' then
    return 'CONTACT_EMAIL_NOT_ALLOWED';
  end if;
  if v_normalized ~ '(^|[^[:digit:]])[+]?[[:digit:]][[:digit:] ()-]{7,}[[:digit]]([^[:digit:]]|$)' then
    return 'CONTACT_PHONE_NOT_ALLOWED';
  end if;
  if exists (
    select 1 from public.esencia_moderation_terms t
     where t.active and position(lower(t.term) in v_normalized) > 0
  ) then
    return 'DISALLOWED_TERM';
  end if;
  return null;
end;
$$;

create or replace function public.opin_rate_limit(actor uuid, operation_name text, max_events integer, window_seconds integer)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_count integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(actor::text || ':' || operation_name, 0));
  select count(*)::integer into v_count
    from public.opin_request_ledger
   where actor_id = actor
     and operation = operation_name
     and created_at > now() - make_interval(secs => window_seconds);
  if v_count >= max_events then
    raise exception 'RATE_LIMITED' using errcode = 'P0001';
  end if;
end;
$$;

create or replace function public.opin_require_actor()
returns uuid
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare v_actor uuid := auth.uid();
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED' using errcode = '42501'; end if;
  if not public.is_eligible(v_actor) then raise exception 'OPIN_NOT_ELIGIBLE' using errcode = '42501'; end if;
  return v_actor;
end;
$$;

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
  select p.id, p.author_id, p.content, p.status, p.created_at, null::timestamptz,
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

create or replace function public._opin_comment_projection(target_comment_id uuid)
returns table(
  id uuid, post_id uuid, author_id uuid, content text, created_at timestamptz,
  updated_at timestamptz, parent_comment_id uuid, author_display_name text,
  author_avatar_presentation jsonb
)
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select c.id, c.post_id, c.author_id, c.content, c.created_at, c.updated_at,
    c.parent_comment_id, coalesce(nullif(p.display_name, ''), p.username),
    public.opin_avatar_json(c.author_id)
  from public.opin_comments c
  join public.profiles p on p.id = c.author_id
  where c.id = target_comment_id;
$$;

create or replace function public.opin_list(p_limit integer default 20, p_before timestamptz default null)
returns table(
  id uuid, author_id uuid, content text, status text, created_at timestamptz,
  updated_at timestamptz, reaction_counts jsonb, comment_count bigint,
  author_display_name text, author_avatar_presentation jsonb
)
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare v_actor uuid := public.opin_require_actor();
declare v_limit integer := greatest(1, least(coalesce(p_limit, 20), 20));
begin
  return query
  select x.*
    from public.opin_posts p
    cross join lateral public._opin_post_projection(p.id) x
   where p.deleted_at is null and p.is_active
     and p.is_historical = false
     and p.status in ('active','buscando','hablando','quiero_mas')
     and (p_before is null or (p.created_at, p.id) < (p_before, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid))
     and not public.safety_blocked_between(v_actor, p.author_id)
     and not exists (
       select 1 from public.moderation_actions ma
        where ma.target_user_id = p.author_id and ma.revoked_at is null
          and (ma.expires_at is null or ma.expires_at > now())
          and ma.action_type in ('perm_ban','temp_ban','suspend','shadowban')
     )
   order by p.created_at desc, p.id desc
   limit v_limit;
end;
$$;

create or replace function public.opin_create(p_content text, p_request_id uuid)
returns table(
  id uuid, author_id uuid, content text, status text, created_at timestamptz,
  updated_at timestamptz, reaction_counts jsonb, comment_count bigint,
  author_display_name text, author_avatar_presentation jsonb
)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare v_actor uuid := public.opin_require_actor();
declare v_reason text;
declare v_hash text := md5(coalesce(p_content,'') || '|' || coalesce(p_request_id::text,''));
declare v_cached record;
begin
  if p_request_id is null then raise exception 'REQUEST_ID_REQUIRED' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text, 0));
  select * into v_cached from public.opin_request_ledger
   where actor_id=v_actor and request_id=p_request_id;
  if found then
    if v_cached.operation <> 'opin_create' or v_cached.request_hash <> v_hash then
      raise exception 'IDEMPOTENCY_CONFLICT' using errcode = '23505';
    end if;
    return query select * from public._opin_post_projection((v_cached.response->>'id')::uuid);
    return;
  end if;
  v_reason := public.opin_moderation_reason(p_content, 3000);
  if v_reason is not null then raise exception 'CONTENT_REJECTED:%', v_reason using errcode = '22023'; end if;
  perform public.opin_rate_limit(v_actor, 'opin_create', 3, 600);
  insert into public.opin_posts(id, author_id, content, status, is_active)
    values (p_request_id, v_actor, btrim(p_content), 'active', true);
  insert into public.opin_request_ledger(actor_id, request_id, operation, request_hash, response)
    values (v_actor, p_request_id, 'opin_create', v_hash, jsonb_build_object('id', p_request_id));
  return query select * from public._opin_post_projection(p_request_id);
end;
$$;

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
declare v_actor uuid := public.opin_require_actor();
declare v_limit integer := greatest(1, least(coalesce(p_limit, 20), 20));
begin
  if not exists (select 1 from public.opin_posts p where p.id=p_post_id and p.deleted_at is null and p.is_active) then
    raise exception 'OPIN_NOT_FOUND' using errcode = 'P0002';
  end if;
  if public.safety_blocked_between(v_actor, (select author_id from public.opin_posts where id=p_post_id)) then
    raise exception 'BLOCKED' using errcode = '42501';
  end if;
  return query
  select x.*
    from public.opin_comments c
    cross join lateral public._opin_comment_projection(c.id) x
   where c.post_id=p_post_id and c.deleted_at is null
     and c.moderation_status='approved' and c.status in ('active','visible')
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
declare v_actor uuid := public.opin_require_actor();
declare v_reason text;
declare v_hash text := md5(coalesce(p_post_id::text,'') || '|' || coalesce(p_content,'') || '|comment');
declare v_cached record;
declare v_row public.opin_comments%rowtype;
begin
  if p_post_id is null or p_request_id is null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text, 0));
  select * into v_cached from public.opin_request_ledger where actor_id=v_actor and request_id=p_request_id;
  if found then
    if v_cached.operation <> 'comment' or v_cached.request_hash <> v_hash then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='23505'; end if;
    return query select * from public._opin_comment_projection((v_cached.response->>'id')::uuid); return;
  end if;
  if not exists (select 1 from public.opin_posts p where p.id=p_post_id and p.deleted_at is null and p.is_active) then raise exception 'OPIN_NOT_FOUND' using errcode='P0002'; end if;
  if public.safety_blocked_between(v_actor,(select author_id from public.opin_posts where id=p_post_id)) then raise exception 'BLOCKED' using errcode='42501'; end if;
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
declare v_actor uuid := public.opin_require_actor();
declare v_post_id uuid;
declare v_reason text;
declare v_hash text := md5(coalesce(p_parent_comment_id::text,'') || '|' || coalesce(p_content,'') || '|reply');
declare v_cached record;
declare v_row public.opin_comments%rowtype;
begin
  if p_parent_comment_id is null or p_request_id is null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text, 0));
  select * into v_cached from public.opin_request_ledger where actor_id=v_actor and request_id=p_request_id;
  if found then
    if v_cached.operation <> 'reply' or v_cached.request_hash <> v_hash then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='23505'; end if;
    return query select * from public._opin_comment_projection((v_cached.response->>'id')::uuid); return;
  end if;
  select c.post_id into v_post_id from public.opin_comments c
   where c.id=p_parent_comment_id and c.deleted_at is null and c.moderation_status='approved' and c.status in ('active','visible');
  if v_post_id is null then raise exception 'PARENT_COMMENT_NOT_FOUND' using errcode='P0002'; end if;
  if not exists (select 1 from public.opin_posts p where p.id=v_post_id and p.deleted_at is null and p.is_active) then raise exception 'OPIN_NOT_FOUND' using errcode='P0002'; end if;
  if public.safety_blocked_between(v_actor,(select author_id from public.opin_posts where id=v_post_id)) then raise exception 'BLOCKED' using errcode='42501'; end if;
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
declare v_actor uuid := public.opin_require_actor();
declare v_hash text := md5(coalesce(p_post_id::text,'') || '|' || coalesce(p_reaction,'') || '|' || coalesce(p_desired::text,'') || '|reaction');
declare v_cached record;
declare v_allowed boolean;
begin
  if p_post_id is null or p_request_id is null or p_reaction is null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text, 0));
  select * into v_cached from public.opin_request_ledger where actor_id=v_actor and request_id=p_request_id;
  if found then
    if v_cached.operation <> 'reaction' or v_cached.request_hash <> v_hash then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='23505'; end if;
    return query select (v_cached.response->>'post_id')::uuid, v_cached.response->>'reaction', (v_cached.response->>'active')::boolean; return;
  end if;
  select p_reaction = any(pr.reactions) into v_allowed from public.product_rules pr where pr.is_active order by pr.created_at desc limit 1;
  if not coalesce(v_allowed,false) then raise exception 'REACTION_NOT_ALLOWED' using errcode='22023'; end if;
  if not exists (select 1 from public.opin_posts p where p.id=p_post_id and p.deleted_at is null and p.is_active) then raise exception 'OPIN_NOT_FOUND' using errcode='P0002'; end if;
  if public.safety_blocked_between(v_actor,(select author_id from public.opin_posts where id=p_post_id)) then raise exception 'BLOCKED' using errcode='42501'; end if;
  perform public.opin_rate_limit(v_actor,'reaction',120,600);
  if p_desired then
    insert into public.opin_reactions(post_id,user_id,reaction) values(p_post_id,v_actor,p_reaction) on conflict (post_id,user_id,reaction) do nothing;
  else
    delete from public.opin_reactions where post_id=p_post_id and user_id=v_actor and reaction=p_reaction;
  end if;
  insert into public.opin_request_ledger(actor_id,request_id,operation,request_hash,response)
    values(v_actor,p_request_id,'reaction',v_hash,jsonb_build_object('post_id',p_post_id,'reaction',p_reaction,'active',p_desired));
  return query select p_post_id, p_reaction, p_desired;
end;
$$;

create or replace function public.opin_send_inbox_message(p_recipient_user_id uuid, p_post_id uuid, p_content text, p_request_id uuid)
returns table(id uuid, recipient_user_id uuid, post_id uuid, created_at timestamptz)
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare v_actor uuid := public.opin_require_actor();
declare v_reason text;
declare v_hash text := md5(coalesce(p_recipient_user_id::text,'') || '|' || coalesce(p_post_id::text,'') || '|' || coalesce(p_content,'') || '|inbox');
declare v_cached record;
declare v_row public.opin_inbox_messages%rowtype;
begin
  if p_recipient_user_id is null or p_post_id is null or p_request_id is null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text, 0));
  select * into v_cached from public.opin_request_ledger where actor_id=v_actor and request_id=p_request_id;
  if found then
    if v_cached.operation <> 'inbox_message' or v_cached.request_hash <> v_hash then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='23505'; end if;
    return query select m.id,m.recipient_user_id,m.opin_post_id,m.created_at from public.opin_inbox_messages m where m.id=(v_cached.response->>'id')::uuid; return;
  end if;
  if p_recipient_user_id=v_actor then raise exception 'SELF_MESSAGE_FORBIDDEN' using errcode='42501'; end if;
  if not exists (select 1 from public.opin_posts p where p.id=p_post_id and p.author_id=p_recipient_user_id and p.deleted_at is null and p.is_active) then raise exception 'OPIN_NOT_FOUND' using errcode='P0002'; end if;
  if public.safety_blocked_between(v_actor,p_recipient_user_id) then raise exception 'BLOCKED' using errcode='42501'; end if;
  if exists (select 1 from public.profile_private_settings s where s.user_id=p_recipient_user_id and not s.allow_private_messages) then raise exception 'RECIPIENT_UNAVAILABLE' using errcode='42501'; end if;
  v_reason := public.opin_moderation_reason(p_content,500);
  if v_reason is not null then raise exception 'CONTENT_REJECTED:%',v_reason using errcode='22023'; end if;
  perform public.opin_rate_limit(v_actor,'inbox_message',10,600);
  insert into public.opin_inbox_messages(sender_user_id,recipient_user_id,opin_post_id,content,moderation_status,idempotency_key)
    values(v_actor,p_recipient_user_id,p_post_id,btrim(p_content),'approved',p_request_id) returning * into v_row;
  perform public.notification_emit(
    p_user_id:=p_recipient_user_id,p_actor_id:=v_actor,p_event:='private_message',p_category:='messages',
    p_title:='Nuevo mensaje desde OPIN',p_body:='Alguien te envió un mensaje desde OPIN.',
    p_intent:=jsonb_build_object('kind','opin','postId',p_post_id,'commentId',null),
    p_resource_type:='opin_inbox_message',p_resource_id:=v_row.id,
    p_dedupe_key:='opin_inbox_message:'||v_row.id::text);
  insert into public.opin_request_ledger(actor_id,request_id,operation,request_hash,response)
    values(v_actor,p_request_id,'inbox_message',v_hash,jsonb_build_object('id',v_row.id));
  return query select v_row.id,v_row.recipient_user_id,v_row.opin_post_id,v_row.created_at;
end;
$$;

create or replace function public.opin_inbox_list(p_limit integer default 20, p_before timestamptz default null)
returns table(id uuid, sender_user_id uuid, recipient_user_id uuid, opin_post_id uuid, content text, created_at timestamptz, read_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare v_actor uuid := auth.uid();
declare v_limit integer := greatest(1, least(coalesce(p_limit,20),20));
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
  return query select m.id,m.sender_user_id,m.recipient_user_id,m.opin_post_id,m.content,m.created_at,m.read_at
    from public.opin_inbox_messages m
   where m.recipient_user_id=v_actor and (p_before is null or (m.created_at,m.id)<(p_before,'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid))
   order by m.created_at desc,m.id desc limit v_limit;
end;
$$;

create or replace function public.opin_inbox_mark_read(p_message_id uuid, p_request_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare v_actor uuid := auth.uid();
declare v_hash text := md5(coalesce(p_message_id::text,'') || '|inbox_read');
declare v_cached record;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
  if p_message_id is null or p_request_id is null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text,0));
  select * into v_cached from public.opin_request_ledger where actor_id=v_actor and request_id=p_request_id;
  if found then
    if v_cached.operation <> 'inbox_mark_read' or v_cached.request_hash <> v_hash then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='23505'; end if;
    return coalesce((v_cached.response->>'updated')::boolean,false);
  end if;
  update public.opin_inbox_messages set read_at=coalesce(read_at,now()) where id=p_message_id and recipient_user_id=v_actor;
  insert into public.opin_request_ledger(actor_id,request_id,operation,request_hash,response)
    values(v_actor,p_request_id,'inbox_mark_read',v_hash,jsonb_build_object('updated',found));
  return found;
end;
$$;

create or replace function public.notifications_list(p_limit integer default 20, p_before timestamptz default null)
returns table(id uuid, notification_type text, content text, created_at timestamptz, read_at timestamptz, opin_post_id uuid, opin_comment_id uuid)
language plpgsql
stable
security definer
set search_path = public, auth, pg_temp
as $$
declare v_actor uuid := auth.uid();
declare v_limit integer := greatest(1, least(coalesce(p_limit,20),20));
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
  return query select n.id,n.type,coalesce(n.message,n.body,''),n.created_at,n.read_at,
    case when n.intent->>'kind'='opin' then nullif(n.intent->>'postId','')::uuid end,
    case when n.intent->>'kind'='opin' then nullif(n.intent->>'commentId','')::uuid end
    from public.notifications n
   where n.user_id=v_actor and (p_before is null or (n.created_at,n.id)<(p_before,'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid))
   order by n.created_at desc,n.id desc limit v_limit;
end;
$$;

create or replace function public.opin_notifications_mark_read(p_ids uuid[], p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare v_actor uuid := auth.uid();
declare v_hash text := md5(coalesce(array_to_string(p_ids,','),'') || '|notifications_read');
declare v_cached record;
declare v_updated integer := 0;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED' using errcode='42501'; end if;
  if p_request_id is null or coalesce(array_length(p_ids,1),0)=0 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_actor::text || ':' || p_request_id::text,0));
  select * into v_cached from public.opin_request_ledger where actor_id=v_actor and request_id=p_request_id;
  if found then
    if v_cached.operation <> 'notifications_mark_read' or v_cached.request_hash <> v_hash then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='23505'; end if;
    return v_cached.response;
  end if;
  update public.notifications set read_at=coalesce(read_at,now()) where user_id=v_actor and id=any(p_ids);
  get diagnostics v_updated = row_count;
  perform public.opin_rate_limit(v_actor,'notifications_mark_read',60,600);
  insert into public.opin_request_ledger(actor_id,request_id,operation,request_hash,response)
    values(v_actor,p_request_id,'notifications_mark_read',v_hash,jsonb_build_object('updated_count',v_updated,'ids',p_ids));
  return jsonb_build_object('updated_count',v_updated,'ids',p_ids);
end;
$$;

-- Existing safety_report and notifications_mark_read are deliberately untouched.
-- Reuse shared notifications for OPIN events, but distinguish replies.
create or replace function public.notifications_produce_opin_comment()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_post_author uuid;
begin
  select p.author_id into v_post_author from public.opin_posts p where p.id=new.post_id;
  if v_post_author is null or v_post_author = new.author_id then return new; end if;
  perform public.notification_emit(
    p_user_id:=v_post_author,p_actor_id:=new.author_id,
    p_event:=case when new.parent_comment_id is null then 'opin_comment' else 'opin_reply' end,
    p_category:='opin',
    p_title:=case when new.parent_comment_id is null then 'Nuevo comentario en tu publicación' else 'Nueva respuesta en tu OPIN' end,
    p_body:=case when new.parent_comment_id is null then 'Alguien comentó tu publicación.' else 'Alguien respondió en tu OPIN.' end,
    p_intent:=jsonb_build_object('kind','opin','postId',new.post_id,'commentId',new.id),
    p_resource_type:='opin_post',p_resource_id:=new.post_id,
    p_dedupe_key:='opin_comment:'||new.id::text);
  return new;
end;
$$;

drop trigger if exists opin_comments_notify_owner on public.opin_comments;
create trigger opin_comments_notify_owner
after insert on public.opin_comments
for each row execute function public.notifications_produce_opin_comment();

drop trigger if exists opin_reactions_notify_owner on public.opin_reactions;
create trigger opin_reactions_notify_owner
after insert on public.opin_reactions
for each row execute function public.notifications_produce_opin_reaction();

-- Harden the existing server-side writer so API creation is still moderated by DB.
create or replace function public.moderated_opin_insert(p_lock_key text, p_owner_token uuid, p_post_id uuid, p_author_id uuid, p_content text)
returns setof public.opin_posts
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_lock public.message_moderation_locks%rowtype;
declare v_existing public.opin_posts%rowtype;
declare v_row public.opin_posts%rowtype;
declare v_reason text;
begin
  if p_lock_key is null or p_owner_token is null or p_post_id is null or p_author_id is null or p_content is null
     or char_length(btrim(p_content)) not between 1 and 1000 then raise exception 'INVALID_OPIN_INPUT' using errcode='22023'; end if;
  if not public.is_eligible(p_author_id) then raise exception 'OPIN_NOT_ELIGIBLE' using errcode='42501'; end if;
  v_reason := public.opin_moderation_reason(p_content,1000);
  if v_reason is not null then raise exception 'CONTENT_REJECTED:%',v_reason using errcode='22023'; end if;
  if p_lock_key <> 'opin:' || p_author_id::text then raise exception 'LOCK_KEY_MISMATCH' using errcode='42501'; end if;
  select * into v_lock from public.message_moderation_locks where lock_key=p_lock_key for update;
  if not found or v_lock.owner_token <> p_owner_token or v_lock.expires_at <= clock_timestamp() then raise exception 'LOCK_NOT_OWNED_OR_EXPIRED' using errcode='55P03'; end if;
  select * into v_existing from public.opin_posts where id=p_post_id;
  if found then
    if v_existing.author_id=p_author_id and v_existing.content=btrim(p_content) then return next v_existing; return; end if;
    raise exception 'IDEMPOTENCY_CONFLICT' using errcode='23505';
  end if;
  insert into public.opin_posts(id,author_id,content,status,is_active) values(p_post_id,p_author_id,btrim(p_content),'active',true) returning * into v_row;
  return next v_row;
end;
$$;

-- RPC-only surface. Helpers are never executable by anon/authenticated.
revoke all on function public.opin_avatar_json(uuid) from public, anon, authenticated;
revoke all on function public.opin_moderation_reason(text,integer) from public, anon, authenticated;
revoke all on function public.opin_rate_limit(uuid,text,integer,integer) from public, anon, authenticated;
revoke all on function public.opin_require_actor() from public, anon, authenticated;
revoke all on function public._opin_post_projection(uuid) from public, anon, authenticated;
revoke all on function public._opin_comment_projection(uuid) from public, anon, authenticated;
revoke all on function public.moderated_opin_insert(text,uuid,uuid,uuid,text) from public, anon, authenticated;

revoke all on function public.opin_list(integer,timestamptz) from public, anon, authenticated;
revoke all on function public.opin_create(text,uuid) from public, anon, authenticated;
revoke all on function public.opin_list_comments(uuid,integer,timestamptz) from public, anon, authenticated;
revoke all on function public.opin_add_comment(uuid,text,uuid) from public, anon, authenticated;
revoke all on function public.opin_reply(uuid,text,uuid) from public, anon, authenticated;
revoke all on function public.opin_set_reaction(uuid,text,boolean,uuid) from public, anon, authenticated;
revoke all on function public.opin_send_inbox_message(uuid,uuid,text,uuid) from public, anon, authenticated;
revoke all on function public.opin_inbox_list(integer,timestamptz) from public, anon, authenticated;
revoke all on function public.opin_inbox_mark_read(uuid,uuid) from public, anon, authenticated;
revoke all on function public.notifications_list(integer,timestamptz) from public, anon, authenticated;
revoke all on function public.opin_notifications_mark_read(uuid[],uuid) from public, anon, authenticated;

grant execute on function public.opin_list(integer,timestamptz) to authenticated;
grant execute on function public.opin_create(text,uuid) to authenticated;
grant execute on function public.opin_list_comments(uuid,integer,timestamptz) to authenticated;
grant execute on function public.opin_add_comment(uuid,text,uuid) to authenticated;
grant execute on function public.opin_reply(uuid,text,uuid) to authenticated;
grant execute on function public.opin_set_reaction(uuid,text,boolean,uuid) to authenticated;
grant execute on function public.opin_send_inbox_message(uuid,uuid,text,uuid) to authenticated;
grant execute on function public.opin_inbox_list(integer,timestamptz) to authenticated;
grant execute on function public.opin_inbox_mark_read(uuid,uuid) to authenticated;
grant execute on function public.notifications_list(integer,timestamptz) to authenticated;
grant execute on function public.opin_notifications_mark_read(uuid[],uuid) to authenticated;

commit;
