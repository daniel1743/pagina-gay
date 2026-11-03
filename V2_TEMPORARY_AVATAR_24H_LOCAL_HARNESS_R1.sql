-- V2_TEMPORARY_AVATAR_24H_LOCAL_HARNESS_R1
-- LOCAL ONLY. Recreates the QA-relevant schema so the 24h model can be
-- exercised without touching QA or Production.
--
-- Not a deliverable for Production. QA has no SQL/DDL channel.

\set ON_ERROR_STOP on

create schema if not exists auth;

create table if not exists auth.users (
  id                uuid primary key,
  email             text,
  email_confirmed_at timestamptz,
  raw_user_meta_data jsonb default '{}'::jsonb
);

create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;

create table if not exists public.profiles (
  id                           uuid primary key references auth.users(id) on delete cascade,
  username                     text not null,
  email                        text,
  display_name                 text,
  age                          smallint,
  is_guest                     boolean not null default false,
  profile_visible              boolean not null default true,
  community_policy_accepted_at timestamptz,
  community_policy_version     text,
  access_restricted            boolean not null default false,
  age_rule_version             text,
  created_at                   timestamptz not null default now(),
  updated_at                   timestamptz not null default now(),
  bio                          text,
  city                         text
);

create table if not exists public.platform_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.profile_photo_versions (
  id              uuid primary key default gen_random_uuid(),
  profile_id      uuid not null references public.profiles(id) on delete cascade,
  version_no      integer not null,
  state           text not null check (state in ('pending_upload','processing','ready','failed','retired')),
  original_bucket text not null default 'profile-original',
  original_path   text not null,
  original_mime   text not null default 'image/jpeg',
  original_bytes  integer not null default 1,
  blurred_bucket  text,
  blurred_path    text,
  blurred_bytes   integer,
  process_error   text,
  created_at      timestamptz not null default now(),
  ready_at        timestamptz,
  retired_at      timestamptz,
  unique (profile_id, version_no)
);

create table if not exists public.onboarding_policy_receipts (
  user_id            uuid primary key references public.profiles(id) on delete cascade,
  policy_version     text not null,
  age_rule_version   text not null,
  age_attestation    boolean not null default true check (age_attestation),
  accepted_at        timestamptz not null default now(),
  client_mutation_id text not null
);

create table if not exists public.onboarding_completions (
  user_id          uuid primary key references public.profiles(id) on delete cascade,
  policy_version   text not null,
  photo_version_id uuid not null references public.profile_photo_versions(id) on delete cascade,
  photo_version_no integer not null,
  completed_at     timestamptz not null default now()
);

create table if not exists public.rooms (
  id text primary key,
  name text not null,
  is_active boolean not null default true,
  is_public boolean not null default true
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id text not null references public.rooms(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.opin_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete cascade,
  author_label text,
  content text not null,
  is_active boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

-- Local stand-in for legacy content whose author has no V2 account.
create table if not exists public.legacy_content (
  id uuid primary key default gen_random_uuid(),
  body text not null,
  author_profile_id uuid,
  author_label text not null default 'LEGACY_UNOWNED',
  created_at timestamptz not null default now()
);

create table if not exists public.private_requests (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending',
  message text,
  client_mutation_id text,
  revision integer not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.test_results (
  name text primary key,
  passed boolean not null,
  detail text
);

create or replace function public.record_test(p_name text, p_passed boolean, p_detail text default '')
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.test_results(name, passed, detail)
  values (p_name, p_passed, p_detail)
  on conflict (name) do update set passed = excluded.passed, detail = excluded.detail
$$;

insert into public.platform_settings(key, value)
values ('community_policy', '{"version":"2026-10-28"}'::jsonb),
       ('age_rule', '{"version":"18_PLUS_V1"}'::jsonb)
on conflict (key) do update set value = excluded.value;

create or replace function public.current_policy_version()
returns text language sql stable security definer set search_path = public
as $$ select value->>'version' from public.platform_settings where key = 'community_policy' $$;

create or replace function public.current_age_rule_version()
returns text language sql stable security definer set search_path = public
as $$ select value->>'version' from public.platform_settings where key = 'age_rule' $$;

create or replace function public.onboarding_requirement_state(p_uid uuid)
returns table (key text, satisfied boolean, required_version text)
language sql stable security definer set search_path = public
as $$
  select 'auth_confirmation'::text,
         exists (select 1 from auth.users u where u.id = p_uid and u.email_confirmed_at is not null),
         null::text
  union all
  select 'age'::text,
         exists (select 1 from public.onboarding_policy_receipts r
                  where r.user_id = p_uid and r.age_attestation
                    and r.age_rule_version = public.current_age_rule_version()),
         public.current_age_rule_version()
  union all
  select 'policy'::text,
         exists (select 1 from public.onboarding_policy_receipts r
                  where r.user_id = p_uid
                    and r.policy_version = public.current_policy_version()),
         public.current_policy_version()
  union all
  select 'photo'::text,
         exists (select 1 from public.profile_photo_versions v
                  where v.profile_id = p_uid and v.state = 'ready'),
         null::text
$$;

-- Baseline authority before the candidate patch. It requires a real photo
-- plus a current onboarding completion.
create or replace function public.is_eligible(p_uid uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
     where p.id = p_uid
       and p.is_guest = false
       and coalesce(p.access_restricted, false) = false
       and char_length(btrim(coalesce(p.username, ''))) >= 2
       and char_length(btrim(coalesce(p.display_name, ''))) >= 2
       and exists (select 1 from auth.users u where u.id = p_uid and u.email_confirmed_at is not null)
       and exists (select 1 from public.onboarding_policy_receipts r
                    where r.user_id = p_uid and r.age_attestation
                      and r.age_rule_version = public.current_age_rule_version())
       and exists (select 1 from public.onboarding_policy_receipts r
                    where r.user_id = p_uid and r.policy_version = public.current_policy_version())
       and exists (select 1 from public.profile_photo_versions v
                    where v.profile_id = p_uid and v.state = 'ready')
       and exists (select 1 from public.onboarding_completions c
                    where c.user_id = p_uid and c.policy_version = public.current_policy_version())
  )
$$;

create or replace function public.safety_blocked_between(p_a uuid, p_b uuid)
returns boolean language sql immutable as $$ select false $$;

create or replace function public.requests_send(
  p_profile_id uuid,
  p_message text,
  p_client_mutation_id text
)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row public.private_requests%rowtype;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;
  if not public.is_eligible(v_actor) then raise exception 'ONBOARDING_REQUIRED'; end if;
  if p_profile_id is null or p_profile_id = v_actor then raise exception 'INVALID_INPUT: destinatario'; end if;
  if not exists (select 1 from public.profiles where id = p_profile_id) then raise exception 'NOT_FOUND: destinatario'; end if;
  if p_client_mutation_id is null or char_length(btrim(p_client_mutation_id)) < 8 then
    raise exception 'INVALID_INPUT: client_mutation_id';
  end if;

  insert into public.private_requests (from_user_id, to_user_id, status, message, client_mutation_id)
  values (v_actor, p_profile_id, 'pending', nullif(btrim(coalesce(p_message, '')), ''), btrim(p_client_mutation_id))
  returning * into v_row;

  return jsonb_build_object('id', v_row.id, 'status', v_row.status);
end;
$$;

-- RLS: reads and public writes mirror the QA shape.
alter table public.profiles enable row level security;
alter table public.messages enable row level security;
alter table public.opin_posts enable row level security;
alter table public.private_requests enable row level security;

drop policy if exists profiles_select_self_or_visible on public.profiles;
create policy profiles_select_self_or_visible on public.profiles
  for select to authenticated using (id = auth.uid() or profile_visible = true);

drop policy if exists messages_select_public on public.messages;
create policy messages_select_public on public.messages
  for select to authenticated using (deleted_at is null);

drop policy if exists messages_insert_author on public.messages;
create policy messages_insert_author on public.messages
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_eligible(auth.uid()));

drop policy if exists opin_posts_select_active on public.opin_posts;
create policy opin_posts_select_active on public.opin_posts
  for select to authenticated
  using (is_active = true and deleted_at is null and public.is_eligible(auth.uid()));

drop policy if exists opin_posts_insert_author on public.opin_posts;
create policy opin_posts_insert_author on public.opin_posts
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_eligible(auth.uid()));

grant usage on schema public to anon, authenticated, service_role;
grant select on public.profiles, public.messages, public.opin_posts to authenticated;
grant insert on public.messages, public.opin_posts to authenticated;
grant execute on function public.is_eligible(uuid) to authenticated;
grant execute on function public.onboarding_requirement_state(uuid) to authenticated;
grant execute on function public.requests_send(uuid, text, text) to authenticated;
grant execute on function public.record_test(text, boolean, text) to authenticated, service_role;
grant all on public.profiles, public.platform_settings, public.profile_photo_versions,
              public.onboarding_policy_receipts, public.onboarding_completions,
              public.rooms, public.messages, public.opin_posts, public.legacy_content,
              public.private_requests, public.test_results
  to service_role;

insert into public.rooms(id, name) values ('room-1', 'Sala 1') on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Fixtures. Created long before "first V2 access" on purpose.
-- ---------------------------------------------------------------------------
insert into auth.users(id, email, email_confirmed_at) values
  ('11111111-1111-1111-1111-111111111111', 'new@example.invalid', '2026-10-01 00:00:00+00'),
  ('22222222-2222-2222-2222-222222222222', 'migrated@example.invalid', '2025-01-01 00:00:00+00'),
  ('33333333-3333-3333-3333-333333333333', 'real@example.invalid', '2025-01-01 00:00:00+00'),
  ('44444444-4444-4444-4444-444444444444', 'other@example.invalid', '2025-01-01 00:00:00+00'),
  ('55555555-5555-5555-5555-555555555555', 'trial@example.invalid', '2025-01-01 00:00:00+00')
on conflict (id) do nothing;

insert into public.profiles(id, username, email, display_name, age, created_at)
values
  ('11111111-1111-1111-1111-111111111111', 'nuevo', 'new@example.invalid', 'Nuevo', 25, '2026-10-30 00:00:00+00'),
  ('22222222-2222-2222-2222-222222222222', 'migrado', 'migrated@example.invalid', 'Migrado', 30, '2025-01-01 00:00:00+00'),
  ('33333333-3333-3333-3333-333333333333', 'real', 'real@example.invalid', 'Real', 28, '2025-01-01 00:00:00+00'),
  ('44444444-4444-4444-4444-444444444444', 'otro', 'other@example.invalid', 'Otro', 27, '2025-01-01 00:00:00+00'),
  ('55555555-5555-5555-5555-555555555555', 'prueba', 'trial@example.invalid', 'Prueba', 26, '2025-06-01 00:00:00+00')
on conflict (id) do nothing;

insert into public.onboarding_policy_receipts(user_id, policy_version, age_rule_version, age_attestation, client_mutation_id)
values
  ('11111111-1111-1111-1111-111111111111', '2026-10-28', '18_PLUS_V1', true, 'seed-new-0001'),
  ('22222222-2222-2222-2222-222222222222', '2026-10-28', '18_PLUS_V1', true, 'seed-mig-0001'),
  ('33333333-3333-3333-3333-333333333333', '2026-10-28', '18_PLUS_V1', true, 'seed-real-0001'),
  ('44444444-4444-4444-4444-444444444444', '2026-10-28', '18_PLUS_V1', true, 'seed-oth-0001'),
  ('55555555-5555-5555-5555-555555555555', '2026-10-28', '18_PLUS_V1', true, 'seed-trl-0001')
on conflict (user_id) do nothing;

insert into public.profile_photo_versions(
  id, profile_id, version_no, state, original_path, blurred_path, blurred_bytes, ready_at
)
values ('33333333-3333-3333-3333-333333333301',
        '33333333-3333-3333-3333-333333333333', 1, 'ready',
        'real/1.jpg', 'real/1-blur.jpg', 100, '2026-10-01 00:00:00+00')
on conflict do nothing;

insert into public.onboarding_completions(user_id, policy_version, photo_version_id, photo_version_no)
values ('33333333-3333-3333-3333-333333333333', '2026-10-28',
        '33333333-3333-3333-3333-333333333301', 1)
on conflict (user_id) do nothing;

insert into public.legacy_content(body, author_profile_id, author_label)
values ('Contenido histórico sin cuenta V2', null, 'LEGACY_UNOWNED');

-- A real post so expired readers have something to read.
insert into public.opin_posts(author_id, content)
values ('33333333-3333-3333-3333-333333333333', 'Post visible para lectura');

\echo 'HARNESS READY'
