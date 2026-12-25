-- CHACTIVO V2 / local-only migration candidate
-- Never apply without Daniel's approval and a read-only preflight on lbabocnkvdxjuddbaarn.
-- No test data, credentials, or production execution is included here.

alter table public.profiles
  add column if not exists entry_role text,
  add column if not exists entry_practices jsonb not null default '[]'::jsonb,
  add column if not exists entry_orientation text,
  add column if not exists entry_gender_identity text,
  add column if not exists share_role_badge boolean not null default false;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_entry_role_ck') then
    alter table public.profiles add constraint profiles_entry_role_ck
      check (entry_role is null or entry_role in ('activo','pasivo','versatil','versatil_activo','versatil_pasivo','sin_preferencia'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_entry_practices_array_ck') then
    alter table public.profiles add constraint profiles_entry_practices_array_ck
      check (jsonb_typeof(entry_practices) = 'array');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_entry_optional_lengths_ck') then
    alter table public.profiles add constraint profiles_entry_optional_lengths_ck
      check ((entry_orientation is null or char_length(entry_orientation) <= 60)
         and (entry_gender_identity is null or char_length(entry_gender_identity) <= 60));
  end if;
end $$;

-- Private own-only projection. It is deliberately separate from person_card so
-- orientation, identity and practices can never enter a public card.
create or replace function public.profile_entry_own()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_profile from public.profiles where id = v_uid;
  if v_profile.id is null then raise exception 'NOT_FOUND: profile'; end if;
  return jsonb_build_object(
    'role', v_profile.entry_role,
    'practices', coalesce(v_profile.entry_practices, '[]'::jsonb),
    'orientation', v_profile.entry_orientation,
    'genderIdentity', v_profile.entry_gender_identity,
    'shareRoleBadge', coalesce(v_profile.share_role_badge, false)
  );
end;
$$;

-- Extend the existing canonical projection. The only new public value is the
-- short role badge, and it is NULL unless the owner explicitly consented.
create or replace function public.person_card(p_profile_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_viewer uuid := auth.uid();
  v_target public.profiles%rowtype;
  v_privacy public.profile_privacy%rowtype;
  v_photo uuid;
  v_present text;
  v_visible boolean;
  v_blocked boolean;
  v_photo_json jsonb;
  v_role_badge text;
begin
  if v_viewer is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_target from public.profiles where id = p_profile_id;
  if v_target.id is null then raise exception 'NOT_FOUND: profile'; end if;
  select * into v_privacy from public.profile_privacy where user_id = p_profile_id;
  if v_privacy.user_id is null then
    v_privacy.hidden_from_discovery := false;
    v_privacy.show_online_status := true;
    v_privacy.allow_private_requests := true;
  end if;
  select v.id into v_photo from public.profile_photo_versions v
    where v.profile_id = p_profile_id and v.state = 'ready' limit 1;
  if v_photo is not null then
    v_photo_json := jsonb_build_object('kind','blurred','photoVersion',v_photo,
      'presentationHandle','pv:' || v_photo::text,'alt',coalesce(v_target.display_name,'Perfil'));
  else
    v_photo_json := jsonb_build_object('kind','none','alt',coalesce(v_target.display_name,'Perfil'),'photoVersion',null);
  end if;
  if coalesce(v_target.share_role_badge, false) then
    v_role_badge := case v_target.entry_role
      when 'activo' then 'Activo'
      when 'pasivo' then 'Pasivo'
      when 'versatil' then 'Versátil'
      when 'versatil_activo' then 'Vers. activo'
      when 'versatil_pasivo' then 'Vers. pasivo'
      when 'sin_preferencia' then 'Sin pref.'
      else null end;
  end if;
  if not coalesce(v_privacy.show_online_status, true) then
    v_present := 'hidden';
  elsif exists (select 1 from public.presence_leases l where l.user_id = p_profile_id and l.expires_at > now()) then
    v_present := 'online';
  elsif exists (select 1 from public.presence_leases l where l.user_id = p_profile_id) then
    v_present := 'offline';
  else v_present := 'unknown'; end if;
  v_visible := coalesce((to_jsonb(v_target) ->> 'profile_visible')::boolean, true);
  v_blocked := public.safety_blocked_between(v_viewer, p_profile_id);
  return jsonb_build_object(
    'id',v_target.id,'displayName',coalesce(v_target.display_name,''),
    'bio',coalesce(v_target.bio,null),'city',coalesce(v_target.city,null),
    'photo',v_photo_json,'presence',v_present,'roleBadge',v_role_badge,
    'canOpenProfile',v_visible,
    'canRequestPrivateChat',v_viewer <> p_profile_id and not v_blocked
      and coalesce(v_privacy.allow_private_requests,true)
      and not coalesce(v_privacy.hidden_from_discovery,false) and public.is_eligible(v_viewer),
    'canStartPrivateChat',v_viewer <> p_profile_id and not v_blocked and exists (
      select 1 from public.conversations c where c.kind = 'direct'
      and exists (select 1 from public.conversation_members m1 where m1.conversation_id=c.id and m1.user_id=v_viewer and m1.left_at is null)
      and exists (select 1 from public.conversation_members m2 where m2.conversation_id=c.id and m2.user_id=p_profile_id and m2.left_at is null)),
    'canBlock',v_viewer <> p_profile_id,'canReport',v_viewer <> p_profile_id);
end;
$$;

revoke all on function public.profile_entry_own() from public, anon;
grant execute on function public.profile_entry_own() to authenticated, service_role;
revoke all on function public.person_card(uuid) from public, anon;
grant execute on function public.person_card(uuid) to authenticated, service_role;
