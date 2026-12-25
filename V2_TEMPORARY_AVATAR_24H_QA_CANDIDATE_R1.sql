-- V2_TEMPORARY_AVATAR_24H_QA_CANDIDATE_R1
-- QA CANDIDATE. NOT PRODUCTION. NOT EXECUTED BY THIS GATE.
--
-- Owner decision:
--   - A real account without a real photo may use a synthetic temporary
--     avatar for 24 hours from its FIRST REAL V2 ACCESS.
--   - The clock does not start at account creation or migration.
--   - After expiry: read yes; participate no.
--   - A real photo restores normal eligibility.
--   - Legacy unowned content keeps a permanent silhouette and is untouched.
--
-- This file is a candidate for QA. QA has no SQL/DDL channel in this
-- environment; applying it requires the owner/supervisor to paste it into QA.
-- It does not touch Production, Firebase, Auth users, photos or content rows.
--
-- Design notes:
--   * `profile_temporary_avatars` is the only clock/ledger.
--   * `started_at` and `expires_at` are immutable once set.
--   * The server writes every timestamp. No client timestamp is accepted.
--   * The variant is an integer 1..50; the asset is a frontend concern.
--   * Public participation is `is_eligible`; private initiation additionally
--     requires a ready real photo.
--   * Reading is a separate authority (`can_read_content`), never `is_eligible`.

begin;

-- ---------------------------------------------------------------------------
-- 1. Clock seam. Production definition is server now(). The local harness
--    replaces this function with a controlled clock; no client input is used.
-- ---------------------------------------------------------------------------
create or replace function public.temporary_avatar_now()
returns timestamptz
language sql
stable
set search_path = public
as $$
  select now()
$$;

-- ---------------------------------------------------------------------------
-- 2. Deterministic default variant: 1..50 from the profile UUID.
-- ---------------------------------------------------------------------------
create or replace function public.default_temporary_avatar_variant(p_uid uuid)
returns smallint
language sql
immutable
set search_path = public
as $$
  select (
    (
      get_byte(decode(md5(p_uid::text), 'hex'), 0)::int * 256
      + get_byte(decode(md5(p_uid::text), 'hex'), 1)::int
    ) % 50 + 1
  )::smallint
$$;

-- ---------------------------------------------------------------------------
-- 3. The clock/ledger. One row per profile; never deleted by a client.
-- ---------------------------------------------------------------------------
create table if not exists public.profile_temporary_avatars (
  profile_id  uuid primary key references public.profiles(id) on delete cascade,
  variant     smallint not null check (variant between 1 and 50),
  selected_at timestamptz,
  started_at  timestamptz,
  expires_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint temporary_avatar_window_check check (
    (started_at is null and expires_at is null)
    or (started_at is not null and expires_at = started_at + interval '24 hours')
  )
);

alter table public.profile_temporary_avatars enable row level security;
revoke all on table public.profile_temporary_avatars from public, anon, authenticated;
grant all on table public.profile_temporary_avatars to service_role;

-- No client policies: reads and writes go through the definer RPCs below.

create or replace function public.enforce_temporary_avatar_window()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.started_at is null then
      new.expires_at := null;
    else
      new.expires_at := new.started_at + interval '24 hours';
    end if;
    new.updated_at := public.temporary_avatar_now();
    return new;
  end if;

  -- Started once -> immutable forever. Changing the avatar or re-logging in
  -- cannot move it.
  if old.started_at is not null and new.started_at is distinct from old.started_at then
    raise exception 'TEMPORARY_AVATAR_TRIAL_IMMUTABLE: started_at';
  end if;
  if old.started_at is not null and new.expires_at is distinct from old.expires_at then
    raise exception 'TEMPORARY_AVATAR_TRIAL_IMMUTABLE: expires_at';
  end if;
  if old.started_at is null and new.started_at is not null then
    new.expires_at := new.started_at + interval '24 hours';
  end if;
  if old.started_at is null and new.started_at is null and new.expires_at is not null then
    raise exception 'TEMPORARY_AVATAR_TRIAL_INVALID: expires_at without started_at';
  end if;

  new.updated_at := public.temporary_avatar_now();
  return new;
end;
$$;

drop trigger if exists profile_temporary_avatars_window on public.profile_temporary_avatars;
create trigger profile_temporary_avatars_window
  before insert or update on public.profile_temporary_avatars
  for each row execute function public.enforce_temporary_avatar_window();

-- ---------------------------------------------------------------------------
-- 4. Authorities. One definition each; no duplicated predicates in callers.
-- ---------------------------------------------------------------------------
create or replace function public.has_ready_photo(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.profile_photo_versions v
     where v.profile_id = p_uid
       and v.state = 'ready'
  )
$$;

create or replace function public.temporary_avatar_is_active(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.profile_temporary_avatars t
     where t.profile_id = p_uid
       and t.started_at is not null
       and t.expires_at > public.temporary_avatar_now()
  )
$$;

create or replace function public.photo_requirement_state(p_uid uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when not exists (select 1 from public.profiles p where p.id = p_uid)
      then 'LEGACY_UNOWNED'
    when public.has_ready_photo(p_uid)
      then 'REAL_PHOTO'
    when exists (
      select 1 from public.profile_temporary_avatars t
       where t.profile_id = p_uid and t.started_at is null
    ) then 'TEMPORARY_AVATAR_AVAILABLE'
    when exists (
      select 1 from public.profile_temporary_avatars t
       where t.profile_id = p_uid
         and t.started_at is not null
         and t.expires_at > public.temporary_avatar_now()
    ) then 'TEMPORARY_AVATAR_ACTIVE'
    when exists (
      select 1 from public.profile_temporary_avatars t
       where t.profile_id = p_uid and t.started_at is not null
    ) then 'TEMPORARY_AVATAR_EXPIRED'
    else 'TEMPORARY_AVATAR_AVAILABLE'
  end
$$;

-- Reading is intentionally NOT participation. An expired user keeps reading.
create or replace function public.can_read_content(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.profiles p
     where p.id = p_uid
       and coalesce(p.access_restricted, false) = false
  )
$$;

create or replace function public.can_initiate_private(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_eligible(p_uid)
     and public.has_ready_photo(p_uid)
$$;

-- The single public-participation authority. Temporary active replaces the
-- real-photo requirement for public surfaces. Private initiation is separate.
create or replace function public.is_eligible(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
      from public.profiles p
     where p.id = p_uid
       and p.is_guest = false
       and coalesce(p.access_restricted, false) = false
       and char_length(btrim(coalesce(p.username, ''))) >= 2
       and char_length(btrim(coalesce(p.display_name, ''))) >= 2
       and exists (
         select 1 from auth.users u
          where u.id = p_uid and u.email_confirmed_at is not null
       )
       and exists (
         select 1 from public.onboarding_policy_receipts r
          where r.user_id = p_uid
            and r.age_attestation
            and r.age_rule_version = public.current_age_rule_version()
       )
       and exists (
         select 1 from public.onboarding_policy_receipts r
          where r.user_id = p_uid
            and r.policy_version = public.current_policy_version()
       )
       and (
         public.temporary_avatar_is_active(p_uid)
         or (
           public.has_ready_photo(p_uid)
           and exists (
             select 1 from public.onboarding_completions c
              where c.user_id = p_uid
                and c.policy_version = public.current_policy_version()
           )
         )
       )
  )
$$;

-- Session authority: tells the frontend whether an authenticated account is
-- bootstrapping, eligible, read-only or blocked. It never grants a capability;
-- it only names the server-derived state so the route gate cannot infer it.
create or replace function public.session_state(p_uid uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when not exists (select 1 from public.profiles p where p.id = p_uid)
      then 'SIGNED_OUT'
    when exists (
      select 1 from public.profiles p
       where p.id = p_uid and coalesce(p.access_restricted, false) = true
    ) then 'BLOCKED'
    when not exists (
      select 1 from auth.users u
       where u.id = p_uid and u.email_confirmed_at is not null
    ) then 'BOOTSTRAP'
    when not exists (
      select 1 from public.onboarding_policy_receipts r
       where r.user_id = p_uid
         and r.age_attestation
         and r.age_rule_version = public.current_age_rule_version()
         and r.policy_version = public.current_policy_version()
    ) then 'BOOTSTRAP'
    when public.is_eligible(p_uid) then 'ELIGIBLE'
    when exists (
      select 1 from public.profile_temporary_avatars t
       where t.profile_id = p_uid
         and t.started_at is not null
         and t.expires_at <= public.temporary_avatar_now()
    ) then 'READ_ONLY'
    else 'BOOTSTRAP'
  end
$$;

create or replace function public.temporary_avatar_vm(p_uid uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_state text := public.photo_requirement_state(p_uid);
  v_row   public.profile_temporary_avatars%rowtype;
  v_now   timestamptz := public.temporary_avatar_now();
  v_remaining integer;
begin
  select * into v_row
    from public.profile_temporary_avatars t
   where t.profile_id = p_uid;

  if v_row.started_at is not null then
    v_remaining := greatest(0, floor(extract(epoch from (v_row.expires_at - v_now)))::int);
  end if;

  return jsonb_build_object(
    'photoRequirementState', v_state,
    'label',
      case v_state
        when 'REAL_PHOTO' then 'REAL_PHOTO'
        when 'LEGACY_UNOWNED' then 'LEGACY_UNOWNED'
        else 'TEMPORARY_AVATAR'
      end,
    'variant',
      case
        when v_state in ('REAL_PHOTO', 'LEGACY_UNOWNED') then null
        else coalesce(v_row.variant, public.default_temporary_avatar_variant(p_uid))
      end,
    'startedAt', v_row.started_at,
    'expiresAt', v_row.expires_at,
    'remainingSeconds', v_remaining,
    'canParticipatePublic', public.is_eligible(p_uid),
    'canInitiatePrivate', public.can_initiate_private(p_uid)
  );
end;
$$;

create or replace function public.content_author_photo_state(p_profile_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_profile_id is null then 'LEGACY_UNOWNED'
    else public.photo_requirement_state(p_profile_id)
  end
$$;

-- ---------------------------------------------------------------------------
-- 5. First real V2 access. Idempotent. Never resets. Does not run at signup,
--    login callback, migration or V1 access; the V2 shell calls it.
-- ---------------------------------------------------------------------------
create or replace function public.v2_touch_first_access_internal(p_uid uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := public.temporary_avatar_now();
begin
  if not exists (select 1 from public.profiles p where p.id = p_uid) then
    raise exception 'PROFILE_NOT_FOUND';
  end if;

  -- Real photo: no trial is consumed.
  if public.has_ready_photo(p_uid) then
    return public.temporary_avatar_vm(p_uid);
  end if;

  -- Guests/restricted accounts do not start a trial. They also cannot
  -- participate; if the restriction is lifted later, first access starts it.
  if exists (
    select 1 from public.profiles p
     where p.id = p_uid
       and (p.is_guest = true or coalesce(p.access_restricted, false) = true)
  ) then
    return public.temporary_avatar_vm(p_uid);
  end if;

  insert into public.profile_temporary_avatars (profile_id, variant)
  values (p_uid, public.default_temporary_avatar_variant(p_uid))
  on conflict (profile_id) do nothing;

  update public.profile_temporary_avatars
     set started_at = v_now
   where profile_id = p_uid
     and started_at is null;

  return public.temporary_avatar_vm(p_uid);
end;
$$;

create or replace function public.v2_touch_first_access()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  return public.v2_touch_first_access_internal(v_uid);
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. User choice. Never touches the clock.
-- ---------------------------------------------------------------------------
create or replace function public.set_temporary_avatar(p_variant smallint)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_variant is null or p_variant < 1 or p_variant > 50 then
    raise exception 'INVALID_INPUT: variant';
  end if;

  if not exists (select 1 from public.profiles p where p.id = v_uid) then
    raise exception 'PROFILE_NOT_FOUND';
  end if;

  if public.has_ready_photo(v_uid) then
    raise exception 'REAL_PHOTO_PRESENT';
  end if;

  insert into public.profile_temporary_avatars (profile_id, variant, selected_at)
  values (v_uid, p_variant, public.temporary_avatar_now())
  on conflict (profile_id) do update
    set variant = excluded.variant,
        selected_at = excluded.selected_at;

  return public.temporary_avatar_vm(v_uid);
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Onboarding state: additive fields only. `photo` remains unsatisfied
--    until a real photo exists; temporary participation is not "completion".
-- ---------------------------------------------------------------------------
create or replace function public.onboarding_get_state()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid           uuid := auth.uid();
  v_reqs          jsonb;
  v_stage         text;
  v_photo         uuid;
  v_ready         boolean := true;
  v_real_complete boolean := false;
  v_confirmed     boolean;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  -- First real V2 access: the only writer of the clock.
  perform public.v2_touch_first_access_internal(v_uid);

  select coalesce(jsonb_agg(jsonb_build_object(
           'key', rs.key,
           'satisfied', rs.satisfied,
           'requiredVersion', rs.required_version) order by rs.key), '[]'::jsonb)
    into v_reqs
    from public.onboarding_requirement_state(v_uid) rs;

  select bool_and(rs.satisfied) into v_ready
    from public.onboarding_requirement_state(v_uid) rs;

  select rs.satisfied into v_confirmed
    from public.onboarding_requirement_state(v_uid) rs
   where rs.key = 'auth_confirmation';

  select v.id into v_photo
    from public.profile_photo_versions v
   where v.profile_id = v_uid and v.state = 'ready'
   limit 1;

  v_real_complete := public.has_ready_photo(v_uid)
    and exists (
      select 1 from public.onboarding_completions c
       where c.user_id = v_uid
         and c.policy_version = public.current_policy_version()
    );

  if v_confirmed is not true then
    v_stage := 'auth_confirmation';
  elsif exists (select 1 from public.profiles p
                 where p.id = v_uid and coalesce(p.access_restricted, false)) then
    v_stage := 'blocked';
  elsif not exists (select 1 from public.onboarding_policy_receipts r
                     where r.user_id = v_uid
                       and r.policy_version = public.current_policy_version()
                       and r.age_rule_version = public.current_age_rule_version()
                       and r.age_attestation) then
    v_stage := 'age_policy';
  elsif v_real_complete then
    v_stage := 'complete';
  elsif exists (select 1 from public.profile_photo_versions v
                 where v.profile_id = v_uid and v.state = 'processing') then
    v_stage := 'processing';
  else
    v_stage := 'photo';
  end if;

  return jsonb_build_object(
    'stage',            v_stage,
    'requirements',     v_reqs,
    'photoOperationId', null,
    'photoVersion',     v_photo,
    'canRetry',         v_stage in ('photo','processing'),
    'canComplete',      coalesce(v_ready, false) and not v_real_complete,
    'error',            null,
    'sessionState',     public.session_state(v_uid),
    'temporaryAvatar',  public.temporary_avatar_vm(v_uid),
    'canParticipate',   public.is_eligible(v_uid),
    'canInitiatePrivate', public.can_initiate_private(v_uid)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. New private contact requires a real photo. This is a table trigger, so it
--    covers every insert path, not only `requests_send`.
-- ---------------------------------------------------------------------------
create or replace function public.enforce_private_request_real_photo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.has_ready_photo(new.from_user_id) then
    raise exception 'REAL_PHOTO_REQUIRED: private contact';
  end if;
  return new;
end;
$$;

drop trigger if exists private_requests_real_photo_guard on public.private_requests;
create trigger private_requests_real_photo_guard
  before insert on public.private_requests
  for each row execute function public.enforce_private_request_real_photo();

-- ---------------------------------------------------------------------------
-- 9. Read policy: expired users keep reading OPIN. The live policy name must
--    be verified; this is the name measured in the local replica.
-- ---------------------------------------------------------------------------
drop policy if exists opin_posts_select_active on public.opin_posts;
create policy opin_posts_select_active on public.opin_posts
  for select to authenticated
  using (
    is_active = true
    and deleted_at is null
    and public.can_read_content(auth.uid())
  );

-- ---------------------------------------------------------------------------
-- 10. Privileges: client can call the RPCs, never the table.
-- ---------------------------------------------------------------------------
revoke all on function public.temporary_avatar_now() from public, anon, authenticated;
revoke all on function public.default_temporary_avatar_variant(uuid) from public, anon, authenticated;
revoke all on function public.has_ready_photo(uuid) from public, anon, authenticated;
revoke all on function public.temporary_avatar_is_active(uuid) from public, anon, authenticated;
revoke all on function public.photo_requirement_state(uuid) from public, anon, authenticated;
revoke all on function public.can_read_content(uuid) from public, anon;
revoke all on function public.can_initiate_private(uuid) from public, anon, authenticated;
revoke all on function public.session_state(uuid) from public, anon;
revoke all on function public.temporary_avatar_vm(uuid) from public, anon, authenticated;
revoke all on function public.content_author_photo_state(uuid) from public, anon;
revoke all on function public.v2_touch_first_access_internal(uuid) from public, anon, authenticated;
revoke all on function public.v2_touch_first_access() from public, anon;
revoke all on function public.set_temporary_avatar(smallint) from public, anon;
revoke all on function public.enforce_private_request_real_photo() from public, anon, authenticated;

grant execute on function public.is_eligible(uuid) to authenticated, service_role;
grant execute on function public.session_state(uuid) to authenticated, service_role;
grant execute on function public.can_read_content(uuid) to authenticated, service_role;
grant execute on function public.content_author_photo_state(uuid) to authenticated, service_role;
grant execute on function public.v2_touch_first_access() to authenticated, service_role;
grant execute on function public.set_temporary_avatar(smallint) to authenticated, service_role;

commit;
