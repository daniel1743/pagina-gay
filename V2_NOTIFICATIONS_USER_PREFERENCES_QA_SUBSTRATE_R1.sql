-- =====================================================================
-- CHACTIVO · V2 · NOTIFICACIONES · SUSTRATO public.user_preferences · QA
-- Gate        : V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1
-- ARTIFACT_ID = V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1_7D3B46E1
-- =====================================================================
--
-- PROYECTO    : QA  —  Chactivo V2 QA
-- PROJECT REF : lbabocnkvdxjuddbaarn
-- DESTINO     : QA lbabocnkvdxjuddbaarn   ·   NO PRODUCTION
-- MODO        : SQL_PREP_ONLY  ·  preparado aquí, NO ejecutado por el agente
--
-- QUÉ HACE (una sola sentencia `do`, una sola transacción)
--   Crea public.user_preferences con la definición canónica exacta y su
--   seguridad canónica: RLS, policy own-only, grants y —sólo si la función
--   ya existe— el trigger de updated_at.
--
-- POR QUÉ EXISTE
--   QA no tiene public.user_preferences (QUERY A · 2_PRESENCE = ABSENT).
--   El P0 canónico de notificaciones incluye §6 "Preferencias in-app sobre
--   public.user_preferences" (V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql:20
--   y :767-866, sha256 ba9ed1e0…) y el reconciliador ya lo ejecuta de forma
--   condicional (V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql:841-963,
--   sha256 c71cf466…). Sin la tabla, §6 sale BLOCKED_NO_SUBSTRATE y R6 emite
--   4 FAIL en 9_PREFERENCES. Este archivo resuelve esa ausencia y nada más.
--
-- FUENTE CANÓNICA (no se infiere estructura desde Production)
--   tabla    supabase/migrations/202608270001_identity_profiles.sql:41-47
--   trigger  supabase/migrations/202608270001_identity_profiles.sql:153-156
--   rls      supabase/migrations/202608270004_rls_storage_realtime.sql:126
--   policy   supabase/migrations/202608270004_rls_storage_realtime.sql:188-192
--   grants   supabase/migrations/202608270035_explicit_table_grants.sql:166-167
--   espejo   documentacion_md/07-firebase-supabase-db/
--            SQL_SUPABASE_CONSOLIDADO_ORDENADO_2026.sql:51-57, :807,
--            :869-873, :4510-4511, :163-166
--   Informe  : V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.md
--
-- ---------------------------------------------------------------------
-- UNA SOLA SENTENCIA, A PROPÓSITO
-- ---------------------------------------------------------------------
-- No hay `begin;` / `commit;` y no hay varias sentencias. El SQL Editor de
-- Supabase no garantiza una sesión compartida entre sentencias, así que la
-- atomicidad y las guardas no pueden depender del orden de varias de ellas.
-- Todo el trabajo vive dentro de este bloque `do`: si una guarda falla, la
-- excepción revierte el bloque completo y no queda nada creado.
--
-- ---------------------------------------------------------------------
-- GUARDAS · si alguna falla: EXCEPTION → ROLLBACK → nada se crea
-- ---------------------------------------------------------------------
--   G1  public.profiles existe como tabla
--   G2  public.notifications NO existe
--       Discriminador de destino conocido y medido: QA lo tiene ABSENT,
--       Production lo tiene PRESENT. Pegar esto en Production aborta aquí.
--       No hay detección de project ref en SQL y no se finge que la haya.
--   G3  public.user_preferences NO existe
--       Si existe, NO se modifica ni se «completa»: aborta y muestra su
--       forma para que se verifique con QUERY A (§5/§6).
--   G4  los roles anon y authenticated existen
--   G5  auth.uid() existe (la policy lo referencia en USING y WITH CHECK)
--
-- ---------------------------------------------------------------------
-- LO QUE ESTE ARCHIVO NO HACE
-- ---------------------------------------------------------------------
--   · no crea public.notifications, ni productores, ni funciones de
--     preferencias (eso es §1-§7 del reconciliador, otro paso)
--   · no crea public.set_updated_at(): si no existe, §4 se omite y lo dice
--   · no toca ninguna otra tabla, policy, función ni rol
--   · no lee ni copia datos de Production; no escribe ninguna fila
--   · no rellena filas para los profiles ya presentes — no hace falta:
--     notification_preferences_get() devuelve defaults con revision '0'
--     cuando no hay fila, y notification_preferences_update() inserta con
--     on conflict (user_id)
-- =====================================================================

do $up_substrate$
declare
  v_profiles_oid oid;
  v_notif_oid    oid;
  v_rel_oid      oid;
  v_relkind      text;
  v_cols         text;
  v_missing      text[] := array[]::text[];
  v_rol          text;
  v_pgc          oid;
  v_have_uid     boolean;
  v_have_setts   boolean;
  v_policy_count integer;
  v_acl          text;
  v_trg          boolean := false;
begin
  -- -------------------------------------------------------------------
  -- G1 · ancla de identidad
  -- -------------------------------------------------------------------
  select c.oid into v_profiles_oid
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relname = 'profiles'
     and c.relkind = 'r';

  if v_profiles_oid is null then
    raise exception 'ABORT[UP_SUBSTRATE]: public.profiles no existe como tabla. Este no es el sustrato V2 esperado; nada se ha creado.';
  end if;

  -- -------------------------------------------------------------------
  -- G2 · destino: la ausencia de notifications es la firma de QA
  -- -------------------------------------------------------------------
  select c.oid, c.relkind::text into v_notif_oid, v_relkind
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relname = 'notifications';

  if v_notif_oid is not null then
    raise exception 'ABORT[UP_SUBSTRATE]: ya existe public.notifications (relkind=%). QA la tiene ABSENT y Production PRESENT. Este archivo es exclusivo de QA y debe correr ANTES del reconciliador. Nada se ha creado.', v_relkind;
  end if;

  -- -------------------------------------------------------------------
  -- G3 · la tabla no existe: no se modifica, no se completa
  -- -------------------------------------------------------------------
  select c.oid, c.relkind::text into v_rel_oid, v_relkind
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relname = 'user_preferences';

  if v_rel_oid is not null then
    select string_agg(a.attname || ' ' || format_type(a.atttypid, a.atttypmod), ', ' order by a.attnum)
      into v_cols
      from pg_attribute a
     where a.attrelid = v_rel_oid
       and a.attnum > 0
       and not a.attisdropped;

    raise exception 'ABORT[UP_SUBSTRATE]: ya existe public.user_preferences (relkind=%, %). No se modifica ni se completa. Verificar su forma con V2_NOTIFICATIONS_QA_PREFLIGHT_QUERY_A_R1.sql (§5 y §6). Nada se ha creado.',
      v_relkind, coalesce(v_cols, 'sin columnas legibles');
  end if;

  -- -------------------------------------------------------------------
  -- G4 · roles a los que se concede y de los que se revoca
  -- -------------------------------------------------------------------
  foreach v_rol in array array['anon', 'authenticated'] loop
    if not exists (select 1 from pg_roles where rolname = v_rol) then
      v_missing := v_missing || v_rol;
    end if;
  end loop;

  if cardinality(v_missing) > 0 then
    raise exception 'ABORT[UP_SUBSTRATE]: faltan roles: %. Sin ellos la seguridad canónica no se puede aplicar. Nada se ha creado.',
      array_to_string(v_missing, ', ');
  end if;

  -- -------------------------------------------------------------------
  -- G5 · auth.uid() · la policy own-only lo referencia
  -- -------------------------------------------------------------------
  select exists (
           select 1
             from pg_proc p
             join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'auth'
              and p.proname = 'uid'
              and p.pronargs = 0
         ) into v_have_uid;

  if not v_have_uid then
    raise exception 'ABORT[UP_SUBSTRATE]: auth.uid() no existe. La policy own-only no se puede definir y una tabla sin ella no se crea aquí. Nada se ha creado.';
  end if;

  select oid into v_pgc from pg_namespace where nspname = 'pg_catalog';

  -- ===================================================================
  -- 1. TABLA · definición canónica, carácter por carácter
  --    supabase/migrations/202608270001_identity_profiles.sql:41-47
  -- ===================================================================
  execute $up_ddl$
create table public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  locale text not null default 'es',
  timezone text not null default 'America/Santiago',
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
$up_ddl$;

  select c.oid into v_rel_oid
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relname = 'user_preferences'
     and c.relkind = 'r';

  if v_rel_oid is null then
    raise exception 'ABORT[UP_SUBSTRATE]: la tabla no aparece como tabla tras crearla. Nada se confirma.';
  end if;

  -- ===================================================================
  -- 2. RLS
  --    supabase/migrations/202608270004_rls_storage_realtime.sql:126
  -- ===================================================================
  execute 'alter table public.user_preferences enable row level security';

  -- ===================================================================
  -- 3. POLICY OWN-ONLY
  --    supabase/migrations/202608270004_rls_storage_realtime.sql:188-192
  --    No se incluye `drop policy if exists`: la guarda G3 garantiza que la
  --    tabla es nueva, así que no puede haber una policy con ese nombre. Un
  --    drop aquí sólo ocultaría un estado que la guarda ya prohíbe.
  -- ===================================================================
  execute 'create policy user_preferences_owner on public.user_preferences '
       || 'for all to authenticated '
       || 'using (user_id = auth.uid()) '
       || 'with check (user_id = auth.uid())';

  -- ===================================================================
  -- 4. GRANTS
  --    supabase/migrations/202608270035_explicit_table_grants.sql:166-167
  --    anon: nada. authenticated: SELECT/INSERT/UPDATE/DELETE, acotado por
  --    la policy own-only. No se revoca de PUBLIC porque el canónico no lo
  --    hace y PostgreSQL no concede privilegios de tabla a PUBLIC por defecto.
  -- ===================================================================
  execute 'revoke all on table public.user_preferences from anon, authenticated';
  execute 'grant select, insert, update, delete on table public.user_preferences to authenticated';

  -- ===================================================================
  -- 5. TRIGGER updated_at · SÓLO si public.set_updated_at() ya existe
  --    supabase/migrations/202608270001_identity_profiles.sql:153-156
  --    No se crea la función: está fuera del alcance de este archivo. Si no
  --    existe, se omite el trigger y se informa. Las notificaciones siguen
  --    funcionando: notification_preferences_update() fija updated_at = now().
  -- ===================================================================
  select exists (
           select 1
             from pg_proc p
             join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public'
              and p.proname = 'set_updated_at'
              and p.pronargs = 0
              and p.prorettype = (select t.oid
                                    from pg_type t
                                   where t.typname = 'trigger'
                                     and t.typnamespace = v_pgc)
         ) into v_have_setts;

  if v_have_setts then
    execute 'create trigger user_preferences_set_updated_at '
         || 'before update on public.user_preferences '
         || 'for each row execute function public.set_updated_at()';
    v_trg := true;
  end if;

  -- ===================================================================
  -- 6. POST-ESTADO · la prueba se emite, no se supone
  -- ===================================================================
  select count(*) into v_policy_count
    from pg_policies
   where schemaname = 'public'
     and tablename = 'user_preferences';

  select string_agg(coalesce(r.rolname, 'PUBLIC') || ' {' || x.privs || '}',
                    ' · ' order by coalesce(r.rolname, 'PUBLIC'))
    into v_acl
    from (
      select a.grantee,
             string_agg(a.privilege_type, ',' order by a.privilege_type) as privs
        from pg_class c
        cross join lateral aclexplode(c.relacl) a
       where c.oid = v_rel_oid
         and a.grantee <> c.relowner
       group by a.grantee
    ) x
    left join pg_roles r on r.oid = x.grantee;

  raise notice 'UP_SUBSTRATE · tabla    : public.user_preferences · 5 columnas canónicas';
  raise notice 'UP_SUBSTRATE · rls      : ENABLED';
  raise notice 'UP_SUBSTRATE · policy   : user_preferences_owner · ALL / authenticated / user_id = auth.uid() · policies en la tabla = %', v_policy_count;
  raise notice 'UP_SUBSTRATE · grants   : %', coalesce(v_acl, '(sin ACL explícita fuera del owner)');

  if v_trg then
    raise notice 'UP_SUBSTRATE · trigger  : user_preferences_set_updated_at · public.set_updated_at() ya existía';
  else
    raise notice 'UP_SUBSTRATE · trigger  : OMITIDO · public.set_updated_at() no existe. updated_at lo fija quien escribe; notification_preferences_update() lo fija con now().';
  end if;

  raise notice 'UP_SUBSTRATE · siguiente paso (B): V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql (c71cf466…)';
  raise notice 'UP_SUBSTRATE · siguiente paso (C): V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql (9ebc20b7…)';
  raise notice 'UP_SUBSTRATE · verificación READ_ONLY: V2_NOTIFICATIONS_QA_PREFLIGHT_QUERY_A_R1.sql (§5, §6, 11_VERDICT)';
  raise notice 'UP_SUBSTRATE · NO volver a ejecutar este archivo: la guarda G3 lo abortará al existir la tabla (correcto).';
end
$up_substrate$;
