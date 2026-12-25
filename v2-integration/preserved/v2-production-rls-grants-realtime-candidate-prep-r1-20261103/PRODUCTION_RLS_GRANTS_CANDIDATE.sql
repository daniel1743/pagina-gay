-- ============================================================================
-- CHACTIVO V2 — PRODUCTION RLS / GRANTS CANDIDATE
-- GATE: V2_PRODUCTION_RLS_GRANTS_REALTIME_CANDIDATE_PREP_R1
-- STEP: P04 (después de P01–P03; antes de P05 Realtime)
-- MODE: CANDIDATE_SQL_ONLY — NO EJECUTADO — NO PRODUCTION CONTACT
--
-- QUÉ HACE
--   1. Crea las policies de `profiles`, `rooms` y `messages` que hoy no
--      tienen candidato canónico de Production.
--   2. Cierra grants de `rooms` y `messages` a anon/PUBLIC y deja sólo
--      SELECT (rooms) y SELECT+INSERT (messages) para authenticated.
--   3. NO toca los grants de `profiles`: los posee PPS-01
--      (PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql).
--   4. NO toca `blocks`, `reports`, onboarding, `profile_privacy`,
--      `product_rules`, `platform_settings` ni Photo P1: sus policies/grants
--      ya viven en ART02, ART05, ART06, ART01 y PHOTO-01. Sólo los verifica.
--   5. NO toca Storage: la policy `profile_original_owner_insert` es de
--      PHOTO-01 y su dueño es SCOTTX. Sólo se comprueba que existe.
--
-- EVIDENCIA
--   - messages SELECT/INSERT: QA foundation APPLY SQL
--     preserved/qa-chat-opin-migration-foundation-r1-20261031/
--     QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql
--   - profiles/rooms: R4 design + QA differential esperado
--     preserved/agent2-stage2-qa-minimal-p0-sql-R4-20261027/
--     P0_MINIMAL_SCHEMA_R4_DESIGN_ONLY.sql
--     preserved/p0-qa-differential-r1/tools/EXPECTED_OBJECTS.json
--   - rooms.is_public: migración canónica 202608270004 + M01 (P01D).
--     La policy de QA usaba sólo `is_active` porque `is_public` no existía
--     en ese momento. En Production, después de M01, se restaura el
--     predicado canónico `is_active AND is_public`; el adaptador de QA ya
--     filtraba por `is_public`, así que el comportamiento visible no cambia
--     y la superficie directa queda más cerrada.
--   - messages.legacy_message_id: M02 NO la crea en Production. La policy de
--     QA la referencia porque QA la tenía de un esquema anterior. El guard
--     se aplica condicionalmente: si la columna existe, se exige NULL; si no
--     existe, se omite porque no hay columna que pueda portar procedencia.
--
-- PRECONDICIONES (si falta cualquiera, ABORTA sin cambios)
--   P01A  profiles con privilegios por columna aplicados
--   P01D  rooms.is_public
--   P01E  messages.legacy_source / historical_author
--   P02A  Photo P1 (tablas, platform_settings, storage policy)
--   P03A  product_rules + app_get_rules()
--   P03B  blocks + reports + safety RPC
--   P03D  onboarding + is_eligible()
--   P03E  profile_privacy + person_card()
--   P03F  reports target-aware
--   P03G  trigger de alta
--
-- FAIL-CLOSED
--   - Si existe una policy SELECT/INSERT/UPDATE adicional en profiles,
--     rooms o messages, ABORTA: una policy permisiva extra se OR-ea con las
--     nuevas y no se puede garantizar el cierre.
--   - Si PPS-01 no se aplicó (profiles conserva SELECT de tabla o anon
--     conserva cualquier SELECT de columna), ABORTA.
--   - Si falta cualquier objeto referenciado, ABORTA.
--   - Todo ocurre en una transacción: cualquier excepción revierte el paso.
--
-- NO CONTIENE: fixtures, datos sintéticos, referencias a QA, secretos,
--              Storage DDL, cambios de schema, cambios de datos.
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 0. PRECONDICIONES — sólo lectura de catálogo; aborta antes de escribir
-- ----------------------------------------------------------------------------
do $$
declare
  v_names text;
begin
  -- 0.1 Objetos obligatorios -------------------------------------------------
  if to_regclass('public.profiles') is null then
    raise exception 'P04_ABORT[missing public.profiles]';
  end if;
  if to_regclass('public.rooms') is null then
    raise exception 'P04_ABORT[missing public.rooms]';
  end if;
  if to_regclass('public.messages') is null then
    raise exception 'P04_ABORT[missing public.messages]';
  end if;
  if to_regclass('public.blocks') is null then
    raise exception 'P04_ABORT[missing public.blocks; P03B not applied]';
  end if;
  if to_regclass('public.reports') is null then
    raise exception 'P04_ABORT[missing public.reports; P03B not applied]';
  end if;
  if to_regclass('public.onboarding_completions') is null then
    raise exception 'P04_ABORT[missing public.onboarding_completions; P03D not applied]';
  end if;
  if to_regclass('public.onboarding_policy_receipts') is null then
    raise exception 'P04_ABORT[missing public.onboarding_policy_receipts; P03D not applied]';
  end if;
  if to_regclass('public.profile_privacy') is null then
    raise exception 'P04_ABORT[missing public.profile_privacy; P03E not applied]';
  end if;
  if to_regclass('public.product_rules') is null then
    raise exception 'P04_ABORT[missing public.product_rules; P03A not applied]';
  end if;
  if to_regclass('public.platform_settings') is null then
    raise exception 'P04_ABORT[missing public.platform_settings; P02A not applied]';
  end if;
  if to_regclass('public.profile_photo_versions') is null then
    raise exception 'P04_ABORT[missing public.profile_photo_versions; P02A not applied]';
  end if;
  if to_regclass('public.photo_reveal_requests') is null then
    raise exception 'P04_ABORT[missing public.photo_reveal_requests; P02A not applied]';
  end if;
  if to_regclass('public.photo_reveal_events') is null then
    raise exception 'P04_ABORT[missing public.photo_reveal_events; P02A not applied]';
  end if;

  -- 0.2 Columnas obligatorias ------------------------------------------------
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'profiles'
       and column_name in ('id', 'profile_visible')
     group by table_name having count(*) = 2
  ) then
    raise exception 'P04_ABORT[profiles columns id/profile_visible missing]';
  end if;
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'rooms'
       and column_name in ('id', 'is_active', 'is_public')
     group by table_name having count(*) = 3
  ) then
    raise exception 'P04_ABORT[rooms columns id/is_active/is_public missing; P01D not applied]';
  end if;
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'messages'
       and column_name in ('room_id', 'author_id', 'content', 'message_type',
                           'media_bucket', 'deleted_at', 'legacy_source',
                           'historical_author')
     group by table_name having count(*) = 8
  ) then
    raise exception 'P04_ABORT[messages columns for certified policy missing; P01E not applied]';
  end if;
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'blocks'
       and column_name = 'blocker_id'
  ) then
    raise exception 'P04_ABORT[blocks.blocker_id missing]';
  end if;
  if not exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'reports'
       and column_name = 'reporter_id'
  ) then
    raise exception 'P04_ABORT[reports.reporter_id missing]';
  end if;

  -- 0.3 PPS-01 aplicado ------------------------------------------------------
  if has_table_privilege('authenticated', 'public.profiles', 'SELECT') then
    raise exception 'P04_ABORT[PPS-01 not applied: authenticated retains table-level SELECT on profiles]';
  end if;
  if has_any_column_privilege('anon', 'public.profiles', 'SELECT') then
    raise exception 'P04_ABORT[PPS-01 not applied: anon retains any SELECT on profiles]';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'display_name', 'SELECT') then
    raise exception 'P04_ABORT[PPS-01 not applied: authenticated lacks SELECT(display_name)]';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'display_name', 'UPDATE') then
    raise exception 'P04_ABORT[PPS-01 not applied: authenticated lacks UPDATE(display_name)]';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'email', 'SELECT') then
    raise exception 'P04_ABORT[PPS-01 not applied: authenticated can SELECT profiles.email]';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'access_restricted', 'SELECT') then
    raise exception 'P04_ABORT[PPS-01 not applied: authenticated can SELECT profiles.access_restricted]';
  end if;

  -- 0.4 Funciones obligatorias y sus grants ----------------------------------
  if to_regprocedure('public.is_eligible(uuid)') is null then
    raise exception 'P04_ABORT[missing public.is_eligible(uuid); P03D not applied]';
  end if;
  if not has_function_privilege('authenticated', 'public.is_eligible(uuid)', 'EXECUTE') then
    raise exception 'P04_ABORT[is_eligible not executable by authenticated]';
  end if;
  if has_function_privilege('anon', 'public.is_eligible(uuid)', 'EXECUTE') then
    raise exception 'P04_ABORT[is_eligible executable by anon]';
  end if;
  if to_regprocedure('public.app_get_rules()') is null then
    raise exception 'P04_ABORT[missing public.app_get_rules(); P03A not applied]';
  end if;
  if not has_function_privilege('authenticated', 'public.app_get_rules()', 'EXECUTE') then
    raise exception 'P04_ABORT[app_get_rules not executable by authenticated]';
  end if;
  if to_regprocedure('public.person_card(uuid)') is null then
    raise exception 'P04_ABORT[missing public.person_card(uuid); P03E not applied]';
  end if;
  if not has_function_privilege('authenticated', 'public.person_card(uuid)', 'EXECUTE') then
    raise exception 'P04_ABORT[person_card not executable by authenticated]';
  end if;
  if to_regprocedure('public.safety_block(uuid,text)') is null then
    raise exception 'P04_ABORT[missing public.safety_block(uuid,text); P03B not applied]';
  end if;
  if not has_function_privilege('authenticated', 'public.safety_block(uuid,text)', 'EXECUTE') then
    raise exception 'P04_ABORT[safety_block not executable by authenticated]';
  end if;
  if to_regprocedure('public.safety_report(text,uuid,text,text,text)') is null then
    raise exception 'P04_ABORT[missing public.safety_report(...); P03B not applied]';
  end if;
  if not has_function_privilege('authenticated', 'public.safety_report(text,uuid,text,text,text)', 'EXECUTE') then
    raise exception 'P04_ABORT[safety_report not executable by authenticated]';
  end if;
  if to_regprocedure('public.safety_report_status(text)') is null then
    raise exception 'P04_ABORT[missing public.safety_report_status(text); P03B not applied]';
  end if;
  if has_function_privilege('authenticated', 'public.safety_report_status(text)', 'EXECUTE') then
    raise exception 'P04_ABORT[safety_report_status executable by authenticated; must be service_role only]';
  end if;
  if to_regprocedure('public.photo_set_derivative(uuid,text,integer)') is null then
    raise exception 'P04_ABORT[missing public.photo_set_derivative(...); P02A not applied]';
  end if;
  if has_function_privilege('authenticated', 'public.photo_set_derivative(uuid,text,integer)', 'EXECUTE') then
    raise exception 'P04_ABORT[photo_set_derivative executable by authenticated; must be service_role only]';
  end if;
  if not has_function_privilege('service_role', 'public.photo_set_derivative(uuid,text,integer)', 'EXECUTE') then
    raise exception 'P04_ABORT[photo_set_derivative not executable by service_role]';
  end if;

  -- 0.5 RLS y policies de objetos referenciados ------------------------------
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'blocks' and c.relrowsecurity
  ) then
    raise exception 'P04_ABORT[RLS not enabled on blocks; P03B not applied]';
  end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'blocks'
       and policyname = 'blocks_select_own' and cmd = 'r'
       and 'authenticated' = any (roles)
  ) then
    raise exception 'P04_ABORT[blocks_select_own missing/not authenticated; P03B not applied]';
  end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'reports' and c.relrowsecurity
  ) then
    raise exception 'P04_ABORT[RLS not enabled on reports; P03B not applied]';
  end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'reports'
       and policyname = 'reports_select_own' and cmd = 'r'
       and 'authenticated' = any (roles)
  ) then
    raise exception 'P04_ABORT[reports_select_own missing/not authenticated; P03B not applied]';
  end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'onboarding_completions' and c.relrowsecurity
  ) then
    raise exception 'P04_ABORT[RLS not enabled on onboarding_completions; P03D not applied]';
  end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'onboarding_completions'
       and policyname = 'onboarding_completions_own_read' and cmd = 'r'
       and 'authenticated' = any (roles)
  ) then
    raise exception 'P04_ABORT[onboarding_completions_own_read missing; P03D not applied]';
  end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'onboarding_policy_receipts' and c.relrowsecurity
  ) then
    raise exception 'P04_ABORT[RLS not enabled on onboarding_policy_receipts; P03D not applied]';
  end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'profile_privacy' and c.relrowsecurity
  ) then
    raise exception 'P04_ABORT[RLS not enabled on profile_privacy; P03E not applied]';
  end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'profile_privacy'
       and policyname = 'profile_privacy_own_read' and cmd = 'r'
       and 'authenticated' = any (roles)
  ) then
    raise exception 'P04_ABORT[profile_privacy_own_read missing; P03E not applied]';
  end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'product_rules' and c.relrowsecurity
  ) then
    raise exception 'P04_ABORT[RLS not enabled on product_rules; P03A not applied]';
  end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'platform_settings' and c.relrowsecurity
  ) then
    raise exception 'P04_ABORT[RLS not enabled on platform_settings; P02A not applied]';
  end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'profile_photo_versions' and c.relrowsecurity
  ) then
    raise exception 'P04_ABORT[RLS not enabled on profile_photo_versions; P02A not applied]';
  end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'photo_reveal_requests' and c.relrowsecurity
  ) then
    raise exception 'P04_ABORT[RLS not enabled on photo_reveal_requests; P02A not applied]';
  end if;
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'photo_reveal_events' and c.relrowsecurity
  ) then
    raise exception 'P04_ABORT[RLS not enabled on photo_reveal_events; P02A not applied]';
  end if;

  -- 0.6 Grants de objetos referenciados -------------------------------------
  if has_table_privilege('anon', 'public.blocks', 'SELECT') then
    raise exception 'P04_ABORT[anon can SELECT blocks]';
  end if;
  if has_table_privilege('anon', 'public.reports', 'SELECT') then
    raise exception 'P04_ABORT[anon can SELECT reports]';
  end if;
  if has_table_privilege('anon', 'public.onboarding_completions', 'SELECT') then
    raise exception 'P04_ABORT[anon can SELECT onboarding_completions]';
  end if;
  if has_table_privilege('authenticated', 'public.onboarding_policy_receipts', 'SELECT') then
    raise exception 'P04_ABORT[authenticated can SELECT onboarding_policy_receipts]';
  end if;
  if has_table_privilege('authenticated', 'public.profile_privacy', 'SELECT') then
    raise exception 'P04_ABORT[authenticated can SELECT profile_privacy directly]';
  end if;
  if has_table_privilege('authenticated', 'public.product_rules', 'SELECT') then
    raise exception 'P04_ABORT[authenticated can SELECT product_rules directly]';
  end if;
  if has_table_privilege('authenticated', 'public.platform_settings', 'SELECT') then
    raise exception 'P04_ABORT[authenticated can SELECT platform_settings directly]';
  end if;
  if has_table_privilege('authenticated', 'public.profile_photo_versions', 'SELECT') then
    raise exception 'P04_ABORT[authenticated can SELECT profile_photo_versions directly]';
  end if;
  if has_table_privilege('authenticated', 'public.photo_reveal_requests', 'SELECT') then
    raise exception 'P04_ABORT[authenticated can SELECT photo_reveal_requests directly]';
  end if;
  if has_table_privilege('authenticated', 'public.photo_reveal_events', 'SELECT') then
    raise exception 'P04_ABORT[authenticated can SELECT photo_reveal_events directly]';
  end if;

  -- 0.7 Storage policy de Photo P1 (SCOTTX-owned; sólo se comprueba) --------
  if not exists (
    select 1 from pg_policies
     where schemaname = 'storage' and tablename = 'objects'
       and policyname = 'profile_original_owner_insert'
  ) then
    raise exception 'P04_ABORT[storage policy profile_original_owner_insert missing; P02A not applied]';
  end if;

  -- 0.8 Ambigüedad / policies extra en profiles -----------------------------
  if exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'profiles'
       and policyname = 'profiles_select_visible'
  ) then
    raise exception 'P04_ABORT[profiles_select_visible exists; policy-name drift requires manual review]';
  end if;
  select string_agg(policyname, ', ' order by policyname) into v_names
    from pg_policies
   where schemaname = 'public' and tablename = 'profiles'
     and cmd in ('r', '*') and policyname <> 'profiles_select_self_or_visible';
  if v_names is not null then
    raise exception 'P04_ABORT[profiles unexpected SELECT/ALL policies: %]', v_names;
  end if;
  select string_agg(policyname, ', ' order by policyname) into v_names
    from pg_policies
   where schemaname = 'public' and tablename = 'profiles'
     and cmd in ('w', '*') and policyname <> 'profiles_update_self';
  if v_names is not null then
    raise exception 'P04_ABORT[profiles unexpected UPDATE/ALL policies: %]', v_names;
  end if;

  -- 0.9 Ambigüedad / policies extra en rooms --------------------------------
  select string_agg(policyname, ', ' order by policyname) into v_names
    from pg_policies
   where schemaname = 'public' and tablename = 'rooms'
     and cmd in ('r', '*') and policyname <> 'rooms_select_active';
  if v_names is not null then
    raise exception 'P04_ABORT[rooms unexpected SELECT/ALL policies: %]', v_names;
  end if;

  -- 0.10 Ambigüedad / policies extra en messages ----------------------------
  select string_agg(policyname, ', ' order by policyname) into v_names
    from pg_policies
   where schemaname = 'public' and tablename = 'messages'
     and cmd in ('r', '*') and policyname <> 'messages_select_public';
  if v_names is not null then
    raise exception 'P04_ABORT[messages unexpected SELECT/ALL policies: %]', v_names;
  end if;
  select string_agg(policyname, ', ' order by policyname) into v_names
    from pg_policies
   where schemaname = 'public' and tablename = 'messages'
     and cmd in ('a', '*') and policyname <> 'messages_insert_author';
  if v_names is not null then
    raise exception 'P04_ABORT[messages unexpected INSERT/ALL policies: %]', v_names;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 1. RLS habilitado en los objetos propios del paso (idempotente)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.rooms    enable row level security;
alter table public.messages enable row level security;

-- ----------------------------------------------------------------------------
-- 2. Profiles — policies certificadas por comportamiento en QA
--    PPS-01 ya fijó los grants por columna. Aquí sólo se crean las policies.
--    Nombre elegido: profiles_select_self_or_visible (R4 / QA differential).
-- ----------------------------------------------------------------------------
drop policy if exists profiles_select_self_or_visible on public.profiles;
create policy profiles_select_self_or_visible on public.profiles
  for select to authenticated
  using (id = auth.uid() or profile_visible = true);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ----------------------------------------------------------------------------
-- 3. Rooms — SELECT authenticated, predicado canónico tras M01
-- ----------------------------------------------------------------------------
drop policy if exists rooms_select_active on public.rooms;
create policy rooms_select_active on public.rooms
  for select to authenticated
  using (is_active = true and is_public = true);

-- ----------------------------------------------------------------------------
-- 4. Messages — SELECT/INSERT certificados por QA foundation
--    Sin UPDATE/DELETE: el soft delete es de aplicación y no se concede.
-- ----------------------------------------------------------------------------
drop policy if exists messages_select_public on public.messages;
create policy messages_select_public on public.messages
  for select to authenticated
  using (
    deleted_at is null
    and exists (
      select 1 from public.rooms r
       where r.id = messages.room_id
         and r.is_active = true
         and r.is_public = true
    )
  );

do $$
declare
  v_legacy_guard text := '';
begin
  if exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'messages'
       and column_name = 'legacy_message_id'
  ) then
    v_legacy_guard := ' and legacy_message_id is null';
  end if;

  execute 'drop policy if exists messages_insert_author on public.messages';
  execute format($fmt$
    create policy messages_insert_author on public.messages
      for insert to authenticated
      with check (
        author_id = auth.uid()
        and legacy_source is null
        and historical_author is null
        %s
        and public.is_eligible(auth.uid())
        and (message_type <> 'image' or media_bucket = 'chat-public')
        and exists (
          select 1 from public.rooms r
           where r.id = messages.room_id
             and r.is_active = true
             and r.is_public = true
        )
      )
  $fmt$, v_legacy_guard);
end $$;

-- ----------------------------------------------------------------------------
-- 5. Grants fail-closed — rooms y messages
--    Revoca tabla y columna de PUBLIC/anon/authenticated y vuelve a conceder
--    sólo lo certificado. No toca profiles (PPS-01) ni service_role.
-- ----------------------------------------------------------------------------
revoke all privileges on table public.rooms    from public, anon, authenticated;
revoke all privileges on table public.messages from public, anon, authenticated;

do $$
declare
  r record;
begin
  for r in
    select table_name, column_name
      from information_schema.columns
     where table_schema = 'public'
       and table_name in ('rooms', 'messages')
  loop
    execute format(
      'revoke all privileges (%I) on table public.%I from public, anon, authenticated',
      r.column_name, r.table_name
    );
  end loop;
end $$;

grant select on table public.rooms to authenticated;
grant select, insert on table public.messages to authenticated;

-- ----------------------------------------------------------------------------
-- 6. POSTFLIGHT — si algo no quedó como el contrato, revierte todo
-- ----------------------------------------------------------------------------
do $$
declare
  v_count integer;
begin
  -- Profiles
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'profiles' and c.relrowsecurity
  ) then raise exception 'P04_POST_ABORT[profiles RLS disabled]'; end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'profiles'
       and policyname = 'profiles_select_self_or_visible' and cmd = 'r'
       and 'authenticated' = any (roles)
       and lower(coalesce(qual, '')) like '%profile_visible%'
       and lower(coalesce(qual, '')) like '%auth.uid%'
  ) then raise exception 'P04_POST_ABORT[profiles select policy mismatch]'; end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'profiles'
       and policyname = 'profiles_update_self' and cmd = 'w'
       and 'authenticated' = any (roles)
       and lower(coalesce(qual, '')) like '%auth.uid%'
       and lower(coalesce(with_check, '')) like '%auth.uid%'
  ) then raise exception 'P04_POST_ABORT[profiles update policy mismatch]'; end if;
  if has_table_privilege('authenticated', 'public.profiles', 'SELECT') then
    raise exception 'P04_POST_ABORT[profiles table SELECT present]';
  end if;
  if has_any_column_privilege('anon', 'public.profiles', 'SELECT') then
    raise exception 'P04_POST_ABORT[profiles anon SELECT present]';
  end if;

  -- Rooms
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'rooms' and c.relrowsecurity
  ) then raise exception 'P04_POST_ABORT[rooms RLS disabled]'; end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'rooms'
       and policyname = 'rooms_select_active' and cmd = 'r'
       and 'authenticated' = any (roles)
       and lower(coalesce(qual, '')) like '%is_active%'
       and lower(coalesce(qual, '')) like '%is_public%'
  ) then raise exception 'P04_POST_ABORT[rooms select policy mismatch]'; end if;
  if has_table_privilege('anon', 'public.rooms', 'SELECT') then
    raise exception 'P04_POST_ABORT[rooms anon SELECT present]';
  end if;
  if not has_table_privilege('authenticated', 'public.rooms', 'SELECT') then
    raise exception 'P04_POST_ABORT[rooms authenticated SELECT missing]';
  end if;
  if has_table_privilege('authenticated', 'public.rooms', 'INSERT')
     or has_table_privilege('authenticated', 'public.rooms', 'UPDATE')
     or has_table_privilege('authenticated', 'public.rooms', 'DELETE') then
    raise exception 'P04_POST_ABORT[rooms authenticated write privilege present]';
  end if;

  -- Messages
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relname = 'messages' and c.relrowsecurity
  ) then raise exception 'P04_POST_ABORT[messages RLS disabled]'; end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'messages'
       and policyname = 'messages_select_public' and cmd = 'r'
       and 'authenticated' = any (roles)
       and lower(coalesce(qual, '')) like '%deleted_at%'
       and lower(coalesce(qual, '')) like '%is_public%'
  ) then raise exception 'P04_POST_ABORT[messages select policy mismatch]'; end if;
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'messages'
       and policyname = 'messages_insert_author' and cmd = 'a'
       and 'authenticated' = any (roles)
       and lower(coalesce(with_check, '')) like '%author_id%'
       and lower(coalesce(with_check, '')) like '%is_eligible%'
       and lower(coalesce(with_check, '')) like '%legacy_source%'
       and lower(coalesce(with_check, '')) like '%media_bucket%'
  ) then raise exception 'P04_POST_ABORT[messages insert policy mismatch]'; end if;
  if has_table_privilege('anon', 'public.messages', 'SELECT') then
    raise exception 'P04_POST_ABORT[messages anon SELECT present]';
  end if;
  if not has_table_privilege('authenticated', 'public.messages', 'SELECT') then
    raise exception 'P04_POST_ABORT[messages authenticated SELECT missing]';
  end if;
  if not has_table_privilege('authenticated', 'public.messages', 'INSERT') then
    raise exception 'P04_POST_ABORT[messages authenticated INSERT missing]';
  end if;
  if has_table_privilege('authenticated', 'public.messages', 'UPDATE')
     or has_table_privilege('authenticated', 'public.messages', 'DELETE') then
    raise exception 'P04_POST_ABORT[messages authenticated UPDATE/DELETE present]';
  end if;

  -- Extra permissive policies
  select count(*) into v_count from pg_policies
   where schemaname = 'public' and tablename = 'messages'
     and cmd in ('r', '*') and policyname <> 'messages_select_public';
  if v_count <> 0 then raise exception 'P04_POST_ABORT[messages extra SELECT/ALL policies: %]', v_count; end if;
  select count(*) into v_count from pg_policies
   where schemaname = 'public' and tablename = 'messages'
     and cmd in ('a', '*') and policyname <> 'messages_insert_author';
  if v_count <> 0 then raise exception 'P04_POST_ABORT[messages extra INSERT/ALL policies: %]', v_count; end if;
  select count(*) into v_count from pg_policies
   where schemaname = 'public' and tablename = 'rooms'
     and cmd in ('r', '*') and policyname <> 'rooms_select_active';
  if v_count <> 0 then raise exception 'P04_POST_ABORT[rooms extra SELECT/ALL policies: %]', v_count; end if;
  select count(*) into v_count from pg_policies
   where schemaname = 'public' and tablename = 'profiles'
     and cmd in ('r', '*') and policyname <> 'profiles_select_self_or_visible';
  if v_count <> 0 then raise exception 'P04_POST_ABORT[profiles extra SELECT/ALL policies: %]', v_count; end if;
  select count(*) into v_count from pg_policies
   where schemaname = 'public' and tablename = 'profiles'
     and cmd in ('w', '*') and policyname <> 'profiles_update_self';
  if v_count <> 0 then raise exception 'P04_POST_ABORT[profiles extra UPDATE/ALL policies: %]', v_count; end if;
end $$;

commit;

-- ============================================================================
-- FIN — NO EJECUTADO EN ESTE GATE
-- ============================================================================
