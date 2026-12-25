-- ============================================================================
-- QA_REPAIR_ONEPASTE.sql
-- Gate: V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1
-- Target: lbabocnkvdxjuddbaarn (QA ONLY)
--
-- Ejecutar UNA VEZ en el SQL Editor del proyecto QA.
-- NO ejecutar en Production: el guard aborta si falta el marcador QA.
--
-- Repairs:
--   P0-1  public.profiles: quitar SELECT de tabla a authenticated; dejar sólo
--         columnas públicas; mantener UPDATE sólo de display_name/bio/city.
--   P0-2  public.safety_report(...): validar tipo, existencia y visibilidad
--         mínima del target antes de insertar; reporter = auth.uid().
--
-- Incluye verifier fail-closed dentro de la misma transacción.
-- Rollback separado: QA_ROLLBACK_REPAIR.sql
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 0. Anti-Production guard
--    qa_r1_room_state es un marcador creado por los gates QA de esta serie.
--    Production no lo tiene. Si falta, no se toca nada.
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.qa_r1_room_state') is null then
    raise exception 'ABORT: QA marker public.qa_r1_room_state not found. Refusing to run outside lbabocnkvdxjuddbaarn.';
  end if;
  if not exists (select 1 from public.qa_r1_room_state where room_id like 'qa-room-%') then
    raise exception 'ABORT: QA marker rows not found. Refusing to run.';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1. P0-1 — profile column privileges
-- ---------------------------------------------------------------------------
revoke all privileges on table public.profiles from public, anon, authenticated;

-- Revoca cualquier privilegio de columna residual (incluido email) antes de
-- conceder la allowlist. Idempotente.
do $$
declare
  c record;
begin
  for c in
    select column_name
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'profiles'
  loop
    execute format('revoke select (%I) on table public.profiles from public, anon, authenticated', c.column_name);
    execute format('revoke insert (%I) on table public.profiles from public, anon, authenticated', c.column_name);
    execute format('revoke update (%I) on table public.profiles from public, anon, authenticated', c.column_name);
    execute format('revoke references (%I) on table public.profiles from public, anon, authenticated', c.column_name);
  end loop;
end $$;

alter table public.profiles enable row level security;

grant select (
  id,
  username,
  display_name,
  bio,
  city,
  profile_visible,
  created_at,
  updated_at
) on table public.profiles to authenticated;

grant update (display_name, bio, city) on table public.profiles to authenticated;

-- service_role es server-only y conserva el CRUD que usan bootstrap/update.
grant select, insert, update, delete on table public.profiles to service_role;

-- RLS debe seguir existiendo; si falta, se aborta la transacción.
do $$
begin
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'profiles' and cmd = 'SELECT'
  ) then
    raise exception 'REPAIR: falta policy SELECT en public.profiles';
  end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'profiles' and cmd = 'UPDATE'
  ) then
    raise exception 'REPAIR: falta policy UPDATE en public.profiles';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. P0-2 — safety_report target validation
--    Misma firma y mismo retorno jsonb. La validación ocurre antes del insert.
--    reporter se deriva SIEMPRE de auth.uid().
-- ---------------------------------------------------------------------------
create or replace function public.safety_report(
  p_target_type text,
  p_target_id uuid,
  p_category text,
  p_details text,
  p_client_mutation_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor       uuid := auth.uid();
  v_categories  text[];
  v_row         public.reports%rowtype;
  v_details     text := left(btrim(coalesce(p_details, '')), 2000);
  v_target_user uuid;
begin
  if v_actor is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_target_type is null or p_target_type not in ('profile','opin','comment','message') then
    raise exception 'INVALID_INPUT: target_type';
  end if;

  if p_target_id is null then
    raise exception 'INVALID_INPUT: target_id';
  end if;

  select report_categories into v_categories
    from public.product_rules where is_active;

  if v_categories is null or not (p_category = any (v_categories)) then
    raise exception 'INVALID_INPUT: categoria no declarada en product_rules';
  end if;

  if p_client_mutation_id is null or char_length(btrim(p_client_mutation_id)) between 0 and 7 then
    raise exception 'INVALID_INPUT: client_mutation_id';
  end if;

  -- Target validation: tipo, existencia y visibilidad mínima.
  if p_target_type = 'profile' then
    if p_target_id = v_actor then
      raise exception 'INVALID_INPUT: no puedes denunciarte a ti mismo';
    end if;
    if not exists (
      select 1
        from public.profiles p
       where p.id = p_target_id
         and coalesce(p.profile_visible, false)
         and not coalesce(p.access_restricted, false)
    ) then
      raise exception 'INVALID_INPUT: target profile not found or not visible';
    end if;

  elsif p_target_type = 'opin' then
    if not exists (
      select 1
        from public.opin_posts p
       where p.id = p_target_id
         and p.deleted_at is null
         and coalesce(p.status, '') not in ('deleted','hidden')
    ) then
      raise exception 'INVALID_INPUT: target opin not found or not visible';
    end if;

  elsif p_target_type = 'comment' then
    if not exists (
      select 1
        from public.opin_comments c
       where c.id = p_target_id
         and c.deleted_at is null
         and coalesce(c.status, '') not in ('deleted','hidden')
    ) then
      raise exception 'INVALID_INPUT: target comment not found or not visible';
    end if;

  elsif p_target_type = 'message' then
    if not exists (
      select 1
        from public.messages m
        join public.rooms r on r.id = m.room_id
       where m.id = p_target_id
         and m.deleted_at is null
         and coalesce(r.is_active, false)
         and coalesce(r.is_public, false)
    ) and not exists (
      select 1
        from public.private_messages pm
       where pm.id = p_target_id
         and pm.deleted_at is null
         and (
           pm.sender_id = v_actor
           or exists (
             select 1
               from public.conversation_members cm
              where cm.conversation_id = pm.conversation_id
                and cm.user_id = v_actor
                and cm.left_at is null
           )
         )
    ) then
      raise exception 'INVALID_INPUT: target message not found or not visible';
    end if;
  end if;

  v_target_user := case when p_target_type = 'profile' then p_target_id else null end;

  insert into public.reports (
    reporter_id, target_type, target_id, target_user_id,
    category, details, client_mutation_id
  ) values (
    v_actor, p_target_type, p_target_id, v_target_user,
    p_category, v_details, btrim(p_client_mutation_id)
  )
  on conflict (reporter_id, client_mutation_id)
    where client_mutation_id is not null
  do update set
    target_type  = excluded.target_type,
    target_id    = excluded.target_id,
    target_user_id = excluded.target_user_id,
    category     = excluded.category,
    details      = excluded.details
  returning * into v_row;

  return jsonb_build_object(
    'id',        v_row.id,
    'createdAt', v_row.created_at,
    'status',    public.safety_report_status(v_row.status)
  );
end;
$$;

revoke all on function public.safety_report(text, uuid, text, text, text) from public, anon;
grant execute on function public.safety_report(text, uuid, text, text, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. Verifier fail-closed (misma transacción)
--    Si algo quedó abierto, aborta y no se aplica ningún repair.
-- ---------------------------------------------------------------------------
do $$
declare
  v_def text;
begin
  -- profile privileges
  if has_table_privilege('authenticated', 'public.profiles', 'SELECT') then
    raise exception 'VERIFY: authenticated conserva SELECT de tabla en profiles';
  end if;
  if has_any_column_privilege('authenticated', 'public.profiles', 'SELECT') = false then
    raise exception 'VERIFY: authenticated no tiene ninguna columna SELECT';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'email', 'SELECT') then
    raise exception 'VERIFY: authenticated conserva SELECT(email)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'is_guest', 'SELECT') then
    raise exception 'VERIFY: authenticated conserva SELECT(is_guest)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'SELECT') then
    raise exception 'VERIFY: authenticated conserva SELECT(access_restricted)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'community_policy_version', 'SELECT') then
    raise exception 'VERIFY: authenticated conserva SELECT(community_policy_version)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'display_name', 'SELECT') then
    raise exception 'VERIFY: falta SELECT(display_name)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'bio', 'SELECT') then
    raise exception 'VERIFY: falta SELECT(bio)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'city', 'SELECT') then
    raise exception 'VERIFY: falta SELECT(city)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE') then
    raise exception 'VERIFY: falta UPDATE(display_name)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'bio', 'UPDATE') then
    raise exception 'VERIFY: falta UPDATE(bio)';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'city', 'UPDATE') then
    raise exception 'VERIFY: falta UPDATE(city)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'email', 'UPDATE') then
    raise exception 'VERIFY: authenticated conserva UPDATE(email)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'UPDATE') then
    raise exception 'VERIFY: authenticated conserva UPDATE(access_restricted)';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'is_guest', 'UPDATE') then
    raise exception 'VERIFY: authenticated conserva UPDATE(is_guest)';
  end if;
  if has_any_column_privilege('anon', 'public.profiles', 'SELECT') then
    raise exception 'VERIFY: anon conserva algún SELECT en profiles';
  end if;
  if not (select relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relname = 'profiles') then
    raise exception 'VERIFY: RLS deshabilitado en profiles';
  end if;

  -- report privileges
  if has_table_privilege('authenticated', 'public.reports', 'INSERT') then
    raise exception 'VERIFY: authenticated conserva INSERT directo en reports';
  end if;
  if has_table_privilege('authenticated', 'public.reports', 'UPDATE') then
    raise exception 'VERIFY: authenticated conserva UPDATE directo en reports';
  end if;
  if has_table_privilege('authenticated', 'public.reports', 'DELETE') then
    raise exception 'VERIFY: authenticated conserva DELETE directo en reports';
  end if;
  if has_table_privilege('anon', 'public.reports', 'INSERT') then
    raise exception 'VERIFY: anon conserva INSERT directo en reports';
  end if;

  -- safety_report validation definition
  v_def := pg_get_functiondef('public.safety_report(text,uuid,text,text,text)'::regprocedure);
  if position('target profile not found or not visible' in v_def) = 0 then
    raise exception 'VERIFY: safety_report no valida profile target';
  end if;
  if position('target opin not found or not visible' in v_def) = 0 then
    raise exception 'VERIFY: safety_report no valida opin target';
  end if;
  if position('target comment not found or not visible' in v_def) = 0 then
    raise exception 'VERIFY: safety_report no valida comment target';
  end if;
  if position('target message not found or not visible' in v_def) = 0 then
    raise exception 'VERIFY: safety_report no valida message target';
  end if;
  if has_function_privilege('anon', 'public.safety_report(text,uuid,text,text,text)', 'EXECUTE') then
    raise exception 'VERIFY: anon conserva EXECUTE de safety_report';
  end if;
  if not has_function_privilege('authenticated', 'public.safety_report(text,uuid,text,text,text)', 'EXECUTE') then
    raise exception 'VERIFY: falta EXECUTE de safety_report para authenticated';
  end if;
end $$;

commit;

notify pgrst, 'reload schema';

-- ============================================================================
-- Postcondición esperada (correr el runner después de este script):
--   PROFILE_AUTHENTICATED_PRIVATE_READ_DENIED = PASS
--   PROFILE_AUTHENTICATED_INTERNAL_READ_DENIED = PASS
--   PROFILE_RLS_READ_OWN_ALLOWED_HTTP = 200
--   PROFILE_RLS_READ_PUBLIC_ALLOWED_HTTP = 200
--   PROFILE_RLS_UPDATE_OWN_ALLOW = 200
--   PROFILE_UPDATE_FOREIGN_DENIED = PASS
--   REPORT_NONEXISTENT_TARGET_DENIED = PASS
--   REPORT_VALID_TARGET = PASS
--   REPORT_SELF_DENIED = PASS
-- ============================================================================
