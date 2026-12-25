-- ============================================================================
-- PRODUCTION_CANDIDATE — alta automática de perfil
-- Gate: V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1 (2026-11-02)
--
-- NO APLICAR EN PRODUCTION DENTRO DE ESTE GATE. Este archivo es el candidato
-- canónico, idempotente y revisable que el dueño puede aplicar cuando el gate
-- de release lo autorice.
--
-- Qué hace:
--   auth.users INSERT  →  public.profiles (1 fila), profile_private_settings y
--   user_preferences. Sin intervención manual y sin Firebase.
--
-- Por qué es necesario:
--   En QA el trigger no estaba instalado y `authenticated` no podía insertar en
--   `public.profiles`; sin perfil, `onboarding_accept_policy_age` falla por FK
--   (`onboarding_policy_receipts_user_id_fkey`) y `is_eligible` nunca puede ser
--   verdadero. El endpoint `POST /api/profile/bootstrap` cubre la misma brecha
--   en runtime; este trigger la cubre en la base, que es la fuente de verdad.
--
-- Seguridad:
--   - SECURITY DEFINER con `search_path = public` fijo.
--   - Sólo deriva identidad y metadatos del usuario recién creado.
--   - `on conflict do nothing`: nunca duplica ni sobrescribe un perfil existente.
--   - No toca filas de otros usuarios ni migra cuentas de Firebase.
-- ============================================================================

begin;

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    username,
    email,
    display_name,
    profile_role,
    is_guest,
    community_policy_accepted_at,
    community_policy_version
  )
  values (
    new.id,
    coalesce(nullif(left(new.raw_user_meta_data ->> 'username', 40), ''), 'Usuario_' || left(replace(new.id::text, '-', ''), 8)),
    lower(new.email),
    nullif(left(new.raw_user_meta_data ->> 'display_name', 120), ''),
    nullif(left(new.raw_user_meta_data ->> 'profile_role', 40), ''),
    coalesce((new.is_anonymous is true), false),
    case
      when coalesce((new.raw_user_meta_data ->> 'community_policy_accepted')::boolean, false)
        then now()
      else null
    end,
    nullif(left(new.raw_user_meta_data ->> 'community_policy_version', 40), '')
  )
  on conflict (id) do nothing;

  insert into public.profile_private_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user_profile() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute function public.handle_new_user_profile();

-- Postcondición: el trigger existe, está habilitado y apunta a la función.
do $$
declare
  v_trigger record;
begin
  select t.tgenabled, p.proname
    into v_trigger
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_proc p on p.oid = t.tgfoid
   where n.nspname = 'auth'
     and c.relname = 'users'
     and t.tgname = 'on_auth_user_created_profile';

  if not found then
    raise exception 'PRODUCTION_CANDIDATE: trigger on_auth_user_created_profile ausente';
  end if;
  if v_trigger.tgenabled = 'D' then
    raise exception 'PRODUCTION_CANDIDATE: trigger deshabilitado';
  end if;
  if v_trigger.proname <> 'handle_new_user_profile' then
    raise exception 'PRODUCTION_CANDIDATE: función inesperada %', v_trigger.proname;
  end if;
end $$;

commit;
