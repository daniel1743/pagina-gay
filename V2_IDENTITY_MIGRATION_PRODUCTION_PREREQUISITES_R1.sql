-- V2_IDENTITY_MIGRATION_PRODUCTION_PREREQUISITES_R1
-- PROPUESTA. NO EJECUTADA. REQUIERE APROBACIÓN DEL OWNER.
--
-- Esta gate tiene production_auth_import: FORBIDDEN.
-- Este archivo NO se ejecuta contra Producción en esta gate.
-- No crea usuarios, no importa hashes, no envía correos.
--
-- Objetivo:
--   1. Convertir public.user_migration_map en una autoridad 1:1 segura.
--   2. Alinear el trigger de perfil con las columnas LIVE de Producción.
--   3. Cerrar el acceso de cliente al mapa.
--
-- No resuelve el esquema V2 de onboarding/foto. Eso es un release de esquema
-- separado: onboarding_completions, onboarding_policy_receipts,
-- profile_photo_versions, product_rules y las columnas de perfil asociadas.

begin;

-- 1. Unicidad del ledger de identidad.
do $$
begin
  if exists (
    select 1 from public.user_migration_map
    group by legacy_provider, legacy_uid having count(*) > 1
  ) then
    raise exception 'user_migration_map: duplicate (legacy_provider, legacy_uid); resolve before adding constraint';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.user_migration_map'::regclass
      and conname = 'user_migration_map_legacy_key'
  ) then
    execute 'alter table public.user_migration_map
             add constraint user_migration_map_legacy_key
             unique (legacy_provider, legacy_uid)';
  end if;
end $$;

do $$
begin
  if exists (
    select 1 from public.user_migration_map
    where supabase_user_id is not null
    group by supabase_user_id having count(*) > 1
  ) then
    raise exception 'user_migration_map: duplicate supabase_user_id; resolve before adding constraint';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.user_migration_map'::regclass
      and conname = 'user_migration_map_supabase_user_key'
  ) then
    execute 'alter table public.user_migration_map
             add constraint user_migration_map_supabase_user_key
             unique (supabase_user_id)';
  end if;
end $$;

-- 2. Integridad de estado y provenance.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.user_migration_map'::regclass
      and conname = 'user_migration_map_status_check'
  ) then
    execute 'alter table public.user_migration_map
             add constraint user_migration_map_status_check
             check (migration_status in (''pending'',''imported'',''linked'',''recovery_required'',''skipped'',''error''))';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.user_migration_map'::regclass
      and conname = 'user_migration_map_provider_check'
  ) then
    execute 'alter table public.user_migration_map
             add constraint user_migration_map_provider_check
             check (legacy_provider = lower(legacy_provider))';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.user_migration_map'::regclass
      and conname = 'user_migration_map_imported_at_check'
  ) then
    execute 'alter table public.user_migration_map
             add constraint user_migration_map_imported_at_check
             check (migration_status <> ''imported'' or imported_at is not null)';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.user_migration_map'::regclass
      and conname = 'user_migration_map_legacy_uid_check'
  ) then
    execute 'alter table public.user_migration_map
             add constraint user_migration_map_legacy_uid_check
             check (char_length(legacy_uid) between 1 and 128)';
  end if;
end $$;

-- 3. El mapa no es una superficie de cliente.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on table public.user_migration_map from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on table public.user_migration_map from authenticated';
  end if;
end $$;
alter table public.user_migration_map enable row level security;
-- No se crean políticas de cliente. El acceso es service_role/postgres.

-- 4. Trigger de perfil alineado con columnas LIVE.
--    No escribe profiles.email ni community_policy_accepted_at:
--    esas columnas no existen en el esquema live medido.
create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  desired_username text;
  fallback_username text;
begin
  desired_username := coalesce(
    nullif(left(new.raw_user_meta_data ->> 'username', 40), ''),
    'Usuario_' || left(replace(new.id::text, '-', ''), 8)
  );
  fallback_username := 'Usuario_' || left(replace(new.id::text, '-', ''), 8);

  begin
    insert into public.profiles (id, username, display_name, profile_role, is_guest)
    values (
      new.id,
      desired_username,
      nullif(left(new.raw_user_meta_data ->> 'display_name', 120), ''),
      nullif(left(new.raw_user_meta_data ->> 'profile_role', 40), ''),
      coalesce(new.is_anonymous, false)
    )
    on conflict (id) do nothing;
  exception when unique_violation then
    insert into public.profiles (id, username, display_name, profile_role, is_guest)
    values (
      new.id,
      fallback_username,
      nullif(left(new.raw_user_meta_data ->> 'display_name', 120), ''),
      nullif(left(new.raw_user_meta_data ->> 'profile_role', 40), ''),
      coalesce(new.is_anonymous, false)
    )
    on conflict (id) do nothing;
  end;

  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'auth.users'::regclass
      and tgname = 'on_auth_user_created_profile'
      and not tgisinternal
  ) then
    execute 'create trigger on_auth_user_created_profile
             after insert on auth.users
             for each row execute function public.handle_new_user_profile()';
  end if;
end $$;

comment on table public.user_migration_map is
  'Single authoritative ledger for historical Firebase UID -> Supabase Auth UUID. Server-only; no client policies; no content attribution.';

commit;
