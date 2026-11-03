-- V2_TEMPORARY_AVATAR_24H_LOCAL_TESTS_R1
-- LOCAL ONLY. Run after the harness and the QA candidate.
-- The clock is controlled through `chactivo.test_now`; production uses now().

\set ON_ERROR_STOP on

-- The harness loads the candidate first; replace the production clock with a
-- deterministic test clock. The candidate functions call this seam.
create or replace function public.temporary_avatar_now()
returns timestamptz
language sql
stable
as $$
  select coalesce(
    nullif(current_setting('chactivo.test_now', true), '')::timestamptz,
    now()
  )
$$;

select set_config('chactivo.test_now', '2026-10-31 12:00:00+00', false);

-- T00 — baseline fixtures.
select public.record_test(
  'T00 fixtures',
  (select count(*) from public.profiles) = 5
  and (select count(*) from public.legacy_content) = 1,
  'profiles=' || (select count(*) from public.profiles)
);

-- T01 — a new account without photo gets the deterministic variant and starts
-- the clock at first V2 access.
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select public.v2_touch_first_access();

select public.record_test(
  'T01 first access starts clock',
  (select started_at = timestamptz '2026-10-31 12:00:00+00'
          and expires_at = timestamptz '2026-11-01 12:00:00+00'
     from public.profile_temporary_avatars
    where profile_id = '11111111-1111-1111-1111-111111111111'),
  (select started_at::text || ' -> ' || expires_at::text
     from public.profile_temporary_avatars
    where profile_id = '11111111-1111-1111-1111-111111111111')
);

select public.record_test(
  'T01 deterministic default variant',
  (select variant between 1 and 50
          and variant = public.default_temporary_avatar_variant('11111111-1111-1111-1111-111111111111')
     from public.profile_temporary_avatars
    where profile_id = '11111111-1111-1111-1111-111111111111'),
  'variant=' || (select variant from public.profile_temporary_avatars
                  where profile_id = '11111111-1111-1111-1111-111111111111')
);

-- T02 — a migrated account created long ago does not start the clock at
-- creation time.
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
select public.v2_touch_first_access();

select public.record_test(
  'T02 clock not account creation',
  (select p.created_at < timestamptz '2026-10-31 12:00:00+00'
          and t.started_at = timestamptz '2026-10-31 12:00:00+00'
     from public.profiles p
     join public.profile_temporary_avatars t on t.profile_id = p.id
    where p.id = '22222222-2222-2222-2222-222222222222'),
  'created=' || (select created_at::text from public.profiles
                  where id = '22222222-2222-2222-2222-222222222222')
);

-- T03 — trial account for one-trial tests.
select set_config('request.jwt.claim.sub', '55555555-5555-5555-5555-555555555555', false);
select public.v2_touch_first_access();

select public.record_test(
  'T03 one trial row',
  (select count(*) = 1 from public.profile_temporary_avatars
    where profile_id = '55555555-5555-5555-5555-555555555555'),
  'rows=' || (select count(*) from public.profile_temporary_avatars
               where profile_id = '55555555-5555-5555-5555-555555555555')
);

-- T04 — 23h59m: active; can participate publicly.
select set_config('chactivo.test_now', '2026-11-01 11:59:00+00', false);
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

select public.record_test(
  'T04 23h59 eligible',
  public.is_eligible('11111111-1111-1111-1111-111111111111'),
  ''
);
select public.record_test(
  'T04 23h59 state active',
  public.photo_requirement_state('11111111-1111-1111-1111-111111111111') = 'TEMPORARY_AVATAR_ACTIVE',
  public.photo_requirement_state('11111111-1111-1111-1111-111111111111')
);
select public.record_test(
  'T04 23h59 remaining 60s',
  (public.temporary_avatar_vm('11111111-1111-1111-1111-111111111111')->>'remainingSeconds')::int = 60,
  public.temporary_avatar_vm('11111111-1111-1111-1111-111111111111')->>'remainingSeconds'
);
select public.record_test(
  'T04 onboarding additive fields',
  (public.onboarding_get_state()->'temporaryAvatar'->>'label') = 'TEMPORARY_AVATAR'
  and (public.onboarding_get_state()->>'canParticipate')::boolean = true
  and (public.onboarding_get_state()->>'canInitiatePrivate')::boolean = false
  and (public.onboarding_get_state()->>'sessionState') = 'ELIGIBLE'
  and (public.onboarding_get_state()->>'stage') = 'photo',
  public.onboarding_get_state()::text
);

-- T05 — public participation at 23h59: chat + OPIN.
set role authenticated;
do $$ begin
  insert into public.messages(room_id, author_id, content)
  values ('room-1', '11111111-1111-1111-1111-111111111111', 'mensaje temporal');
  perform public.record_test('T05 public chat insert', true, 'inserted');
exception when others then
  perform public.record_test('T05 public chat insert', false, SQLSTATE || ' ' || SQLERRM);
end $$;

do $$ begin
  insert into public.opin_posts(author_id, content)
  values ('11111111-1111-1111-1111-111111111111', 'opinion temporal');
  perform public.record_test('T05 public OPIN insert', true, 'inserted');
exception when others then
  perform public.record_test('T05 public OPIN insert', false, SQLSTATE || ' ' ||SQLERRM);
end $$;
reset role;

-- T06 — private new contact blocked without real photo, allowed with one.
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  insert into public.private_requests(from_user_id, to_user_id, message, client_mutation_id)
  values ('11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444444', 'hola', 'private-temp-01');
  perform public.record_test('T06 private blocked without photo', false, 'inserted');
exception when others then
  perform public.record_test('T06 private blocked without photo',
    SQLERRM like '%REAL_PHOTO_REQUIRED%', SQLSTATE || ' ' || SQLERRM);
end $$;

do $$ begin
  insert into public.private_requests(from_user_id, to_user_id, message, client_mutation_id)
  values ('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444', 'hola', 'private-real-01');
  perform public.record_test('T06 private allowed with photo', true, 'inserted');
exception when others then
  perform public.record_test('T06 private allowed with photo', false, SQLSTATE || ' ' || SQLERRM);
end $$;

-- T07 — changing the avatar does not move the clock.
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select public.set_temporary_avatar(17::smallint);
select public.record_test(
  'T07 avatar change does not reset',
  (select variant = 17 and started_at = timestamptz '2026-10-31 12:00:00+00'
     from public.profile_temporary_avatars
    where profile_id = '11111111-1111-1111-1111-111111111111'),
  (select variant || ' @ ' || started_at::text from public.profile_temporary_avatars
    where profile_id = '11111111-1111-1111-1111-111111111111')
);

-- T08 — logout/login/new session does not reset.
select public.v2_touch_first_access();
select public.v2_touch_first_access();
select public.record_test(
  'T08 relogin does not reset',
  (select started_at = timestamptz '2026-10-31 12:00:00+00'
     from public.profile_temporary_avatars
    where profile_id = '11111111-1111-1111-1111-111111111111'),
  ''
);

-- T09 — real photo before expiry converts to REAL_PHOTO and survives expiry.
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
insert into public.profile_photo_versions(
  id, profile_id, version_no, state, original_path, blurred_path, blurred_bytes, ready_at
) values (
  '22222222-2222-2222-2222-222222222201',
  '22222222-2222-2222-2222-222222222222', 1, 'ready',
  'migrated/1.jpg', 'migrated/1-blur.jpg', 100, timestamptz '2026-11-01 11:59:00+00'
) on conflict do nothing;
insert into public.onboarding_completions(user_id, policy_version, photo_version_id, photo_version_no)
values ('22222222-2222-2222-2222-222222222222', '2026-10-28',
        '22222222-2222-2222-2222-222222222201', 1)
on conflict (user_id) do nothing;

select public.record_test(
  'T09 real photo before expiry',
  public.is_eligible('22222222-2222-2222-2222-222222222222')
  and public.photo_requirement_state('22222222-2222-2222-2222-222222222222') = 'REAL_PHOTO',
  public.photo_requirement_state('22222222-2222-2222-2222-222222222222')
);

do $$ begin
  perform public.set_temporary_avatar(4::smallint);
  perform public.record_test('T09 real photo rejects temp choice', false, 'accepted');
exception when others then
  perform public.record_test('T09 real photo rejects temp choice',
    SQLERRM like '%REAL_PHOTO_PRESENT%', SQLSTATE || ' ' || SQLERRM);
end $$;

-- T10 — 24h+1s: expired, no participation, read still works.
select set_config('chactivo.test_now', '2026-11-01 12:00:01+00', false);
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

select public.record_test(
  'T10 expired not eligible',
  public.is_eligible('11111111-1111-1111-1111-111111111111') = false,
  ''
);
select public.record_test(
  'T10 expired state',
  public.photo_requirement_state('11111111-1111-1111-1111-111111111111') = 'TEMPORARY_AVATAR_EXPIRED',
  public.photo_requirement_state('11111111-1111-1111-1111-111111111111')
);
select public.record_test(
  'T10 expired remaining zero',
  (public.temporary_avatar_vm('11111111-1111-1111-1111-111111111111')->>'remainingSeconds')::int = 0,
  public.temporary_avatar_vm('11111111-1111-1111-1111-111111111111')->>'remainingSeconds'
);
select public.record_test(
  'T10 onboarding expired',
  (public.onboarding_get_state()->'temporaryAvatar'->>'photoRequirementState') = 'TEMPORARY_AVATAR_EXPIRED'
  and (public.onboarding_get_state()->>'canParticipate')::boolean = false
  and (public.onboarding_get_state()->>'sessionState') = 'READ_ONLY',
  public.onboarding_get_state()::text
);

set role authenticated;
select public.record_test(
  'T10 expired can read OPIN',
  (select count(*) from public.opin_posts) >= 1,
  'rows=' || (select count(*) from public.opin_posts)
);
do $$ begin
  insert into public.messages(room_id, author_id, content)
  values ('room-1', '11111111-1111-1111-1111-111111111111', 'no deberia');
  perform public.record_test('T10 expired chat write denied', false, 'inserted');
exception when others then
  perform public.record_test('T10 expired chat write denied', true, SQLSTATE || ' ' || SQLERRM);
end $$;
do $$ begin
  insert into public.opin_posts(author_id, content)
  values ('11111111-1111-1111-1111-111111111111', 'no deberia');
  perform public.record_test('T10 expired OPIN write denied', false, 'inserted');
exception when others then
  perform public.record_test('T10 expired OPIN write denied', true, SQLSTATE || ' ' || SQLERRM);
end $$;
reset role;

-- T11 — real photo after expiry restores normal eligibility.
select set_config('chactivo.test_now', '2026-11-01 13:00:00+00', false);
insert into public.profile_photo_versions(
  id, profile_id, version_no, state, original_path, blurred_path, blurred_bytes, ready_at
) values (
  '11111111-1111-1111-1111-111111111101',
  '11111111-1111-1111-1111-111111111111', 1, 'ready',
  'new/1.jpg', 'new/1-blur.jpg', 100, timestamptz '2026-11-01 13:00:00+00'
) on conflict do nothing;
insert into public.onboarding_completions(user_id, policy_version, photo_version_id, photo_version_no)
values ('11111111-1111-1111-1111-111111111111', '2026-10-28',
        '11111111-1111-1111-1111-111111111101', 1)
on conflict (user_id) do nothing;

select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
select public.record_test(
  'T11 real photo after expiry restores',
  public.is_eligible('11111111-1111-1111-1111-111111111111')
  and public.photo_requirement_state('11111111-1111-1111-1111-111111111111') = 'REAL_PHOTO'
  and public.can_initiate_private('11111111-1111-1111-1111-111111111111'),
  public.photo_requirement_state('11111111-1111-1111-1111-111111111111')
);

do $$ begin
  perform public.requests_send('44444444-4444-4444-4444-444444444444', 'hola', 'private-after-photo-01');
  perform public.record_test('T11 private after restore', true, 'inserted');
exception when others then
  perform public.record_test('T11 private after restore', false, SQLSTATE || ' ' || SQLERRM);
end $$;

-- T12 — one trial per account. No reset after expiry, no direct mutation.
select set_config('request.jwt.claim.sub', '55555555-5555-5555-5555-555555555555', false);
select public.v2_touch_first_access();
select public.record_test(
  'T12 expired touch does not reset',
  (select started_at = timestamptz '2026-10-31 12:00:00+00'
     from public.profile_temporary_avatars
    where profile_id = '55555555-5555-5555-5555-555555555555'),
  ''
);

select public.set_temporary_avatar(33::smallint);
select public.record_test(
  'T12 avatar after expiry does not reset',
  (select variant = 33 and started_at = timestamptz '2026-10-31 12:00:00+00'
     from public.profile_temporary_avatars
    where profile_id = '55555555-5555-5555-5555-555555555555'),
  ''
);

set role authenticated;
do $$ begin
  update public.profile_temporary_avatars set variant = 2
   where profile_id = '55555555-5555-5555-5555-555555555555';
  perform public.record_test('T12 direct client update denied', false, 'updated');
exception when insufficient_privilege then
  perform public.record_test('T12 direct client update denied', true, SQLSTATE);
when others then
  perform public.record_test('T12 direct client update denied', true, SQLSTATE || ' ' || SQLERRM);
end $$;
do $$ begin
  delete from public.profile_temporary_avatars
   where profile_id = '55555555-5555-5555-5555-555555555555';
  perform public.record_test('T12 direct client delete denied', false, 'deleted');
exception when insufficient_privilege then
  perform public.record_test('T12 direct client delete denied', true, SQLSTATE);
when others then
  perform public.record_test('T12 direct client delete denied', true, SQLSTATE || ' ' || SQLERRM);
end $$;
reset role;

set role service_role;
do $$ begin
  update public.profile_temporary_avatars
     set started_at = timestamptz '2026-11-01 13:00:00+00'
   where profile_id = '55555555-5555-5555-5555-555555555555';
  perform public.record_test('T12 started_at immutable', false, 'updated');
exception when others then
  perform public.record_test('T12 started_at immutable',
    SQLERRM like '%TEMPORARY_AVATAR_TRIAL_IMMUTABLE%', SQLSTATE || ' ' || SQLERRM);
end $$;
reset role;

-- T13 — variants are bounded 1..50.
select set_config('request.jwt.claim.sub', '55555555-5555-5555-5555-555555555555', false);
do $$ begin
  perform public.set_temporary_avatar(1::smallint);
  perform public.set_temporary_avatar(50::smallint);
  perform public.record_test('T13 variants 1 and 50 accepted', true, 'accepted');
exception when others then
  perform public.record_test('T13 variants 1 and 50 accepted', false, SQLSTATE || ' ' || SQLERRM);
end $$;
do $$ begin
  perform public.set_temporary_avatar(0::smallint);
  perform public.record_test('T13 variant 0 rejected', false, 'accepted');
exception when others then
  perform public.record_test('T13 variant 0 rejected', SQLERRM like '%INVALID_INPUT%', SQLSTATE || ' ' || SQLERRM);
end $$;
do $$ begin
  perform public.set_temporary_avatar(51::smallint);
  perform public.record_test('T13 variant 51 rejected', false, 'accepted');
exception when others then
  perform public.record_test('T13 variant 51 rejected', SQLERRM like '%INVALID_INPUT%', SQLSTATE || ' ' || SQLERRM);
end $$;

-- T14 — LEGACY_UNOWNED content is not a user, has no trial and is untouched.
select public.record_test(
  'T14 legacy state',
  public.content_author_photo_state(null) = 'LEGACY_UNOWNED'
  and public.content_author_photo_state(null) <> 'REAL_PHOTO',
  public.content_author_photo_state(null)
);
select public.record_test(
  'T14 legacy content unchanged',
  (select count(*) = 1 and bool_and(body = 'Contenido histórico sin cuenta V2')
     from public.legacy_content
    where author_profile_id is null),
  'rows=' || (select count(*) from public.legacy_content where author_profile_id is null)
);

-- T15 — a new account can choose before the first access; the choice is kept
-- and the first access starts the clock.
insert into auth.users(id, email, email_confirmed_at) values
  ('66666666-6666-6666-6666-666666666666', 'prechoose@example.invalid', '2026-10-01 00:00:00+00'),
  ('77777777-7777-7777-7777-777777777777', 'migchoose@example.invalid', '2025-01-01 00:00:00+00')
on conflict (id) do nothing;

insert into public.profiles(id, username, email, display_name, age, created_at) values
  ('66666666-6666-6666-6666-666666666666', 'preelige', 'prechoose@example.invalid', 'Preelege', 24, '2026-10-30 00:00:00+00'),
  ('77777777-7777-7777-7777-777777777777', 'migelige', 'migchoose@example.invalid', 'Migelige', 31, '2025-01-01 00:00:00+00')
on conflict (id) do nothing;

insert into public.onboarding_policy_receipts(user_id, policy_version, age_rule_version, age_attestation, client_mutation_id) values
  ('66666666-6666-6666-6666-666666666666', '2026-10-28', '18_PLUS_V1', true, 'seed-pre-0001'),
  ('77777777-7777-7777-7777-777777777777', '2026-10-28', '18_PLUS_V1', true, 'seed-migpre-01')
on conflict (user_id) do nothing;

select set_config('request.jwt.claim.sub', '66666666-6666-6666-6666-666666666666', false);
select public.set_temporary_avatar(9::smallint);
select public.record_test(
  'T15 new chooses before first access',
  (select variant = 9 and started_at is null
     from public.profile_temporary_avatars
    where profile_id = '66666666-6666-6666-6666-666666666666')
  and public.photo_requirement_state('66666666-6666-6666-6666-666666666666') = 'TEMPORARY_AVATAR_AVAILABLE',
  public.photo_requirement_state('66666666-6666-6666-6666-666666666666')
);

select public.v2_touch_first_access();
select public.record_test(
  'T15 new choice kept at first access',
  (select variant = 9 and started_at is not null
     from public.profile_temporary_avatars
    where profile_id = '66666666-6666-6666-6666-666666666666'),
  ''
);

-- T16 — a migrated account also receives/selects an avatar and does not start
-- the clock at migration or creation time.
select set_config('request.jwt.claim.sub', '77777777-7777-7777-7777-777777777777', false);
select public.set_temporary_avatar(44::smallint);
select public.v2_touch_first_access();
select public.record_test(
  'T16 migrated chooses and starts at access',
  (select t.variant = 44 and t.started_at is not null
      and p.created_at < t.started_at
     from public.profile_temporary_avatars t
     join public.profiles p on p.id = t.profile_id
    where t.profile_id = '77777777-7777-7777-7777-777777777777'),
  ''
);

-- Result table.
select name, passed, detail from public.test_results order by name;
select 'TOTAL' as name,
       count(*) filter (where passed) as passed,
       count(*) filter (where not passed) as failed
  from public.test_results;

do $$ begin
  if exists (select 1 from public.test_results where not passed) then
    raise exception 'TEMPORARY_AVATAR_LOCAL_TESTS_FAILED';
  end if;
end $$;
