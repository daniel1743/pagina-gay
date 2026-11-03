-- Local-only QA base replica (NOT a deliverable).
-- Mirrors QA canon R4 for the tables the R1 package touches, plus the later
-- `bio`/`city` columns present in live QA. Includes one synthetic permissive
-- policy to exercise the R1 sweep and the rollback restore.

create table public.profiles (
  id                           uuid primary key references auth.users(id) on delete cascade,
  username                     text not null check (char_length(username) between 2 and 40),
  email                        text,
  display_name                 text,
  age                          smallint check (age is null or age between 18 and 120),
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

create table public.rooms (
  id         text primary key check (char_length(id) between 1 and 80),
  name       text not null check (char_length(name) between 1 and 120),
  is_active  boolean not null default true,
  is_public  boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.conversations (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null default 'direct' check (kind in ('direct','group')),
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  left_at         timestamptz,
  primary key (conversation_id, user_id)
);

create table public.messages (
  id           uuid primary key default gen_random_uuid(),
  room_id      text not null references public.rooms(id) on delete cascade,
  author_id    uuid not null references public.profiles(id) on delete cascade,
  content      text not null check (char_length(content) between 1 and 2000),
  message_type text not null default 'text' check (message_type in ('text','image','system')),
  media_path   text,
  media_bucket text,
  media_mime   text check (media_mime is null or media_mime in ('image/jpeg','image/png','image/webp')),
  media_size   integer check (media_size is null or media_size between 1 and 143360),
  created_at   timestamptz not null default now(),
  deleted_at   timestamptz,
  constraint messages_media_consistency check (
    (message_type = 'image' and media_path is not null and media_bucket is not null
      and media_mime is not null and media_size is not null)
    or (message_type <> 'image' and media_path is null and media_bucket is null
      and media_mime is null and media_size is null)
  )
);

create table public.opin_posts (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid not null references public.profiles(id) on delete cascade,
  content    text not null check (char_length(content) between 1 and 3000),
  status     text not null default 'buscando'
             check (status in ('buscando','hablando','quiero_mas','cerrado','active','hidden','deleted','expired')),
  image_url  text,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table public.platform_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (key, value)
values ('community_policy', jsonb_build_object('version', '2026-10-28'))
on conflict (key) do nothing;

create table public.profile_photo_versions (
  id              uuid primary key default gen_random_uuid(),
  profile_id      uuid not null references public.profiles(id) on delete cascade,
  version_no      integer not null check (version_no > 0),
  state           text not null default 'pending_upload'
                  check (state in ('pending_upload','processing','ready','failed','retired')),
  original_bucket text not null default 'profile-original'
                  check (original_bucket = 'profile-original'),
  original_path   text not null check (char_length(original_path) between 1 and 500),
  original_mime   text not null check (original_mime in ('image/jpeg','image/png','image/webp')),
  original_bytes  integer not null check (original_bytes between 1 and 10485760),
  blurred_bucket  text check (blurred_bucket is null or blurred_bucket = 'profile-blurred'),
  blurred_path    text check (blurred_path is null or char_length(blurred_path) between 1 and 500),
  blurred_bytes   integer check (blurred_bytes is null or blurred_bytes between 1 and 4194304),
  process_error   text,
  created_at      timestamptz not null default now(),
  ready_at        timestamptz,
  retired_at      timestamptz,
  unique (profile_id, version_no),
  unique (original_bucket, original_path),
  constraint ready_requires_derivative
    check (state <> 'ready' or (blurred_path is not null and blurred_bytes is not null))
);

create table public.onboarding_completions (
  user_id          uuid primary key references public.profiles(id) on delete cascade,
  policy_version   text not null,
  photo_version_id uuid not null references public.profile_photo_versions(id) on delete cascade,
  photo_version_no integer not null,
  completed_at     timestamptz not null default now()
);

-- Igual que QA viva (ART05): el recibo es la fuente de verdad de la aceptación.
create table public.onboarding_policy_receipts (
  user_id            uuid primary key references public.profiles(id) on delete cascade,
  policy_version     text not null,
  age_rule_version   text not null,
  age_attestation    boolean not null default true check (age_attestation),
  accepted_at        timestamptz not null default now(),
  client_mutation_id text not null
);

create index messages_room_created_idx on public.messages (room_id, created_at desc);
create index conversation_members_user_idx on public.conversation_members (user_id);
create index profile_photo_versions_profile_idx on public.profile_photo_versions (profile_id, created_at desc);

insert into public.platform_settings (key, value)
values ('age_rule', jsonb_build_object('version', '18_PLUS_V1'))
on conflict (key) do nothing;

create or replace function public.current_policy_version()
returns text language sql stable security definer set search_path = public
as $$
  select value->>'version' from public.platform_settings where key = 'community_policy'
$$;

create or replace function public.current_age_rule_version()
returns text language sql stable security definer set search_path = public
as $$
  select value->>'version' from public.platform_settings where key = 'age_rule'
$$;

-- Igual que QA viva (ART05): la proyección única de requisitos.
create or replace function public.onboarding_requirement_state(p_uid uuid)
returns table (key text, satisfied boolean, required_version text)
language sql stable security definer set search_path = public
as $$
  select 'auth_confirmation'::text,
         exists (select 1 from auth.users u
                  where u.id = p_uid and u.email_confirmed_at is not null),
         null::text
  union all
  select 'age'::text,
         exists (select 1 from public.onboarding_policy_receipts r
                  where r.user_id = p_uid
                    and r.age_attestation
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
         null::text;
$$;

-- Igual que QA viva (ART05): deriva de la proyección, no de profiles.
create or replace function public.is_eligible(p_uid uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select coalesce((
    select true
      from public.profiles p
     where p.id = p_uid
       and p.is_guest = false
       and p.access_restricted = false
       and char_length(btrim(coalesce(p.username, ''))) >= 2
       and char_length(btrim(coalesce(p.display_name, ''))) >= 2
       and not exists (
         select 1 from public.onboarding_requirement_state(p_uid) rs
          where not rs.satisfied)
       and exists (
         select 1 from public.onboarding_completions c
          where c.user_id = p_uid
            and c.policy_version = public.current_policy_version())
  ), false)
$$;

alter table public.profiles               enable row level security;
alter table public.rooms                  enable row level security;
alter table public.conversations          enable row level security;
alter table public.conversation_members   enable row level security;
alter table public.messages               enable row level security;
alter table public.opin_posts             enable row level security;
alter table public.platform_settings      enable row level security;
alter table public.onboarding_completions enable row level security;
alter table public.onboarding_policy_receipts enable row level security;
alter table public.profile_photo_versions enable row level security;

revoke all on table public.profiles, public.rooms, public.conversations,
                   public.conversation_members, public.messages, public.opin_posts,
                   public.platform_settings, public.onboarding_completions,
                   public.onboarding_policy_receipts,
                   public.profile_photo_versions
  from public, anon, authenticated;

revoke all on function public.current_policy_version() from public, anon;
revoke all on function public.current_age_rule_version() from public, anon;
revoke all on function public.onboarding_requirement_state(uuid) from public, anon;
revoke all on function public.is_eligible(uuid) from public, anon;
grant execute on function public.current_policy_version() to authenticated, service_role;
grant execute on function public.current_age_rule_version() to authenticated, service_role;
grant execute on function public.onboarding_requirement_state(uuid) to authenticated, service_role;
grant execute on function public.is_eligible(uuid) to authenticated, service_role;

grant select                on public.profiles             to authenticated;
grant update (display_name) on public.profiles             to authenticated;
grant select                on public.rooms                to authenticated;
grant select                on public.conversations        to authenticated;
grant select                on public.conversation_members to authenticated;
grant select, insert        on public.messages             to authenticated;
grant select, insert, update on public.opin_posts          to authenticated;
grant select                on public.onboarding_completions to authenticated;
grant all                   on public.profile_photo_versions to service_role;

create policy profiles_select_self_or_visible on public.profiles
  for select to authenticated using (id = auth.uid() or profile_visible = true);

create policy rooms_select_active on public.rooms
  for select to authenticated using (is_active = true);

create policy messages_select_public on public.messages
  for select to authenticated
  using (deleted_at is null
         and exists (select 1 from public.rooms r
                      where r.id = room_id and r.is_active and r.is_public));

create policy messages_insert_author on public.messages
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_eligible(auth.uid()));

create policy opin_posts_select_active on public.opin_posts
  for select to authenticated
  using (is_active = true and deleted_at is null and public.is_eligible(auth.uid()));

create policy opin_posts_insert_author on public.opin_posts
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_eligible(auth.uid()));

-- Synthetic control: the Production defect the R1 sweep must remove.
create policy messages_legacy_true_select on public.messages
  for select to public using (true);

insert into public.rooms (id, name, is_active, is_public) values
  ('qa-room-1',   'QA Room 1',   true,  true),
  ('qa-room-2',   'QA Room 2',   true,  true),
  ('qa-room-off', 'QA Room Off', false, true)
on conflict (id) do nothing;
