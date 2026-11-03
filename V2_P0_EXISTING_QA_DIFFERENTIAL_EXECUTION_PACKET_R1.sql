-- ============================================================================
-- V2_P0_EXISTING_QA_DIFFERENTIAL_EXECUTION_PACKET_R1.sql
-- Gate: V2_P0_EXISTING_QA_DIFFERENTIAL_PREFLIGHT_R1
-- Destino único autorizado: QA canónico lbabocnkvdxjuddbaarn  ("Chactivo QA temporal")
-- PROHIBIDO en Production uvggszuvxdrdbaaedqyr y en cualquier otro proyecto.
--
-- QUÉ ES
--   El diferencial que instala SÓLO lo que falta del P0 en el QA canónico.
--   El QA ya tiene las 11 tablas de R4 + notifications + user_preferences; por eso
--   este paquete NO incluye R4 (abortaría con "public.profiles ya existe").
--   Cada artefacto ART01..ART08 se incluye BYTE A BYTE, con su SHA-256 abajo.
--
-- ESTRUCTURA
--   PASO 0    preflight (interlock de destino, entorno, no-Production, compatibilidad)
--   PASO 1-8  ART01..ART08 literales, en el orden canónico de 00_APPLY_ORDER.md
--   PASO 8b   ACL de las dos funciones que sólo existen en el QA (SQL nuevo)
--   PASO 9    postcondiciones
--
-- QUÉ NO HACE
--   * No borra tablas ni datos masivamente: 0 DROP TABLE, 0 DROP SCHEMA,
--     0 DROP COLUMN, 0 TRUNCATE. Los artefactos traen 7 DROP idempotentes
--     (5 `drop policy if exists` + 2 `drop trigger if exists`) que sólo
--     recrean objetos del propio paquete. Los únicos DELETE están dentro de
--     funciones y sobre la fila del propio actor: safety_unblock (ART02:215)
--     y presence_leave (ART04:88,145).
--   * No toca el dominio Notifications (ni funciones, ni grants, ni productores):
--     NOTIFICATIONS_DOMAIN_MUTATIONS = 0. El paquete no escribe en
--     public.notifications. Consecuencia declarada: C-06
--     (EXACTLY_ONE_NOTIFICATION) NO se puede certificar con este paquete solo;
--     el productor sobre private_requests es de un gate propio, y sin él una
--     solicitud emite 0 avisos (nunca 2).
--   * No toca Production.
--
-- ESTADO: ENTREGADO PARA AUDITORÍA. NO EJECUTADO EN NINGÚN ENTORNO.
-- ============================================================================


-- ============================================================================
-- PASO 0 · PREFLIGHT (SQL NUEVO DE ESTE GATE — no ejecutado todavía)
--
-- Tres cerraduras antes de tocar nada:
--   0.1 INTERLOCK HUMANO: exige declarar el ref de destino en la sesión.
--   0.2 ENTORNO: el QA canónico tiene profiles/notifications/onboarding_completions.
--   0.3 NO PRODUCTION (heurística declarada): Production NO tiene el bucket
--       `profile-original`; el QA canónico sí. Se comprueba en storage.buckets.
--   0.4 COMPATIBILIDAD: las columnas que los artefactos ASUMEN de las tablas ya
--       existentes tienen que estar. Si falta una, se aborta: no se improvisa.
-- ============================================================================

-- 0.1 — obligatorio. Si no está, el paquete aborta sin tocar nada.
set p0.confirm_target = 'lbabocnkvdxjuddbaarn';

do $$
declare
  v_fail text[] := '{}';
  v_cols text[];
  v_missing text[];
begin
  -- 0.1 interlock
  if current_setting('p0.confirm_target', true) is distinct from 'lbabocnkvdxjuddbaarn' then
    raise exception 'P0_DIFF_ABORT[interlock]: declara el destino con  set p0.confirm_target = ''lbabocnkvdxjuddbaarn'';';
  end if;

  -- 0.2 entorno
  if to_regclass('public.profiles') is null then v_fail := v_fail || 'falta public.profiles'; end if;
  if to_regclass('public.notifications') is null then v_fail := v_fail || 'falta public.notifications'; end if;
  if to_regclass('public.onboarding_completions') is null then v_fail := v_fail || 'falta public.onboarding_completions'; end if;
  if to_regclass('public.platform_settings') is null then v_fail := v_fail || 'falta public.platform_settings'; end if;
  if to_regclass('public.profile_photo_versions') is null then v_fail := v_fail || 'falta public.profile_photo_versions'; end if;

  -- 0.3 no Production
  if not exists (select 1 from storage.buckets where name = 'profile-original') then
    v_fail := v_fail || 'no existe el bucket profile-original: esto NO parece el QA canónico (Production no lo tiene)';
  end if;

  if array_length(v_fail, 1) > 0 then
    raise exception 'P0_DIFF_ABORT[entorno]: %', array_to_string(v_fail, ' | ');
  end if;

  -- 0.4 compatibilidad de columnas asumidas sobre tablas que YA existen
  v_cols := array['id','username','email','display_name','age','is_guest','profile_visible',
                 'community_policy_accepted_at','community_policy_version','access_restricted',
                 'age_rule_version','created_at','updated_at'];
  select array_agg(c) into v_missing
    from unnest(v_cols) c
   where not exists (select 1 from information_schema.columns
                      where table_schema='public' and table_name='profiles' and column_name=c);
  if v_missing is not null then
    v_fail := v_fail || format('profiles sin columnas: %s', array_to_string(v_missing, ','));
  end if;

  v_cols := array['id','profile_id','version_no','state','original_bucket','original_path',
                 'original_mime','original_bytes','retired_at'];
  select array_agg(c) into v_missing
    from unnest(v_cols) c
   where not exists (select 1 from information_schema.columns
                      where table_schema='public' and table_name='profile_photo_versions' and column_name=c);
  if v_missing is not null then
    v_fail := v_fail || format('profile_photo_versions sin columnas: %s', array_to_string(v_missing, ','));
  end if;

  v_cols := array['user_id','policy_version','photo_version_id','photo_version_no','completed_at'];
  select array_agg(c) into v_missing
    from unnest(v_cols) c
   where not exists (select 1 from information_schema.columns
                      where table_schema='public' and table_name='onboarding_completions' and column_name=c);
  if v_missing is not null then
    v_fail := v_fail || format('onboarding_completions sin columnas: %s', array_to_string(v_missing, ','));
  end if;

  if array_length(v_fail, 1) > 0 then
    raise exception 'P0_DIFF_ABORT[compatibilidad]: %', array_to_string(v_fail, ' | ');
  end if;

  raise notice 'P0_DIFF_PREFLIGHT_OK: destino declarado, entorno verificado, compatibilidad comprobada';
end $$;

-- ============================================================================
-- >>> BEGIN ART01 · APP_RULES  · product_rules + app.getRules
-- >>> archivo canónico: V2_P0_ART01_APP_RULES_R1.sql
-- >>> sha256: 94024d34783da510734661bc9d0ed418716132893318839bd50d7ee67a1700bd
-- >>> copiado literal: este bloque no se ha editado
-- ============================================================================

-- ============================================================================
-- ARTIFACT_ID:        V2-P0-ART-01-APP-RULES
-- DOMAIN:             APP_RULES
-- GATE:               V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1
-- STATUS:             DESIGN_ONLY_NOT_EXECUTED / PRODUCTION_CANDIDATE
-- EJECUCION REMOTA:   PROHIBIDA en este gate
--
-- DEPENDENCIES:       AUTH (rol authenticated) · nada mas
-- OBJECTS_CREATED:    public.product_rules (tabla)
--                     product_rules_one_active (indice unico parcial)
--                     public.app_get_rules() (funcion)
-- OBJECTS_ALTERED:    ninguno
-- OBJECTS_SEEDED:     1 fila activa de product_rules
-- PRODUCTION_COMPATIBILITY:
--                     product_rules NO existe en Production (404 PGRST205).
--                     CREATE IF NOT EXISTS es la ruta real, no una guarda.
-- NOTIFICATIONS_MUTATIONS: 0
-- ROLLBACK_SCOPE:     drop function app_get_rules(); drop table product_rules;
-- POSTRUN_VERIFIER:   V2_P0_VERIFIER_R1_READ_ONLY.sql §01
--
-- DECISIONES DE PRODUCTO APLICADAS (owner, 2026-10-28):
--   revision            = '2026-10-28'   (mapeo de policyVersion=2026-10-28)
--   opinBody            = 1..3000        PRESERVED (CHECK de opin_posts)
--   commentBody         = 1..1000        OWNER CLOSED
--   requestMessageMax   = 500            PRESERVED (left(...,500) vivo)
--   pageLimitMax        = 20             PRESERVED (default de toda RPC)
--   reactions           = like,love,laugh,wow,sad        OWNER CLOSED
--   reportCategories    = 7 IDs estables                 OWNER CLOSED
--   rates               = {}             SIN AUTORIDAD: ver nota final
--
-- NOTA SOBRE `rates` (no se inventa nada):
--   El contrato lo declara `Record<string, {limit:number; windowSeconds:number}>`.
--   La forma de CADA entrada esta fijada por el contrato; el CONJUNTO DE CLAVES
--   no tiene autoridad previa en ninguna fuente (todos los fixtures usan `{}`).
--   Por eso se siembra `{}` —el unico valor con evidencia— y NO se declara
--   PRODUCT_RULES_FULLY_RESOLVED. Mientras `rates` este vacio no hay limite de
--   tasa declarado; el servidor no debe fingir uno.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Tabla de reglas versionada
--    Una fila activa como maximo. `revision` es la llave y el rastro de
--    auditoria: cambiar cualquier valor exige una fila nueva.
-- ---------------------------------------------------------------------------
create table if not exists public.product_rules (
  revision            text primary key
                      check (revision ~ '^[A-Za-z0-9._-]{1,64}$'),
  opin_body_min       integer not null check (opin_body_min >= 1),
  opin_body_max       integer not null check (opin_body_max >= opin_body_min),
  comment_body_min    integer not null check (comment_body_min >= 1),
  comment_body_max    integer not null check (comment_body_max >= comment_body_min),
  request_message_max integer not null check (request_message_max between 0 and 2000),
  page_limit_max      integer not null check (page_limit_max between 1 and 100),
  reactions           text[]  not null check (cardinality(reactions) between 0 and 12),
  report_categories   text[]  not null check (cardinality(report_categories) between 1 and 20),
  rates               jsonb   not null default '{}'::jsonb
                      check (jsonb_typeof(rates) = 'object'),
  is_active           boolean not null default false,
  created_at          timestamptz not null default now()
);

-- Exactamente una fila activa. `is_active` como columna del indice parcial
-- garantiza que no puedan coexistir dos revisiones vigentes.
create unique index if not exists product_rules_one_active
  on public.product_rules (is_active) where is_active;

-- ---------------------------------------------------------------------------
-- 2. Semilla: la revision decidida por el owner.
--    Primero se desactiva cualquier otra, despues se inserta/actualiza esta.
-- ---------------------------------------------------------------------------
update public.product_rules
   set is_active = false
 where is_active and revision <> '2026-10-28';

insert into public.product_rules (
  revision, opin_body_min, opin_body_max,
  comment_body_min, comment_body_max,
  request_message_max, page_limit_max,
  reactions, report_categories, rates, is_active
) values (
  '2026-10-28', 1, 3000,
  1, 1000,
  500, 20,
  array['like','love','laugh','wow','sad'],
  array['harassment','hate','spam','sexual_content','impersonation','underage','other'],
  '{}'::jsonb, true
)
on conflict (revision) do update set
  opin_body_min       = excluded.opin_body_min,
  opin_body_max       = excluded.opin_body_max,
  comment_body_min    = excluded.comment_body_min,
  comment_body_max    = excluded.comment_body_max,
  request_message_max = excluded.request_message_max,
  page_limit_max      = excluded.page_limit_max,
  reactions           = excluded.reactions,
  report_categories   = excluded.report_categories,
  rates               = excluded.rates,
  is_active           = excluded.is_active;

-- ---------------------------------------------------------------------------
-- 3. Proyeccion contractual
--    Devuelve EXACTAMENTE el objeto ProductRules: 8 claves de primer nivel y
--    10 campos implementados (5 escalares + 4 subcampos de opinBody/commentBody
--    + `rates` presente como mapa).
--    Los otros 7 campos del contrato de reglas son PhotoRules y los entrega
--    ART-03 (photo.getRules). 10 + 7 = los 17 campos declarados por el gate.
--    Ningun campo extra, ningun campo de mas.
--    Si no hay fila activa lanza BACKEND_NOT_READY: nunca inventa valores.
-- ---------------------------------------------------------------------------
create or replace function public.app_get_rules()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_rules jsonb;
begin
  select jsonb_build_object(
           'revision',          r.revision,
           'opinBody',          jsonb_build_object('min', r.opin_body_min,
                                                   'max', r.opin_body_max),
           'commentBody',       jsonb_build_object('min', r.comment_body_min,
                                                   'max', r.comment_body_max),
           'requestMessageMax', r.request_message_max,
           'pageLimitMax',      r.page_limit_max,
           'reactions',         to_jsonb(r.reactions),
           'reportCategories',  to_jsonb(r.report_categories),
           'rates',             r.rates
         )
    into v_rules
    from public.product_rules r
   where r.is_active;

  if v_rules is null then
    raise exception 'BACKEND_NOT_READY: no active product_rules row';
  end if;

  return v_rules;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Privilegios fail-closed
--    La tabla no se lee desde el cliente: se lee por la funcion. El barrido
--    revoca el ALL que Supabase concede por defecto a anon/authenticated.
-- ---------------------------------------------------------------------------
alter table public.product_rules enable row level security;

revoke all on table public.product_rules from public, anon, authenticated;
grant all on table public.product_rules to service_role;

revoke all on function public.app_get_rules() from public, anon;
grant execute on function public.app_get_rules() to authenticated, service_role;

commit;

-- ============================================================================
-- POSTRUN (no se ejecuta aqui):
--   select public.app_get_rules();                     -- 9 claves exactas
--   select count(*) from public.product_rules where is_active;  -- 1
--   select jsonb_object_keys(public.app_get_rules());  -- sin claves extra
-- ============================================================================

-- <<< END ART01 <<<

-- ============================================================================
-- >>> BEGIN ART02 · SAFETY     · blocks + reports + safety.*
-- >>> archivo canónico: V2_P0_ART02_SAFETY_R1.sql
-- >>> sha256: a638ff5e8c89ca614bdaa97892a7f88b50b0695e7805fd6224b962ff8dade319
-- >>> copiado literal: este bloque no se ha editado
-- ============================================================================

-- ============================================================================
-- ARTIFACT_ID:        V2-P0-ART-02-SAFETY
-- DOMAIN:             SAFETY
-- GATE:               V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1
-- STATUS:             DESIGN_ONLY_NOT_EXECUTED / PRODUCTION_CANDIDATE
-- EJECUCION REMOTA:   PROHIBIDA en este gate
--
-- DEPENDENCIES:       BASE_R4 (public.profiles) · ART-01 (report_categories)
-- OBJECTS_CREATED:    public.blocks (tabla)            [NO-OP en Production]
--                     public.reports (tabla)           [NO-OP en Production]
--                     blocks_blocked_idx               [NO-OP en Production]
--                     reports_reporter_created_idx
--                     reports_client_mutation_uidx
--                     public.safety_blocked_between(uuid,uuid)
--                     public.safety_block(uuid,text)
--                     public.safety_unblock(uuid,text)
--                     public.safety_report(text,uuid,text,text,text)
--                     2 policies RLS
-- OBJECTS_ALTERED:    public.reports  (+ target_type, + target_id,
--                                      + target_user_id, + client_mutation_id)
-- OBJECTS_DEFERRED:   safety_list_blocked -> ART-06 (necesita person_card)
-- PRODUCTION_COMPATIBILITY:
--   blocks  : EXISTE con exactamente (blocker_id, blocked_id, reason, created_at)
--             y PK (blocker_id, blocked_id). El CREATE IF NOT EXISTS no hace nada
--             y el trigger de foto compila tal cual. Medido por oraculo PostgREST.
--   reports : EXISTE pero con OTRA forma: (id, reporter_id, target_user_id,
--             category, details, status, created_at). No tiene target_type,
--             target_id ni client_mutation_id. Se anaden; ninguna columna viva
--             se renombra ni se elimina.
-- NOTIFICATIONS_MUTATIONS: 0
-- ROLLBACK_SCOPE:     drop functions; drop table blocks, reports;
--                     (en Production: solo drop de las 4 columnas anadidas)
-- POSTRUN_VERIFIER:   V2_P0_VERIFIER_R1_READ_ONLY.sql §02
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 0. Guarda de instalacion sobre `reports` (fail-closed, no silenciosa)
--    `reports` es la unica tabla de este paquete cuya forma viva NO coincide
--    con ningun DDL del repo. En vez de suponer, se comprueba:
--      a) ninguna columna NOT NULL sin default queda fuera de nuestro INSERT;
--      b) no existe el CHECK legacy que exigiria una columna que no rellenamos.
--    Si algo de esto falla, revienta AQUI y no en runtime.
-- ---------------------------------------------------------------------------
do $$
declare
  v_missing text;
  v_check   text;
  fill_cols constant text[] := array[
    'reporter_id','target_type','target_id','target_user_id',
    'category','details','client_mutation_id'
  ];
begin
  if to_regclass('public.reports') is null then
    return;  -- QA vacio: la tabla se crea abajo con la forma canonica.
  end if;

  select string_agg(column_name, ', ')
    into v_missing
    from information_schema.columns
   where table_schema = 'public'
     and table_name   = 'reports'
     and is_nullable  = 'NO'
     and column_default is null
     and is_generated = 'NEVER'
     and column_name <> all (fill_cols)
     and column_name <> 'id'
     and column_name <> 'created_at'
     and column_name <> 'status';

  if v_missing is not null then
    raise exception
      'P0_ABORT[reports]: columnas NOT NULL sin default que este artefacto no rellena: %', v_missing;
  end if;

  select string_agg(pg_get_constraintdef(c.oid), ' | ')
    into v_check
    from pg_constraint c
   where c.conrelid = 'public.reports'::regclass
     and c.contype  = 'c'
     and pg_get_constraintdef(c.oid) ~ '(reported_user_id|message_id|private_message_id|reason)';

  if v_check is not null then
    raise exception
      'P0_ABORT[reports]: CHECK legacy incompatible con el modelo canonico: %', v_check;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1. blocks
--    La forma NO es libre: ART-PHOTO-002 lee blocker_id/blocked_id en un
--    trigger y en dos funciones. Cualquier otro nombre rompe el revelado.
-- ---------------------------------------------------------------------------
create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  reason     text check (reason is null or char_length(reason) <= 240),
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index if not exists blocks_blocked_idx on public.blocks (blocked_id);

-- ---------------------------------------------------------------------------
-- 2. reports
--    Forma canonica (QA). En Production el CREATE no hace nada y las columnas
--    que faltan se anaden abajo, de forma aditiva.
--    `target_user_id` se conserva como ESPEJO legacy: lo escribe la RPC cuando
--    el objetivo es un perfil, para no romper lecturas V1 de la tabla viva.
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id                 uuid primary key default gen_random_uuid(),
  reporter_id        uuid not null references public.profiles(id) on delete cascade,
  target_type        text not null check (target_type in ('profile','opin','comment','message')),
  target_id          uuid not null,
  target_user_id     uuid,
  category           text not null check (char_length(category) between 1 and 40),
  details            text not null default '' check (char_length(details) <= 2000),
  status             text not null default 'received'
                     check (status in ('received','reviewing','closed')),
  client_mutation_id text,
  created_at         timestamptz not null default now()
);

alter table public.reports
  add column if not exists target_type        text,
  add column if not exists target_id          uuid,
  add column if not exists target_user_id     uuid,
  add column if not exists client_mutation_id text;

create index if not exists reports_reporter_created_idx
  on public.reports (reporter_id, created_at desc);

-- Idempotencia por clientMutationId. Parcial: las filas legacy tienen NULL.
create unique index if not exists reports_client_mutation_uidx
  on public.reports (reporter_id, client_mutation_id)
  where client_mutation_id is not null;

-- ---------------------------------------------------------------------------
-- 3. Unica definicion de "hay bloqueo entre A y B"
--    Simetrica por construccion. Ninguna otra funcion repite la condicion.
-- ---------------------------------------------------------------------------
create or replace function public.safety_blocked_between(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.blocks b
     where (b.blocker_id = p_a and b.blocked_id = p_b)
        or (b.blocker_id = p_b and b.blocked_id = p_a)
  );
$$;

-- ---------------------------------------------------------------------------
-- 4. safety.block / safety.unblock
--    Idempotentes por la PK (blocker_id, blocked_id): repetir es exito.
--    No exigen is_eligible: bloquear es una accion PROTECTORA y debe estar
--    disponible tambien a mitad de incorporacion. (Desviacion declarada del
--    diseno previo, que pedia is_eligible; ademas evita una arista inversa
--    SAFETY -> ONBOARDING que no existe en el DAG.)
-- ---------------------------------------------------------------------------
create or replace function public.safety_block(
  p_profile_id uuid,
  p_client_mutation_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_profile_id is null or p_profile_id = v_actor then
    raise exception 'INVALID_INPUT: no puedes bloquearte a ti mismo';
  end if;

  if not exists (select 1 from public.profiles where id = p_profile_id) then
    raise exception 'NOT_FOUND';
  end if;

  insert into public.blocks (blocker_id, blocked_id)
  values (v_actor, p_profile_id)
  on conflict (blocker_id, blocked_id) do nothing;

  return jsonb_build_object('confirmed', true);
end;
$$;

create or replace function public.safety_unblock(
  p_profile_id uuid,
  p_client_mutation_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  delete from public.blocks
   where blocker_id = v_actor
     and blocked_id = p_profile_id;

  return jsonb_build_object('confirmed', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. safety.report
--    Valida la categoria contra la MISMA fila de reglas que el cliente recibio
--    (arista APP_RULES -> SAFETY). No escribe `status`: deja el default de la
--    tabla viva y mapea al leer, para no chocar con un vocabulario desconocido.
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

-- Mapeo tolerante de estado: acepta el vocabulario legacy y el canonico.
-- Una sola definicion; nadie mas traduce `reports.status`.
create or replace function public.safety_report_status(p_status text)
returns text
language sql
immutable
as $$
  select case p_status
           when 'open'      then 'received'
           when 'reviewing' then 'reviewing'
           when 'resolved'  then 'closed'
           when 'dismissed' then 'closed'
           when 'received'  then 'received'
           when 'closed'    then 'closed'
           else 'received'
         end;
$$;

-- ---------------------------------------------------------------------------
-- 6. RLS: lectura propia; toda escritura pasa por RPC (sin INSERT directo).
--    Asi la idempotencia y la validacion de categoria no se pueden saltar.
-- ---------------------------------------------------------------------------
alter table public.blocks  enable row level security;
alter table public.reports enable row level security;

drop policy if exists blocks_select_own on public.blocks;
create policy blocks_select_own on public.blocks
  for select to authenticated
  using (blocker_id = auth.uid());

drop policy if exists reports_select_own on public.reports;
create policy reports_select_own on public.reports
  for select to authenticated
  using (reporter_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 7. Privilegios fail-closed
-- ---------------------------------------------------------------------------
revoke all on table public.blocks  from public, anon, authenticated;
revoke all on table public.reports from public, anon, authenticated;
grant select on table public.blocks  to authenticated;
grant select on table public.reports to authenticated;

revoke all on function public.safety_blocked_between(uuid, uuid)        from public, anon;
revoke all on function public.safety_block(uuid, text)                  from public, anon;
revoke all on function public.safety_unblock(uuid, text)                from public, anon;
revoke all on function public.safety_report(text, uuid, text, text, text) from public, anon;
revoke all on function public.safety_report_status(text)                from public, anon;

grant execute on function public.safety_blocked_between(uuid, uuid)          to authenticated, service_role;
grant execute on function public.safety_block(uuid, text)                    to authenticated, service_role;
grant execute on function public.safety_unblock(uuid, text)                  to authenticated, service_role;
grant execute on function public.safety_report(text, uuid, text, text, text) to authenticated, service_role;
grant execute on function public.safety_report_status(text)                  to service_role;

commit;

-- ============================================================================
-- POSTRUN (no se ejecuta aqui):
--   select public.safety_blocked_between(a,b) es simetrica;
--   select public.safety_report('profile', <id>, 'categoria_falsa', ...) falla;
--   select tgname from pg_trigger where tgrelid='public.blocks'::regclass;
--       -> photo_invalidate_on_block_trg (creado por ART-PHOTO-002, no aqui)
-- ============================================================================

-- <<< END ART02 <<<

-- ============================================================================
-- >>> BEGIN ART03 · PHOTO_RULES· photo.getRules
-- >>> archivo canónico: V2_P0_ART03_PHOTO_RULES_R1.sql
-- >>> sha256: 1c01b85d9e0c11d11fc8fd96b91e7dc686fb0c3160a696d370ef15dedadfd1ca
-- >>> copiado literal: este bloque no se ha editado
-- ============================================================================

-- ============================================================================
-- ARTIFACT_ID:        V2-P0-ART-03-PHOTO-RULES
-- DOMAIN:             PHOTO_PIPELINE (control plane)
-- GATE:               V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1
-- STATUS:             DESIGN_ONLY_NOT_EXECUTED / PRODUCTION_CANDIDATE
-- EJECUCION REMOTA:   PROHIBIDA en este gate
--
-- DEPENDENCIES:       AUTH · BASE_R4 §16 (configuracion de buckets)
-- OBJECTS_CREATED:    public.platform_settings (tabla)     [NO-OP si existe]
--                     public.photo_get_rules() (funcion)
-- OBJECTS_SEEDED:     platform_settings['photo_rules']
-- OBJECTS_ALTERED:    ninguno
-- PRODUCTION_COMPATIBILITY:
--                     platform_settings NO existe en Production (404 PGRST205).
--                     Aqui se crea con la forma de R4 (key, value, updated_at).
-- NOTIFICATIONS_MUTATIONS: 0
-- ROLLBACK_SCOPE:     delete from platform_settings where key='photo_rules';
--                     drop function photo_get_rules();
--                     drop table platform_settings solo si nadie mas la usa.
-- POSTRUN_VERIFIER:   V2_P0_VERIFIER_R1_READ_ONLY.sql §03
--
-- INVARIANTE DURA: los valores de este artefacto son COPIA de la configuracion
-- de buckets de R4 §16. Si el owner cambia el bucket (mutacion de Storage, gate
-- aparte), este bloque debe cambiar a la vez o el pipeline aceptara archivos
-- que Storage rechaza.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Tabla de configuracion (forma R4). No existia en Production.
-- ---------------------------------------------------------------------------
create table if not exists public.platform_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.platform_settings enable row level security;
revoke all on table public.platform_settings from public, anon, authenticated;
grant all  on table public.platform_settings to service_role;

-- ---------------------------------------------------------------------------
-- 2. Semilla de reglas de foto
--    PROCEDENCIA CAMPO A CAMPO:
--      recipeVersion 'blur-v1'   -> photoDerivation.ts:25 (PRESERVED)
--      mimeTypes     jpeg/png/webp -> R4 §16, allowed_mime_types (PRESERVED)
--      maxBytes      10485760    -> R4 §16, file_size_limit (PRESERVED)
--      minWidth      320         -> photoDerivation.ts:29 (PRESERVED)
--      minHeight     320         -> photoDerivation.ts:30 (PRESERVED)
--      maxPixels     40000000    -> photoDerivation.ts:31 (PRESERVED)
--      revision      '2026-10-28'-> mapeo de policyVersion decidida por owner
--    Ningun valor es inventado por este artefacto.
-- ---------------------------------------------------------------------------
insert into public.platform_settings (key, value, updated_at)
values (
  'photo_rules',
  jsonb_build_object(
    'revision',      '2026-10-28',
    'recipeVersion', 'blur-v1',
    'mimeTypes',     jsonb_build_array('image/jpeg','image/png','image/webp'),
    'maxBytes',      10485760,
    'minWidth',      320,
    'minHeight',     320,
    'maxPixels',     40000000
  ),
  now()
)
on conflict (key) do update set
  value      = excluded.value,
  updated_at = now();

-- ---------------------------------------------------------------------------
-- 3. Proyeccion contractual (7 campos, ninguno mas)
-- ---------------------------------------------------------------------------
create or replace function public.photo_get_rules()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_rules jsonb;
begin
  select value into v_rules
    from public.platform_settings
   where key = 'photo_rules';

  if v_rules is null then
    raise exception 'BACKEND_NOT_READY: photo_rules no esta sembrado';
  end if;

  return v_rules;
end;
$$;

revoke all on function public.photo_get_rules() from public, anon;
grant execute on function public.photo_get_rules() to authenticated, service_role;

commit;

-- ============================================================================
-- POSTRUN (no se ejecuta aqui):
--   select public.photo_get_rules();  -- 7 claves exactas
--   select jsonb_object_keys(public.photo_get_rules());
-- ============================================================================

-- <<< END ART03 <<<

-- ============================================================================
-- >>> BEGIN ART04 · PRESENCE   · presence_leases + presence.*
-- >>> archivo canónico: V2_P0_ART04_PRESENCE_R1.sql
-- >>> sha256: d33f8b33dc1dd5786819b425a9cf079a0cd72063f2cc12bc6d6119052fad3c00
-- >>> copiado literal: este bloque no se ha editado
-- ============================================================================

-- ============================================================================
-- ARTIFACT_ID:        V2-P0-ART-04-PRESENCE
-- DOMAIN:             PRESENCE
-- GATE:               V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1
-- STATUS:             DESIGN_ONLY_NOT_EXECUTED / PRODUCTION_CANDIDATE
-- EJECUCION REMOTA:   PROHIBIDA en este gate
--
-- DEPENDENCIES:       BASE_R4 (public.profiles, public.rooms)
-- OBJECTS_CREATED:    public.presence_leases (tabla)
--                     presence_leases_user_idx
--                     presence_leases_room_idx
--                     public.presence_join(text,integer)
--                     public.presence_heartbeat(uuid)
--                     public.presence_leave(uuid)
-- OBJECTS_ALTERED:    ninguno
-- PRODUCTION_COMPATIBILITY:
--                     presence_leases NO existe en Production (404 PGRST205).
--                     Production tiene `room_presence` (legacy V1), que NO se
--                     toca ni se reutiliza: su modelo es de participacion, no
--                     de arriendo temporal, y mezclarlos repetiria el error
--                     que este paquete evita.
-- NOTIFICATIONS_MUTATIONS: 0
-- ROLLBACK_SCOPE:     drop table presence_leases; drop 3 funciones.
-- POSTRUN_VERIFIER:   V2_P0_VERIFIER_R1_READ_ONLY.sql §04
--
-- LIMITE DE AUTORIDAD (vinculo duro, no adorno):
--   `presence_leases` NO autoriza participacion en una sala, NO otorga
--   elegibilidad y NO clasifica a nadie como "disponible para conversar".
--   Es una señal de PRESENCIA para pintar PersonVM.presence. Quien la
--   convierta en permiso rompe el modelo.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Arriendos de presencia
--    Un lease expira solo: si el cliente desaparece, deja de estar online sin
--    que nadie tenga que limpiarlo. `expires_at` es reloj del SERVIDOR.
-- ---------------------------------------------------------------------------
create table if not exists public.presence_leases (
  lease_id    uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  room_id     text not null references public.rooms(id) on delete cascade,
  expires_at  timestamptz not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (expires_at > created_at)
);

create index if not exists presence_leases_user_idx
  on public.presence_leases (user_id, expires_at desc);
create index if not exists presence_leases_room_idx
  on public.presence_leases (room_id, expires_at desc);

-- ---------------------------------------------------------------------------
-- 2. presence.join
-- ---------------------------------------------------------------------------
create or replace function public.presence_join(
  p_room_id text,
  p_ttl_seconds integer default 120
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor  uuid := auth.uid();
  v_ttl    integer := least(greatest(coalesce(p_ttl_seconds, 120), 30), 600);
  v_lease  uuid;
  v_expires timestamptz;
begin
  if v_actor is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if not exists (select 1 from public.rooms r where r.id = p_room_id and r.is_active) then
    raise exception 'NOT_FOUND: room';
  end if;

  insert into public.presence_leases (user_id, room_id, expires_at)
  values (v_actor, p_room_id, now() + make_interval(secs => v_ttl))
  returning lease_id, expires_at into v_lease, v_expires;

  -- Un lease vivo por (usuario, sala): los anteriores se descartan.
  -- Se BORRAN, no se expiran con now(): el CHECK expires_at > created_at
  -- impediria igualar ambas marcas dentro de la misma transaccion.
  delete from public.presence_leases
   where user_id = v_actor
     and room_id = p_room_id
     and lease_id <> v_lease;

  return jsonb_build_object('leaseId', v_lease, 'expiresAt', v_expires);
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. presence.heartbeat
-- ---------------------------------------------------------------------------
create or replace function public.presence_heartbeat(p_lease_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor   uuid := auth.uid();
  v_expires timestamptz;
begin
  if v_actor is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  update public.presence_leases
     set expires_at = now() + interval '120 seconds',
         updated_at = now()
   where lease_id = p_lease_id
     and user_id = v_actor
  returning expires_at into v_expires;

  if v_expires is null then
    raise exception 'NOT_FOUND: lease';
  end if;

  return jsonb_build_object('expiresAt', v_expires);
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. presence.leave
-- ---------------------------------------------------------------------------
create or replace function public.presence_leave(p_lease_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  delete from public.presence_leases
   where lease_id = p_lease_id
     and user_id = v_actor;

  return jsonb_build_object('confirmed', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Privilegios: el cliente no lee la tabla, solo usa las RPC.
-- ---------------------------------------------------------------------------
alter table public.presence_leases enable row level security;
revoke all on table public.presence_leases from public, anon, authenticated;
grant all  on table public.presence_leases to service_role;

revoke all on function public.presence_join(text, integer) from public, anon;
revoke all on function public.presence_heartbeat(uuid)     from public, anon;
revoke all on function public.presence_leave(uuid)         from public, anon;

grant execute on function public.presence_join(text, integer) to authenticated, service_role;
grant execute on function public.presence_heartbeat(uuid)     to authenticated, service_role;
grant execute on function public.presence_leave(uuid)         to authenticated, service_role;

commit;

-- ============================================================================
-- POSTRUN (no se ejecuta aqui):
--   join -> lease creado; heartbeat -> expires_at crece; leave -> 0 filas.
--   select count(*) from presence_leases where expires_at > now();  -- vigentes
-- ============================================================================

-- <<< END ART04 <<<

-- ============================================================================
-- >>> BEGIN ART05 · ONBOARDING · receipts + is_eligible + onboarding.*
-- >>> archivo canónico: V2_P0_ART05_ONBOARDING_R1.sql
-- >>> sha256: aefa9bf3f25a9875b4259f8572a5ed2bdc7e61eb375ad002fda2829c0cb1a064
-- >>> copiado literal: este bloque no se ha editado
-- ============================================================================

-- ============================================================================
-- ARTIFACT_ID:        V2-P0-ART-05-ONBOARDING
-- DOMAIN:             ONBOARDING
-- GATE:               V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1
-- STATUS:             DESIGN_ONLY_NOT_EXECUTED / PRODUCTION_CANDIDATE
-- EJECUCION REMOTA:   PROHIBIDA en este gate
--
-- DEPENDENCIES:       BASE_R4 (profiles, onboarding_completions en QA)
--                     ART-03 (platform_settings)
--                     PHOTO_PIPELINE / ART-PHOTO-001 (profile_photo_versions)
-- OBJECTS_CREATED:    public.onboarding_policy_receipts (tabla)
--                     public.onboarding_completions (tabla)  [NO-OP si existe]
--                     public.current_age_rule_version()      [nueva]
--                     public.current_policy_version()        [CREATE OR REPLACE]
--                     public.onboarding_requirement_state(uuid)
--                     public.is_eligible(uuid)               [CREATE OR REPLACE]
--                     public.onboarding_accept_policy_age(text,text,boolean,text)
--                     public.onboarding_complete(uuid,text)
--                     public.onboarding_get_state()
--                     public.core_protect_onboarding_fields() + trigger
-- OBJECTS_ALTERED:    public.profiles (+access_restricted,
--                     +community_policy_accepted_at, +community_policy_version,
--                     +age_rule_version)
-- OBJECTS_SEEDED:     platform_settings['community_policy'], ['age_rule']
-- PRODUCTION_COMPATIBILITY:
--   profiles en Production medido: bio, city, comuna, display_name, username,
--   age_range, is_guest, profile_visible PRESENTES; age, access_restricted,
--   community_policy_*, age_rule_version AUSENTES. Los ALTER son aditivos y
--   con default, seguros sobre filas existentes.
--   `profiles.age` NO se usa en ningun punto de este artefacto: la edad se
--   ATESTA, no se verifica. Ese es el defecto que este artefacto elimina.
-- NOTIFICATIONS_MUTATIONS: 0
-- ROLLBACK_SCOPE:     drop trigger + funcion; drop funciones; drop tablas
--                     receipt/completions; drop 4 columnas de profiles;
--                     borrar las 2 claves de platform_settings.
-- POSTRUN_VERIFIER:   V2_P0_VERIFIER_R1_READ_ONLY.sql §05
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 0. Guarda: sin PHOTO_PIPELINE no hay elegibilidad posible.
--    Falla con nombre y apellido en vez de dejar un esquema a medias.
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.profile_photo_versions') is null then
    raise exception
      'P0_ABORT[onboarding]: falta public.profile_photo_versions; aplicar ART-PHOTO-001 (PHOTO_PIPELINE) antes que este artefacto';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1. Columnas de identidad que el predicado necesita
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists access_restricted boolean not null default false,
  add column if not exists community_policy_accepted_at timestamptz,
  add column if not exists community_policy_version text,
  add column if not exists age_rule_version text;

-- ---------------------------------------------------------------------------
-- 2. El recibo: UNA fila por usuario, y la fuente de verdad de la aceptacion
--    El `accepted_at` es reloj del SERVIDOR. El CHECK impide guardar una
--    atestacion falsa: si la fila existe, se atestiguo.
-- ---------------------------------------------------------------------------
create table if not exists public.onboarding_policy_receipts (
  user_id            uuid primary key references public.profiles(id) on delete cascade,
  policy_version     text not null,
  age_rule_version   text not null,
  age_attestation    boolean not null default true check (age_attestation),
  accepted_at        timestamptz not null default now(),
  client_mutation_id text not null
);

alter table public.onboarding_policy_receipts enable row level security;
revoke all on table public.onboarding_policy_receipts from public, anon, authenticated;
grant all  on table public.onboarding_policy_receipts to service_role;

-- ---------------------------------------------------------------------------
-- 3. Cierre de incorporacion (forma R4; no existe en Production)
-- ---------------------------------------------------------------------------
create table if not exists public.onboarding_completions (
  user_id          uuid primary key references public.profiles(id) on delete cascade,
  policy_version   text not null,
  photo_version_id uuid not null references public.profile_photo_versions(id) on delete cascade,
  photo_version_no integer not null,
  completed_at     timestamptz not null default now()
);

alter table public.onboarding_completions enable row level security;
revoke all on table public.onboarding_completions from public, anon, authenticated;
grant select on table public.onboarding_completions to authenticated;
grant all  on table public.onboarding_completions to service_role;

drop policy if exists onboarding_completions_own_read on public.onboarding_completions;
create policy onboarding_completions_own_read on public.onboarding_completions
  for select to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 4. Versiones vigentes
--    policyVersion = '2026-10-28' y ageRuleVersion = '18_PLUS_V1' son las
--    decididas por el owner. Los NOMBRES son los contractuales: el contrato
--    recibe estas cadenas como parametro, no las modela como campo propio.
--    EFECTO DECLARADO: subir community_policy.version invalida los cierres
--    anteriores por diseno. Todo usuario vuelve a acreditar normas.
-- ---------------------------------------------------------------------------
insert into public.platform_settings (key, value, updated_at)
values ('community_policy', jsonb_build_object('version', '2026-10-28'), now())
on conflict (key) do update set value = excluded.value, updated_at = now();

insert into public.platform_settings (key, value, updated_at)
values ('age_rule', jsonb_build_object('version', '18_PLUS_V1'), now())
on conflict (key) do update set value = excluded.value, updated_at = now();

create or replace function public.current_policy_version()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select value->>'version' from public.platform_settings where key = 'community_policy'
$$;

create or replace function public.current_age_rule_version()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select value->>'version' from public.platform_settings where key = 'age_rule'
$$;

-- ---------------------------------------------------------------------------
-- 5. LA proyeccion de requisitos. Existe una sola.
--    Claves exactas: auth_confirmation, age, policy, photo.
--    Son las que presentation-rules.ts busca; no se inventa ninguna.
-- ---------------------------------------------------------------------------
create or replace function public.onboarding_requirement_state(p_uid uuid)
returns table (key text, satisfied boolean, required_version text)
language sql
stable
security definer
set search_path = public
as $$
  with target as (select p_uid as uid)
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

-- ---------------------------------------------------------------------------
-- 6. is_eligible: UNA autoridad. Deriva de la proyeccion, no la reimplementa.
--    Nada de profiles.age. Nada de community_policy_accepted_at suelto.
-- ---------------------------------------------------------------------------
create or replace function public.is_eligible(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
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

-- ---------------------------------------------------------------------------
-- 7. Estado de incorporacion (OnboardingState completo)
-- ---------------------------------------------------------------------------
create or replace function public.onboarding_get_state()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid      uuid := auth.uid();
  v_reqs     jsonb;
  v_stage    text;
  v_photo    uuid;
  v_ready    boolean := true;
  v_complete boolean := false;
  v_confirmed boolean;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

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

  v_complete := public.is_eligible(v_uid);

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
  elsif v_complete then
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
    'canComplete',      coalesce(v_ready, false) and not v_complete,
    'error',            null
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. onboarding.acceptPolicyAge
--    SIN edad numerica: exactamente los cuatro parametros del contrato.
-- ---------------------------------------------------------------------------
create or replace function public.onboarding_accept_policy_age(
  p_policy_version text,
  p_age_rule_version text,
  p_age_attestation boolean,
  p_client_mutation_id text
)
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

  if p_policy_version is distinct from public.current_policy_version()
     or p_age_rule_version is distinct from public.current_age_rule_version() then
    raise exception 'POLICY_REQUIRED: version vigente distinta';
  end if;

  if coalesce(p_age_attestation, false) is not true then
    raise exception 'CONSENT_REQUIRED: 18+ no atestiguado';
  end if;

  if p_client_mutation_id is null or char_length(btrim(p_client_mutation_id)) < 8 then
    raise exception 'INVALID_INPUT: client_mutation_id';
  end if;

  insert into public.onboarding_policy_receipts (
    user_id, policy_version, age_rule_version, age_attestation, client_mutation_id
  ) values (
    v_uid, p_policy_version, p_age_rule_version, true, btrim(p_client_mutation_id)
  )
  on conflict (user_id) do update set
    policy_version     = excluded.policy_version,
    age_rule_version   = excluded.age_rule_version,
    age_attestation    = excluded.age_attestation,
    accepted_at        = now(),
    client_mutation_id = excluded.client_mutation_id;

  update public.profiles
     set community_policy_accepted_at = now(),
         community_policy_version     = p_policy_version,
         age_rule_version             = p_age_rule_version
   where id = v_uid;

  return public.onboarding_get_state();
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. onboarding.complete
--    Exige la version de foto esperada: si el pipeline avanzo, PHOTO_VERSION_CHANGED.
-- ---------------------------------------------------------------------------
create or replace function public.onboarding_complete(
  p_expected_photo_version uuid,
  p_client_mutation_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_photo public.profile_photo_versions%rowtype;
  v_ready boolean;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select bool_and(rs.satisfied) into v_ready
    from public.onboarding_requirement_state(v_uid) rs;

  if coalesce(v_ready, false) is not true then
    raise exception 'ONBOARDING_REQUIRED: requisitos sin cumplir';
  end if;

  select * into v_photo
    from public.profile_photo_versions v
   where v.profile_id = v_uid and v.state = 'ready'
   limit 1;

  if v_photo.id is null then
    raise exception 'ONBOARDING_REQUIRED: sin foto lista';
  end if;

  if p_expected_photo_version is not null
     and p_expected_photo_version <> v_photo.id then
    raise exception 'PHOTO_VERSION_CHANGED';
  end if;

  insert into public.onboarding_completions (
    user_id, policy_version, photo_version_id, photo_version_no
  ) values (
    v_uid, public.current_policy_version(), v_photo.id, v_photo.version_no
  )
  on conflict (user_id) do update set
    policy_version    = excluded.policy_version,
    photo_version_id  = excluded.photo_version_id,
    photo_version_no  = excluded.photo_version_no,
    completed_at      = now();

  return public.onboarding_get_state();
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. Defensa en profundidad: ni anon ni authenticated pueden escribir a mano
--     las columnas que sostienen la elegibilidad. Sin tocar grants, para no
--     romper la edicion de display_name que ya existe.
-- ---------------------------------------------------------------------------
create or replace function public.core_protect_onboarding_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Las funciones SECURITY DEFINER corren con otro current_user: pasan.
  if current_user::text not in ('anon', 'authenticated', 'authenticator') then
    return new;
  end if;

  if new.access_restricted is distinct from old.access_restricted
     or new.community_policy_accepted_at is distinct from old.community_policy_accepted_at
     or new.community_policy_version is distinct from old.community_policy_version
     or new.age_rule_version is distinct from old.age_rule_version then
    raise exception 'PROFILE_SYSTEM_FIELD_READONLY';
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_protect_onboarding_fields on public.profiles;
create trigger profiles_protect_onboarding_fields
before update on public.profiles
for each row execute function public.core_protect_onboarding_fields();

-- ---------------------------------------------------------------------------
-- 11. Privilegios
-- ---------------------------------------------------------------------------
revoke all on function public.current_policy_version() from public, anon;
revoke all on function public.current_age_rule_version() from public, anon;
revoke all on function public.onboarding_requirement_state(uuid) from public, anon;
revoke all on function public.is_eligible(uuid) from public, anon;
revoke all on function public.onboarding_get_state() from public, anon;
revoke all on function public.onboarding_accept_policy_age(text, text, boolean, text) from public, anon;
revoke all on function public.onboarding_complete(uuid, text) from public, anon;

grant execute on function public.current_policy_version()        to authenticated, service_role;
grant execute on function public.current_age_rule_version()     to authenticated, service_role;
grant execute on function public.onboarding_requirement_state(uuid) to authenticated, service_role;
grant execute on function public.is_eligible(uuid)              to authenticated, service_role;
grant execute on function public.onboarding_get_state()         to authenticated, service_role;
grant execute on function public.onboarding_accept_policy_age(text, text, boolean, text) to authenticated, service_role;
grant execute on function public.onboarding_complete(uuid, text) to authenticated, service_role;

commit;

-- ============================================================================
-- POSTRUN (no se ejecuta aqui):
--   select public.onboarding_requirement_state(auth.uid());   -- 4 claves
--   select public.onboarding_get_state()->>'stage';           -- etapa real
--   select public.is_eligible(auth.uid());
--   grep de elegibilidad: no debe existir otra expresion con
--   community_policy_accepted_at fuera de este artefacto.
-- ============================================================================

-- <<< END ART05 <<<

-- ============================================================================
-- >>> BEGIN ART06 · PROFILE    · profile_privacy + person_card
-- >>> archivo canónico: V2_P0_ART06_PROFILE_PRIVACY_R1.sql
-- >>> sha256: 87965e42879f3ceff3a3a0608b8e14461c7d2655408f1fb0bcfe18c3e7eee72b
-- >>> copiado literal: este bloque no se ha editado
-- ============================================================================

-- ============================================================================
-- ARTIFACT_ID:        V2-P0-ART-06-PROFILE-PRIVACY
-- DOMAIN:             PROFILE_PRIVACY (+ SAFETY read deferred)
-- GATE:               V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1
-- STATUS:             DESIGN_ONLY_NOT_EXECUTED / PRODUCTION_CANDIDATE
-- EJECUCION REMOTA:   PROHIBIDA en este gate
--
-- DEPENDENCIES:       ART-02 (blocks) · ART-04 (presence_leases)
--                     ART-05 (is_eligible) · BASE_R4 (profiles)
-- OBJECTS_CREATED:    public.profile_privacy (tabla)
--                     public.person_card(uuid)
--                     public.safety_list_blocked(integer, text)   [SAFETY, diferida]
-- OBJECTS_ALTERED:    public.profiles (+ bio, + city)
-- PRODUCTION_COMPATIBILITY:
--   profiles.bio y profiles.city YA EXISTEN en Production (medido). El ALTER no
--   hace nada alli y es la pieza que falta en un QA nacido de R4.
--   `profile_visible` no se toca ni se da por existente: se lee via to_jsonb.
-- NOTIFICATIONS_MUTATIONS: 0
-- ROLLBACK_SCOPE:     drop person_card, safety_list_blocked, profile_privacy;
--                     drop columnas bio/city solo si nadie las usa.
-- POSTRUN_VERIFIER:   V2_P0_VERIFIER_R1_READ_ONLY.sql §06
--
-- POR QUE safety_list_blocked VIVE AQUI:
--   Devuelve Page<PersonVM>, y PersonVM solo existe cuando existe person_card.
--   Ponerla en ART-02 crearia una arista inversa PROFILE_PRIVACY -> SAFETY que
--   no esta en el DAG. Se declara diferida, no se duplica.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Columnas de perfil que el contrato pide
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists bio  text,
  add column if not exists city text;

-- ---------------------------------------------------------------------------
-- 2. Preferencias minimas que person_card necesita.
--    Solo estas tres: `preferences.*` completo tiene su propio gate.
-- ---------------------------------------------------------------------------
create table if not exists public.profile_privacy (
  user_id                uuid primary key references public.profiles(id) on delete cascade,
  hidden_from_discovery  boolean not null default false,
  show_online_status     boolean not null default true,
  allow_private_requests boolean not null default true,
  updated_at             timestamptz not null default now()
);

alter table public.profile_privacy enable row level security;
revoke all on table public.profile_privacy from public, anon, authenticated;
grant all  on table public.profile_privacy to service_role;

drop policy if exists profile_privacy_own_read on public.profile_privacy;
create policy profile_privacy_own_read on public.profile_privacy
  for select to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 3. person_card: la UNICA proyeccion de PersonVM
--    Cubre los 11 campos de PersonVM del contrato. `photo` viaja como
--    referencia opaca: el adaptador la convierte en presentationHandle y nunca
--    expone la ruta.
-- ---------------------------------------------------------------------------
create or replace function public.person_card(p_profile_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_viewer   uuid := auth.uid();
  v_target   public.profiles%rowtype;
  v_privacy  public.profile_privacy%rowtype;
  v_photo    uuid;
  v_present  text;
  v_visible  boolean;
  v_blocked  boolean;
  v_photo_json jsonb;
begin
  if v_viewer is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into v_target from public.profiles where id = p_profile_id;
  if v_target.id is null then
    raise exception 'NOT_FOUND: profile';
  end if;

  select * into v_privacy from public.profile_privacy where user_id = p_profile_id;
  if v_privacy.user_id is null then
    -- Sin fila de privacidad rigen los defaults declarados: no inventar otra cosa.
    v_privacy.hidden_from_discovery  := false;
    v_privacy.show_online_status     := true;
    v_privacy.allow_private_requests := true;
  end if;

  select v.id into v_photo
    from public.profile_photo_versions v
   where v.profile_id = p_profile_id and v.state = 'ready'
   limit 1;

  if v_photo is not null then
    v_photo_json := jsonb_build_object(
      'kind',              'blurred',
      'photoVersion',      v_photo,
      'presentationHandle','pv:' || v_photo::text,
      'alt',               coalesce(v_target.display_name, 'Perfil')
    );
  else
    v_photo_json := jsonb_build_object(
      'kind', 'none', 'alt', coalesce(v_target.display_name, 'Perfil'), 'photoVersion', null
    );
  end if;

  -- Presencia: señal, nunca permiso. Si el perfil la oculta -> 'hidden'.
  if not coalesce(v_privacy.show_online_status, true) then
    v_present := 'hidden';
  elsif exists (select 1 from public.presence_leases l
                 where l.user_id = p_profile_id and l.expires_at > now()) then
    v_present := 'online';
  elsif exists (select 1 from public.presence_leases l
                 where l.user_id = p_profile_id) then
    v_present := 'offline';
  else
    v_present := 'unknown';
  end if;

  -- `profile_visible` puede no existir en el entorno: se lee sin referenciarla.
  v_visible := coalesce((to_jsonb(v_target) ->> 'profile_visible')::boolean, true);

  v_blocked := public.safety_blocked_between(v_viewer, p_profile_id);

  return jsonb_build_object(
    'id',                    v_target.id,
    'displayName',           coalesce(v_target.display_name, ''),
    'bio',                   coalesce(v_target.bio, null),
    'city',                  coalesce(v_target.city, null),
    'photo',                 v_photo_json,
    'presence',              v_present,
    'canOpenProfile',        v_visible,
    'canRequestPrivateChat', v_viewer <> p_profile_id
                             and not v_blocked
                             and coalesce(v_privacy.allow_private_requests, true)
                             and coalesce(v_privacy.hidden_from_discovery, false) = false
                             and public.is_eligible(v_viewer),
    'canStartPrivateChat',   v_viewer <> p_profile_id
                             and not v_blocked
                             and exists (
                               select 1 from public.conversations c
                                where c.kind = 'direct'
                                  and exists (select 1 from public.conversation_members m1
                                               where m1.conversation_id = c.id
                                                 and m1.user_id = v_viewer and m1.left_at is null)
                                  and exists (select 1 from public.conversation_members m2
                                               where m2.conversation_id = c.id
                                                 and m2.user_id = p_profile_id and m2.left_at is null)
                             ),
    'canBlock',              v_viewer <> p_profile_id,
    'canReport',             v_viewer <> p_profile_id
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. safety.listBlocked (diferida desde ART-02)
--    Page<PersonVM> con cursor keyset sobre (created_at desc, blocked_id).
-- ---------------------------------------------------------------------------
create or replace function public.safety_list_blocked(
  p_limit integer,
  p_cursor text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_viewer  uuid := auth.uid();
  v_max     integer;
  v_limit   integer;
  v_cur_ts  timestamptz;
  v_cur_id  uuid;
  v_items   jsonb;
  v_next    text;
  v_last    record;
begin
  if v_viewer is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select page_limit_max into v_max from public.product_rules where is_active;
  v_limit := least(greatest(coalesce(p_limit, 20), 1), coalesce(v_max, 20));

  if p_cursor is not null and position('|' in p_cursor) > 0 then
    -- Cursor en epoch con microsegundos: ida y vuelta exacta, sin zonas horarias.
    v_cur_ts := to_timestamp(split_part(p_cursor, '|', 1)::double precision);
    v_cur_id := split_part(p_cursor, '|', 2)::uuid;
  end if;

  select coalesce(jsonb_agg(public.person_card(b.blocked_id) order by b.created_at desc, b.blocked_id desc), '[]'::jsonb)
    into v_items
    from (
      select b.blocked_id, b.created_at
        from public.blocks b
       where b.blocker_id = v_viewer
         and (v_cur_ts is null
              or (b.created_at, b.blocked_id) < (v_cur_ts, v_cur_id))
       order by b.created_at desc, b.blocked_id desc
       limit v_limit
    ) b;

  select b.created_at, b.blocked_id into v_last
    from public.blocks b
   where b.blocker_id = v_viewer
     and (v_cur_ts is null
          or (b.created_at, b.blocked_id) < (v_cur_ts, v_cur_id))
   order by b.created_at desc, b.blocked_id desc
   limit 1 offset v_limit - 1;

  if v_last.blocked_id is not null and jsonb_array_length(v_items) >= v_limit then
    v_next := extract(epoch from v_last.created_at)::text || '|' || v_last.blocked_id::text;
  end if;

  return jsonb_build_object('items', v_items, 'nextCursor', v_next);
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Privilegios
-- ---------------------------------------------------------------------------
revoke all on function public.person_card(uuid) from public, anon;
revoke all on function public.safety_list_blocked(integer, text) from public, anon;
grant execute on function public.person_card(uuid) to authenticated, service_role;
grant execute on function public.safety_list_blocked(integer, text) to authenticated, service_role;

commit;

-- ============================================================================
-- POSTRUN (no se ejecuta aqui):
--   select public.person_card(<otro perfil>);  -- 12 campos
--   select public.safety_list_blocked(20, null);
-- ============================================================================

-- <<< END ART06 <<<

-- ============================================================================
-- >>> BEGIN ART07 · REQUESTS   · private_requests + requests.*
-- >>> archivo canónico: V2_P0_ART07_REQUESTS_R1.sql
-- >>> sha256: 293d6165625279e2a12c0f071ded0f3e78313531be2084aaf069032c1b6a9bdb
-- >>> copiado literal: este bloque no se ha editado
-- ============================================================================

-- ============================================================================
-- ARTIFACT_ID:        V2-P0-ART-07-REQUESTS
-- DOMAIN:             REQUESTS
-- GATE:               V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1
-- STATUS:             DESIGN_ONLY_NOT_EXECUTED / PRODUCTION_CANDIDATE
-- EJECUCION REMOTA:   PROHIBIDA en este gate
--
-- DEPENDENCIES:       ART-01 (reglas) · ART-02 (blocks) · ART-05 (is_eligible)
--                     ART-06 (person_card) · BASE_R4 (conversations, members)
-- OBJECTS_CREATED:    public.private_requests (tabla)      [NO-OP en Production]
--                     private_requests_open_pair_idx        [NO-OP si ya existe]
--                     private_requests_to_status_idx
--                     private_requests_from_status_idx
--                     private_requests_client_mutation_uidx
--                     public.get_or_create_direct_conversation(uuid)
--                                                          [solo si NO existe]
--                     public.requests_vm(jsonb, uuid)
--                     public.requests_list(text,integer,text)
--                     public.requests_send(uuid,text,text)
--                     public.requests_respond(uuid,integer,text,text)
--                     public.requests_cancel(uuid,integer,text)
--                     requests_invalidate_on_block_trg + su funcion
-- OBJECTS_ALTERED:    public.private_requests (+revision, +expires_at,
--                                       +reason_code, +client_mutation_id)
--                     public.conversations     (+direct_key)
-- PRODUCTION_COMPATIBILITY:
--   private_requests EXISTE y su par de actores es (from_user_id, to_user_id).
--   `requester_id` y `recipient_id` NO EXISTEN. NUNCA se anaden: el productor
--   certificado de notificaciones elige rama por introspeccion de columnas y
--   anadir `recipient_id` lo haria cambiar de par en una reinstalacion.
--   `status` en la tabla viva admite 'pending','accepted','rejected','cancelled'
--   y 'blocked' (DDL del repo). ESTE ARTEFACTO NUNCA ESCRIBE 'blocked' NI
--   'invalidated': ver §3.
-- NOTIFICATIONS_MUTATIONS: 0
--   Ni un INSERT, ni un UPDATE, ni una llamada a send_private_request().
--   La emision la hace UNICAMENTE el productor certificado sobre private_requests.
--   Ver PRIVATE_REQUEST_SINGLE_NOTIFICATION_INVARIANT.
-- ROLLBACK_SCOPE:     drop trigger + funciones; drop indices; drop 4 columnas.
-- POSTRUN_VERIFIER:   V2_P0_VERIFIER_R1_READ_ONLY.sql §07 y §12
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 0. Guards de instalacion
--    a) El par de actores debe ser from/to. Si alguien reintrodujo el otro par,
--       este paquete no se instala: fallaria en runtime, no en revision.
--    b) No puede haber dos solicitudes pendientes del mismo par (el indice
--       unico parcial no se puede crear) — se dice con claridad.
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.private_requests') is not null then
    if not exists (select 1 from information_schema.columns
                    where table_schema='public' and table_name='private_requests'
                      and column_name='from_user_id')
       or not exists (select 1 from information_schema.columns
                    where table_schema='public' and table_name='private_requests'
                      and column_name='to_user_id') then
      raise exception 'P0_ABORT[requests]: private_requests no expone (from_user_id, to_user_id); el productor certificado de notificaciones no encontraria el par';
    end if;

    if exists (select 1 from information_schema.columns
                where table_schema='public' and table_name='private_requests'
                  and column_name='recipient_id') then
      raise exception 'P0_ABORT[requests]: existe recipient_id; el productor elegiria (requester_id,recipient_id) y V2 escribe (from,to). No continuar';
    end if;

    if exists (
      select 1 from public.private_requests
       where status = 'pending'
       group by from_user_id, to_user_id
      having count(*) > 1
    ) then
      raise exception 'P0_ABORT[requests]: hay pares con mas de una solicitud pendiente; el indice unico parcial no puede crearse';
    end if;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1. Tabla: forma viva de Production, y la misma en un QA vacio.
--    No se crea ningun modelo paralelo.
-- ---------------------------------------------------------------------------
create table if not exists public.private_requests (
  id                 uuid primary key default gen_random_uuid(),
  from_user_id       uuid not null references public.profiles(id) on delete cascade,
  to_user_id         uuid not null references public.profiles(id) on delete cascade,
  conversation_id    uuid references public.conversations(id) on delete set null,
  status             text not null default 'pending',
  message            text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (from_user_id <> to_user_id)
);

alter table public.private_requests
  add column if not exists revision           integer not null default 1,
  add column if not exists expires_at         timestamptz,
  add column if not exists reason_code        text,
  add column if not exists client_mutation_id text;

-- El nombre coincide con el de la reconciliacion CH01 y con la MISMA
-- definicion: si ya existe, no se duplica.
create unique index if not exists private_requests_open_pair_idx
  on public.private_requests (from_user_id, to_user_id)
  where status = 'pending';

create index if not exists private_requests_to_status_idx
  on public.private_requests (to_user_id, status, created_at desc);
create index if not exists private_requests_from_status_idx
  on public.private_requests (from_user_id, status, created_at desc);

create unique index if not exists private_requests_client_mutation_uidx
  on public.private_requests (from_user_id, client_mutation_id)
  where client_mutation_id is not null;

-- ---------------------------------------------------------------------------
-- 2. Conversacion directa: reutilizar la existente, crearla solo si falta.
--    C-05: no se reimplementa. En Production la funcion YA EXISTE con este
--    cuerpo (snapshot CH01); aqui solo se aporta la version de un QA vacio.
-- ---------------------------------------------------------------------------
alter table public.conversations
  add column if not exists direct_key text;

do $$
begin
  if not exists (
    select 1
      from pg_index i
      join pg_class t on t.oid = i.indrelid
      join pg_attribute a on a.attrelid = t.oid and a.attnum = any (i.indkey)
     where t.relname = 'conversations'
       and t.relnamespace = 'public'::regnamespace
       and i.indisunique
       and a.attname = 'direct_key'
  ) then
    if exists (
      select 1 from public.conversations
       where direct_key is not null
       group by direct_key having count(*) > 1
    ) then
      raise exception 'P0_ABORT[conversations]: direct_key duplicado; no se puede garantizar la unicidad';
    end if;
    execute 'create unique index conversations_direct_key_uidx
               on public.conversations (direct_key) where direct_key is not null';
  end if;
end $$;

do $$
begin
  if to_regprocedure('public.get_or_create_direct_conversation(uuid)') is null then
    execute $ddl$
      create function public.get_or_create_direct_conversation(target_user_id uuid)
      returns table (conversation_id uuid, created boolean)
      language plpgsql
      security definer
      set search_path = public, auth, pg_temp
      as $fn$
      -- El parametro de salida se llama `conversation_id`, igual que la columna
      -- de conversation_members. Sin este pragma el ON CONFLICT de abajo es
      -- ambiguo y Postgres aborta con 42702 al aceptar una solicitud (hallado
      -- ejecutando la prueba F15 en el QA local).
      #variable_conflict use_column
      declare
        actor_id  uuid := auth.uid();
        key_value text;
        existing_id uuid;
        was_created boolean := false;
      begin
        if actor_id is null then raise exception 'NOT_AUTHENTICATED'; end if;
        if target_user_id is null or target_user_id = actor_id then
          raise exception 'SELF_CHAT_NOT_ALLOWED';
        end if;
        if not exists (select 1 from public.profiles where id = target_user_id) then
          raise exception 'TARGET_USER_NOT_FOUND';
        end if;
        if exists (select 1 from public.blocks b
                    where (b.blocker_id = actor_id and b.blocked_id = target_user_id)
                       or (b.blocker_id = target_user_id and b.blocked_id = actor_id)) then
          raise exception 'BLOCKED';
        end if;

        key_value := least(actor_id::text, target_user_id::text) || ':' ||
                     greatest(actor_id::text, target_user_id::text);

        select c.id into existing_id from public.conversations c
         where c.kind = 'direct' and c.direct_key = key_value limit 1;

        if existing_id is null then
          begin
            insert into public.conversations (kind, direct_key, created_by)
            values ('direct', key_value, actor_id)
            returning id into existing_id;
            was_created := true;
          exception when unique_violation then
            select c.id into existing_id from public.conversations c
             where c.kind = 'direct' and c.direct_key = key_value limit 1;
          end;
        end if;

        if existing_id is null then raise exception 'CONVERSATION_CREATE_FAILED'; end if;

        insert into public.conversation_members (conversation_id, user_id)
        values (existing_id, actor_id), (existing_id, target_user_id)
        on conflict (conversation_id, user_id) do update set left_at = null;

        return query select existing_id, was_created;
      end;
      $fn$;
    $ddl$;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3. INVALIDACION POR BLOQUEO — sin tocar `status`
--    Se marca `reason_code='blocked'` y NO se cambia el estado. Motivo:
--      * no se escribe un valor de status que la tabla viva pudiera no admitir;
--      * no se dispara el productor certificado de cambios de status con un
--        estado que su mapeo no conoce.
--    `requests_vm` proyecta pending + reason_code='blocked' -> 'invalidated'.
-- ---------------------------------------------------------------------------
create or replace function public.requests_invalidate_on_block()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.private_requests
     set reason_code = 'blocked',
         revision    = revision + 1,
         updated_at  = now()
   where status = 'pending'
     and reason_code is distinct from 'blocked'
     and ((from_user_id = new.blocker_id and to_user_id = new.blocked_id)
       or (from_user_id = new.blocked_id and to_user_id = new.blocker_id));
  return new;
end;
$$;

drop trigger if exists requests_invalidate_on_block_trg on public.blocks;
create trigger requests_invalidate_on_block_trg
after insert on public.blocks
for each row execute function public.requests_invalidate_on_block();

-- ---------------------------------------------------------------------------
-- 4. Proyeccion PrivateRequestVM
--    Recibe la fila como JSONB, no como tipo compuesto: asi la misma funcion
--    sirve para una fila completa, para una fila derivada y para una fila de
--    Production a la que le falte alguna columna nueva (la clave no aparece y
--    el COALESCE decide el default).
-- ---------------------------------------------------------------------------
create or replace function public.requests_vm(
  p_row jsonb,
  p_viewer uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_from      uuid := (p_row->>'from_user_id')::uuid;
  v_to        uuid := (p_row->>'to_user_id')::uuid;
  v_direction text := case when v_from = p_viewer then 'outgoing' else 'incoming' end;
  v_status    text;
  v_blocked   boolean;
  v_revision  integer := coalesce((p_row->>'revision')::integer, 1);
begin
  v_blocked := public.safety_blocked_between(v_from, v_to);

  v_status := case
                when p_row->>'reason_code' = 'blocked' then 'invalidated'
                when p_row->>'status' = 'blocked'      then 'invalidated'
                when p_row->>'status' in ('pending','accepted','rejected','cancelled')
                     then p_row->>'status'
                else 'invalidated'
              end;

  return jsonb_build_object(
    'id',             (p_row->>'id')::uuid,
    'direction',      v_direction,
    'counterparty',   public.person_card(case when v_direction = 'outgoing' then v_to else v_from end),
    'status',         v_status,
    'reasonCode',     p_row->>'reason_code',
    'revision',       v_revision::text,
    'createdAt',      p_row->>'created_at',
    'expiresAt',      p_row->>'expires_at',
    'conversationId', (p_row->>'conversation_id')::uuid,
    'canAccept',      v_status = 'pending' and v_direction = 'incoming' and not v_blocked,
    'canReject',      v_status = 'pending' and v_direction = 'incoming' and not v_blocked,
    'canCancel',      v_status = 'pending' and v_direction = 'outgoing'
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. requests.list
-- ---------------------------------------------------------------------------
create or replace function public.requests_list(
  p_direction text,
  p_limit integer,
  p_cursor text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_actor   uuid := auth.uid();
  v_max     integer;
  v_limit   integer;
  v_cur_ts  timestamptz;
  v_cur_id  uuid;
  v_items   jsonb;
  v_next    text;
  v_last    record;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_direction not in ('incoming','outgoing') then
    raise exception 'INVALID_INPUT: direction';
  end if;

  select page_limit_max into v_max from public.product_rules where is_active;
  v_limit := least(greatest(coalesce(p_limit, 20), 1), coalesce(v_max, 20));

  if p_cursor is not null and position('|' in p_cursor) > 0 then
    v_cur_ts := to_timestamp(split_part(p_cursor, '|', 1)::double precision);
    v_cur_id := split_part(p_cursor, '|', 2)::uuid;
  end if;

  select coalesce(jsonb_agg(public.requests_vm(to_jsonb(r), v_actor) order by r.created_at desc, r.id desc), '[]'::jsonb)
    into v_items
    from (
      select rr.* from public.private_requests rr
       where (p_direction = 'incoming' and rr.to_user_id = v_actor)
          or (p_direction = 'outgoing' and rr.from_user_id = v_actor)
       order by rr.created_at desc, rr.id desc
       limit v_limit
    ) r;

  select rr.created_at, rr.id into v_last
    from public.private_requests rr
   where ((p_direction = 'incoming' and rr.to_user_id = v_actor)
       or (p_direction = 'outgoing' and rr.from_user_id = v_actor))
     and (v_cur_ts is null or (rr.created_at, rr.id) < (v_cur_ts, v_cur_id))
   order by rr.created_at desc, rr.id desc
   limit 1 offset v_limit - 1;

  if v_last.id is not null and jsonb_array_length(v_items) >= v_limit then
    v_next := extract(epoch from v_last.created_at)::text || '|' || v_last.id::text;
  end if;

  return jsonb_build_object('items', v_items, 'nextCursor', v_next);
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. requests.send
--    NO llama a send_private_request(): esa funcion inserta en notifications y
--    produciria DOBLE aviso junto al productor certificado. Aqui se inserta la
--    solicitud y la emision la hace el unico productor autorizado.
-- ---------------------------------------------------------------------------
create or replace function public.requests_send(
  p_profile_id uuid,
  p_message text,
  p_client_mutation_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor    uuid := auth.uid();
  v_max      integer;
  v_message  text;
  v_row      public.private_requests%rowtype;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;

  if not public.is_eligible(v_actor) then
    raise exception 'ONBOARDING_REQUIRED';
  end if;

  if p_profile_id is null or p_profile_id = v_actor then
    raise exception 'INVALID_INPUT: destinatario';
  end if;

  if not exists (select 1 from public.profiles where id = p_profile_id) then
    raise exception 'NOT_FOUND: destinatario';
  end if;

  if public.safety_blocked_between(v_actor, p_profile_id) then
    raise exception 'BLOCKED';
  end if;

  if exists (select 1 from public.profile_privacy pp
              where pp.user_id = p_profile_id
                and pp.allow_private_requests = false) then
    raise exception 'FORBIDDEN: el destinatario no acepta solicitudes';
  end if;

  if p_client_mutation_id is null or char_length(btrim(p_client_mutation_id)) < 8 then
    raise exception 'INVALID_INPUT: client_mutation_id';
  end if;

  -- Idempotencia explicita por clientMutationId.
  select * into v_row from public.private_requests
   where from_user_id = v_actor and client_mutation_id = btrim(p_client_mutation_id)
   limit 1;
  if v_row.id is not null then
    return public.requests_vm(to_jsonb(v_row), v_actor);
  end if;

  -- Ya existe una pendiente del mismo par: se devuelve esa, no se crea otra.
  select * into v_row from public.private_requests
   where from_user_id = v_actor and to_user_id = p_profile_id
     and status = 'pending' and coalesce(reason_code,'') <> 'blocked'
   limit 1;
  if v_row.id is not null then
    return public.requests_vm(to_jsonb(v_row), v_actor);
  end if;

  select request_message_max into v_max from public.product_rules where is_active;
  -- Misma normalizacion que el codigo vivo: btrim, recorte, vacio -> NULL.
  v_message := nullif(left(btrim(coalesce(p_message, '')), coalesce(v_max, 500)), '');

  insert into public.private_requests (
    from_user_id, to_user_id, status, message, client_mutation_id, revision
  ) values (
    v_actor, p_profile_id, 'pending', v_message, btrim(p_client_mutation_id), 1
  )
  on conflict (from_user_id, client_mutation_id) where client_mutation_id is not null
  do nothing
  returning * into v_row;

  if v_row.id is null then
    select * into v_row from public.private_requests
     where from_user_id = v_actor and client_mutation_id = btrim(p_client_mutation_id)
     limit 1;
  end if;

  if v_row.id is null then
    raise exception 'SERVICE_ERROR: solicitud no creada';
  end if;

  return public.requests_vm(to_jsonb(v_row), v_actor);
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. requests.respond
-- ---------------------------------------------------------------------------
create or replace function public.requests_respond(
  p_request_id uuid,
  p_expected_revision integer,
  p_decision text,
  p_client_mutation_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor  uuid := auth.uid();
  v_row    public.private_requests%rowtype;
  v_conv   uuid;
  v_status text;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;
  if p_decision not in ('accept','reject') then
    raise exception 'INVALID_INPUT: decision';
  end if;

  select * into v_row from public.private_requests
   where id = p_request_id and to_user_id = v_actor
   for update;

  if v_row.id is null then raise exception 'NOT_FOUND'; end if;

  -- Reintento idempotente: ya decidida en el mismo sentido.
  v_status := case p_decision when 'accept' then 'accepted' else 'rejected' end;
  if v_row.status = v_status then
    return public.requests_vm(to_jsonb(v_row), v_actor);
  end if;

  if v_row.status <> 'pending' then
    raise exception 'CONFLICT: la solicitud ya no esta pendiente';
  end if;

  if v_row.reason_code = 'blocked'
     or public.safety_blocked_between(v_row.from_user_id, v_row.to_user_id) then
    raise exception 'BLOCKED';
  end if;

  if p_expected_revision is null or p_expected_revision <> v_row.revision then
    raise exception 'CONFLICT: revision esperada % != actual %', p_expected_revision, v_row.revision;
  end if;

  if p_decision = 'accept' then
    -- Reutiliza la autoridad de conversacion directa; nunca la reimplementa.
    select conversation_id into v_conv
      from public.get_or_create_direct_conversation(v_row.from_user_id);

    update public.private_requests
       set status          = 'accepted',
           conversation_id = v_conv,
           revision        = revision + 1,
           updated_at      = now()
     where id = v_row.id
    returning * into v_row;
  else
    update public.private_requests
       set status     = 'rejected',
           revision   = revision + 1,
           updated_at = now()
     where id = v_row.id
    returning * into v_row;
  end if;

  return public.requests_vm(to_jsonb(v_row), v_actor);
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. requests.cancel
-- ---------------------------------------------------------------------------
create or replace function public.requests_cancel(
  p_request_id uuid,
  p_expected_revision integer,
  p_client_mutation_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_row   public.private_requests%rowtype;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;

  select * into v_row from public.private_requests
   where id = p_request_id and from_user_id = v_actor
   for update;

  if v_row.id is null then raise exception 'NOT_FOUND'; end if;

  if v_row.status = 'cancelled' then
    return public.requests_vm(to_jsonb(v_row), v_actor);
  end if;

  if v_row.status <> 'pending' then
    raise exception 'CONFLICT: la solicitud ya no esta pendiente';
  end if;

  if p_expected_revision is null or p_expected_revision <> v_row.revision then
    raise exception 'CONFLICT: revision esperada % != actual %', p_expected_revision, v_row.revision;
  end if;

  update public.private_requests
     set status     = 'cancelled',
         revision   = revision + 1,
         updated_at = now()
   where id = v_row.id
  returning * into v_row;

  return public.requests_vm(to_jsonb(v_row), v_actor);
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. Lectura propia y privilegios.
--    No se toca el modelo de acceso de una tabla V1 viva mas alla de anadir
--    una policy permisiva de lectura para los dos participantes.
-- ---------------------------------------------------------------------------
alter table public.private_requests enable row level security;

drop policy if exists private_requests_participant_read on public.private_requests;
create policy private_requests_participant_read on public.private_requests
  for select to authenticated
  using (from_user_id = auth.uid() or to_user_id = auth.uid());

revoke insert, update, delete on table public.private_requests from public, anon, authenticated;

revoke all on function public.requests_vm(jsonb, uuid) from public, anon;
revoke all on function public.requests_list(text, integer, text) from public, anon;
revoke all on function public.requests_send(uuid, text, text) from public, anon;
revoke all on function public.requests_respond(uuid, integer, text, text) from public, anon;
revoke all on function public.requests_cancel(uuid, integer, text) from public, anon;

grant execute on function public.requests_list(text, integer, text) to authenticated, service_role;
grant execute on function public.requests_send(uuid, text, text) to authenticated, service_role;
grant execute on function public.requests_respond(uuid, integer, text, text) to authenticated, service_role;
grant execute on function public.requests_cancel(uuid, integer, text) to authenticated, service_role;

commit;

-- ============================================================================
-- POSTRUN (no se ejecuta aqui):
--   A) Una solicitud insertada debe producir EXACTAMENTE UNA notificacion
--      (la del productor certificado), nunca dos y nunca una del RPC:
--        select count(*) from public.notifications
--         where resource_type = 'private_request' and resource_id = <id>;
--      -> 1 si el productor esta adjunto, 0 si no lo esta. Nunca 2.
--   B) Tras bloquear: status sigue 'pending', reason_code='blocked',
--      y requests_vm devuelve 'invalidated' con canAccept=false.
--   C) Sin `recipient_id` en la tabla:
--        select column_name from information_schema.columns
--         where table_name='private_requests' and column_name in
--               ('requester_id','recipient_id');   -> 0 filas
-- ============================================================================

-- <<< END ART07 <<<

-- ============================================================================
-- >>> BEGIN ART08 · PRIVATE_CHAT· receipts + private_chat.*
-- >>> archivo canónico: V2_P0_ART08_PRIVATE_CHAT_R1.sql
-- >>> sha256: 0c6a6709be28b399f6c7bbbd07bdc7ddd17b3104e6ab921037854195cc072364
-- >>> copiado literal: este bloque no se ha editado
-- ============================================================================

-- ============================================================================
-- ARTIFACT_ID:        V2-P0-ART-08-PRIVATE-CHAT
-- DOMAIN:             PRIVATE_CHAT
-- GATE:               V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1
-- STATUS:             DESIGN_ONLY_NOT_EXECUTED / PRODUCTION_CANDIDATE
-- EJECUCION REMOTA:   PROHIBIDA en este gate
--
-- DEPENDENCIES:       BASE_R4 (conversations, conversation_members, private_messages)
--                     ART-02 (blocks) · ART-05 (is_eligible) · ART-06 (person_card)
-- OBJECTS_CREATED:    public.private_message_receipts (tabla)  [NO-OP en Production]
--                     public.mark_private_message_receipts(uuid,uuid[],boolean)
--                                                              [solo si NO existe]
--                     private_messages_reply_to_idx
--                     public.private_message_vm(jsonb, uuid)
--                     public.private_chat_get_messages(uuid,integer,text)
--                     public.private_chat_send(uuid,text,text,uuid,text)
--                     public.private_chat_mark_delivered(uuid,uuid[])
--                     public.private_chat_mark_read(uuid,uuid[])
-- OBJECTS_ALTERED:    public.private_messages (+client_id, +reply_to_message_id)
-- PRODUCTION_COMPATIBILITY:
--   EN PRODUCTION YA EXISTEN, y este artefacto NO los recrea ni los redefine:
--     * private_message_receipts (private_message_id, user_id, delivered_at,
--       read_at, PK par, CHECK read=>delivered)
--     * mark_private_message_receipts(uuid, uuid[], boolean)  -> monotono
--     * private_messages.sender_id
--     * private_messages.client_id + private_messages_conversation_sender_client_uidx
--     * private_messages.reply_to jsonb   (lo escribe send_private_message vivo)
--   LO UNICO NUEVO EN PRODUCTION: private_messages.reply_to_message_id.
--   Ver PRIVATE_MESSAGES_REPLY_TO_DESIGNED en el informe.
-- NOTIFICATIONS_MUTATIONS: 0
--   NO se llama a public.send_private_message(...): esa funcion inserta en
--   notifications y crearia una SEGUNDA autoridad de emision junto al
--   productor certificado. Ver §8.
-- ROLLBACK_SCOPE:     drop 4 funciones + private_message_vm + indice;
--                     drop columna reply_to_message_id; NO tocar receipts
--                     (preexistente en Production).
-- POSTRUN_VERIFIER:   V2_P0_VERIFIER_R1_READ_ONLY.sql §08 y §12
--
-- LIMITE DECLARADO (no se disimula):
--   Este artefacto NO emite notificaciones de mensaje privado. La emision de
--   `private_message` pertenece al dominio NOTIFICATIONS (reference-only en este
--   gate) y NO se simula aqui. Consecuencia medible: un mensaje enviado por V2
--   no genera aviso hasta que ese dominio tenga productor canonico.
-- ============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 0. Guardas
--    private_messages.content puede ser NOT NULL en Production: el contrato de
--    V2 no permite media, asi que un mensaje vacio no tiene representacion y
--    debe fallar aqui, en el diseno, no en runtime.
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.private_messages') is null then
    raise exception 'P0_ABORT[private_chat]: falta public.private_messages (BASE_R4)';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='private_messages'
                    and column_name='sender_id') then
    raise exception 'P0_ABORT[private_chat]: private_messages no expone sender_id';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 1. Recibos: forma viva. En Production es NO-OP (la tabla ya existe con esta
--    misma forma); en un QA nacido de R4 la crea.
-- ---------------------------------------------------------------------------
create table if not exists public.private_message_receipts (
  private_message_id uuid not null references public.private_messages(id) on delete cascade,
  user_id            uuid not null references public.profiles(id) on delete cascade,
  delivered_at       timestamptz,
  read_at            timestamptz,
  primary key (private_message_id, user_id),
  check (read_at is null or delivered_at is not null)
);

-- ---------------------------------------------------------------------------
-- 2. reply_to_message_id: la extension V2, reproducible.
--    `reply_to jsonb` (viva) se conserva intacta: no se migra, no se borra.
--    FUTURE_PRODUCTION_DIFFERENTIAL (NO EJECUTADO):
--      update public.private_messages
--         set reply_to_message_id = (reply_to->>'messageId')::uuid
--       where reply_to_message_id is null
--         and reply_to ? 'messageId';
--    No se ejecuta porque las claves exactas del jsonb vivo no estan verificadas
--    y una conversion a ciegas puede abortar el backfill entero.
-- ---------------------------------------------------------------------------
alter table public.private_messages
  add column if not exists client_id text,
  add column if not exists reply_to_message_id uuid;

-- `client_id` existe en Production (CH01) pero NO en un QA nacido de R4.
-- Este ALTER es la pieza que faltaba: sin ella el índice de idempotencia de
-- envío y `privateChat.send` no compilan en un entorno limpio.

do $$
begin
  if not exists (
    select 1 from pg_constraint c
     where c.conrelid = 'public.private_messages'::regclass
       and c.conname = 'private_messages_reply_to_message_id_fkey'
  ) then
    alter table public.private_messages
      add constraint private_messages_reply_to_message_id_fkey
      foreign key (reply_to_message_id) references public.private_messages(id)
      on delete set null;
  end if;
end $$;

create index if not exists private_messages_reply_to_idx
  on public.private_messages (reply_to_message_id)
  where reply_to_message_id is not null;

-- Idempotencia de envio: el indice vivo se reutiliza por nombre exacto.
-- En Production es NO-OP; en QA lo crea.
create unique index if not exists private_messages_conversation_sender_client_uidx
  on public.private_messages (conversation_id, sender_id, client_id)
  where client_id is not null;

-- ---------------------------------------------------------------------------
-- 3. mark_private_message_receipts: se reutiliza la viva. Solo se crea si el
--    entorno no la tiene (QA). Semantica MONOTONA: un recibo nunca retrocede,
--    ni por reintentos ni por marcar desordenado.
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regprocedure('public.mark_private_message_receipts(uuid, uuid[], boolean)') is null then
    execute $ddl$
      create function public.mark_private_message_receipts(
        target_conversation_id uuid,
        target_message_ids uuid[],
        mark_read boolean
      ) returns integer
      language plpgsql
      security definer
      set search_path = public
      as $fn$
      declare
        v_actor   uuid := auth.uid();
        v_count   integer := 0;
      begin
        if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;
        if not exists (select 1 from public.conversation_members m
                        where m.conversation_id = target_conversation_id
                          and m.user_id = v_actor and m.left_at is null) then
          raise exception 'NOT_FOUND: conversacion';
        end if;

        insert into public.private_message_receipts (private_message_id, user_id, delivered_at, read_at)
        select pm.id,
               v_actor,
               now(),
               case when coalesce(mark_read, false) then now() else null end
          from public.private_messages pm
         where pm.conversation_id = target_conversation_id
           and pm.id = any (coalesce(target_message_ids, '{}'::uuid[]))
           and pm.sender_id <> v_actor
        on conflict (private_message_id, user_id) do update set
          delivered_at = least(coalesce(public.private_message_receipts.delivered_at, excluded.delivered_at),
                               excluded.delivered_at),
          read_at      = case
                           when excluded.read_at is null then public.private_message_receipts.read_at
                           when public.private_message_receipts.read_at is null then excluded.read_at
                           else least(public.private_message_receipts.read_at, excluded.read_at)
                         end;

        get diagnostics v_count = row_count;
        return v_count;
      end;
      $fn$;
    $ddl$;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Proyeccion MessageVM (13 campos del contrato)
--    Recibe la fila como JSONB: una función que aceptara el tipo compuesto no
--    podría aplicarse a una fila derivada, y una fila de Production sin
--    `reply_to_message_id` debe seguir siendo proyectable (clave ausente -> NULL).
-- ---------------------------------------------------------------------------
create or replace function public.private_message_vm(
  p_row jsonb,
  p_viewer uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_id      uuid := (p_row->>'id')::uuid;
  v_sender  uuid := (p_row->>'sender_id')::uuid;
  v_reply_id uuid := nullif(p_row->>'reply_to_message_id', '')::uuid;
  v_author  jsonb;
  v_reply   jsonb;
  v_receipt text := 'unknown';
  v_rec     public.private_message_receipts%rowtype;
begin
  v_author := public.person_card(v_sender);

  if v_reply_id is not null then
    select jsonb_build_object(
             'messageId', pm.id,
             'authorName', coalesce(p.display_name, ''),
             'preview', nullif(left(coalesce(pm.content, ''), 120), ''),
             'unavailable', false)
      into v_reply
      from public.private_messages pm
      join public.profiles p on p.id = pm.sender_id
     where pm.id = v_reply_id;

    if v_reply is null then
      v_reply := jsonb_build_object(
        'messageId', v_reply_id, 'authorName', '',
        'preview', null, 'unavailable', true);
    end if;
  end if;

  if v_sender = p_viewer then
    -- Recibo de MI mensaje: lo que diga el recibo del OTRO participante.
    select r.* into v_rec
      from public.private_message_receipts r
     where r.private_message_id = v_id and r.user_id <> p_viewer
     limit 1;
    v_receipt := case
                   when v_rec.read_at is not null          then 'read'
                   when v_rec.delivered_at is not null     then 'delivered'
                   else 'sent'
                 end;
  end if;

  return jsonb_build_object(
    'id',             v_id,
    'clientId',       p_row->>'client_id',
    'conversationId', (p_row->>'conversation_id')::uuid,
    'roomId',         null,
    'author',         jsonb_build_object(
                        'authorDisplayName',        v_author->>'displayName',
                        'authorAvatarPresentation', v_author->'photo',
                        'authorProfileId',          v_author->>'id',
                        'attribution',              'canonical',
                        'canOpenAuthorProfile',     coalesce((v_author->>'canOpenProfile')::boolean, false),
                        'canRequestPrivateChat',    coalesce((v_author->>'canRequestPrivateChat')::boolean, false),
                        'canStartPrivateChat',      coalesce((v_author->>'canStartPrivateChat')::boolean, false)),
    'content',        p_row->>'content',
    -- Sin media en este gate: no se inventa columna ni se finge un handle.
    'media',          null,
    'createdAt',      p_row->>'created_at',
    'editedAt',       null,
    'isOwn',          v_sender = p_viewer,
    'canRemove',      v_sender = p_viewer,
    'canReport',      v_sender <> p_viewer,
    'reply',          v_reply,
    'receipt',        v_receipt
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. privateChat.getMessages
-- ---------------------------------------------------------------------------
create or replace function public.private_chat_get_messages(
  p_conversation_id uuid,
  p_limit integer,
  p_cursor text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_viewer  uuid := auth.uid();
  v_max     integer;
  v_limit   integer;
  v_cur_ts  timestamptz;
  v_cur_id  uuid;
  v_items   jsonb;
  v_next    text;
  v_last    record;
begin
  if v_viewer is null then raise exception 'AUTH_REQUIRED'; end if;

  if not exists (select 1 from public.conversation_members m
                  where m.conversation_id = p_conversation_id
                    and m.user_id = v_viewer and m.left_at is null) then
    raise exception 'NOT_FOUND: conversacion';
  end if;

  select page_limit_max into v_max from public.product_rules where is_active;
  v_limit := least(greatest(coalesce(p_limit, 20), 1), coalesce(v_max, 20));

  if p_cursor is not null and position('|' in p_cursor) > 0 then
    v_cur_ts := to_timestamp(split_part(p_cursor, '|', 1)::double precision);
    v_cur_id := split_part(p_cursor, '|', 2)::uuid;
  end if;

  select coalesce(jsonb_agg(public.private_message_vm(to_jsonb(pm), v_viewer) order by pm.created_at desc, pm.id desc), '[]'::jsonb)
    into v_items
    from (
      select m.* from public.private_messages m
       where m.conversation_id = p_conversation_id
         and (v_cur_ts is null or (m.created_at, m.id) < (v_cur_ts, v_cur_id))
       order by m.created_at desc, m.id desc
       limit v_limit
    ) pm;

  select m.created_at, m.id into v_last
    from public.private_messages m
   where m.conversation_id = p_conversation_id
     and (v_cur_ts is null or (m.created_at, m.id) < (v_cur_ts, v_cur_id))
   order by m.created_at desc, m.id desc
   limit 1 offset v_limit - 1;

  if v_last.id is not null and jsonb_array_length(v_items) >= v_limit then
    v_next := extract(epoch from v_last.created_at)::text || '|' || v_last.id::text;
  end if;

  return jsonb_build_object('items', v_items, 'nextCursor', v_next);
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. privateChat.send
--    Inserta la fila y nada mas: la emision no es de este dominio.
-- ---------------------------------------------------------------------------
create or replace function public.private_chat_send(
  p_conversation_id uuid,
  p_client_id text,
  p_content text,
  p_reply_to_message_id uuid,
  p_client_mutation_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor     uuid := auth.uid();
  v_counter   uuid;
  v_content   text;
  v_row       public.private_messages%rowtype;
  v_limit     integer;
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;

  if not public.is_eligible(v_actor) then
    raise exception 'ONBOARDING_REQUIRED';
  end if;

  if not exists (select 1 from public.conversation_members m
                  where m.conversation_id = p_conversation_id
                    and m.user_id = v_actor and m.left_at is null) then
    raise exception 'NOT_FOUND: conversacion';
  end if;

  select m.user_id into v_counter
    from public.conversation_members m
   where m.conversation_id = p_conversation_id
     and m.user_id <> v_actor and m.left_at is null
   limit 1;

  if v_counter is null then
    raise exception 'CONFLICT: la conversacion no tiene contraparte';
  end if;

  if public.safety_blocked_between(v_actor, v_counter) then
    raise exception 'BLOCKED';
  end if;

  if p_client_id is null or char_length(btrim(p_client_id)) < 8 then
    raise exception 'INVALID_INPUT: clientId';
  end if;

  v_content := nullif(btrim(coalesce(p_content, '')), '');
  if v_content is null then
    -- content es NOT NULL en Production y este gate no admite media:
    -- un mensaje sin texto no tiene representacion.
    raise exception 'INVALID_INPUT: contenido vacio';
  end if;

  -- TOPE DE CUERPO PRESTADO, DECLARADO:
  --   ProductRules NO tiene campo para la longitud de un mensaje privado.
  --   No se inventa un numero ni se crea un campo por inferencia: se usa
  --   commentBody.max, el unico tope de cuerpo que el owner fijo explicitamente
  --   (1..1000), y se falla cerrado en el valor MENOR conocido.
  --   OWNER_DECISION_REQUIRED si el producto quiere otro tope para chat.
  select comment_body_max into v_limit from public.product_rules where is_active;
  if char_length(v_content) > coalesce(v_limit, 1000) then
    raise exception 'INVALID_INPUT: contenido demasiado largo';
  end if;

  if p_reply_to_message_id is not null then
    if not exists (select 1 from public.private_messages pm
                    where pm.id = p_reply_to_message_id
                      and pm.conversation_id = p_conversation_id) then
      raise exception 'INVALID_INPUT: replyToMessageId fuera de la conversacion';
    end if;
  end if;

  -- Idempotencia por (conversacion, autor, client_id): el indice vivo manda.
  select * into v_row from public.private_messages
   where conversation_id = p_conversation_id
     and sender_id = v_actor
     and client_id = btrim(p_client_id)
   limit 1;

  if v_row.id is not null then
    return public.private_message_vm(to_jsonb(v_row), v_actor);
  end if;

  insert into public.private_messages (
    conversation_id, sender_id, content, client_id, reply_to_message_id
  ) values (
    p_conversation_id, v_actor, v_content, btrim(p_client_id), p_reply_to_message_id
  )
  on conflict (conversation_id, sender_id, client_id) where client_id is not null
  do nothing
  returning * into v_row;

  if v_row.id is null then
    select * into v_row from public.private_messages
     where conversation_id = p_conversation_id
       and sender_id = v_actor
       and client_id = btrim(p_client_id)
     limit 1;
  end if;

  if v_row.id is null then
    raise exception 'SERVICE_ERROR: mensaje no creado';
  end if;

  return public.private_message_vm(to_jsonb(v_row), v_actor);
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. markDelivered / markRead: envoltorios finos sobre la autoridad de recibos.
--    Ambos confirman, no prometen estado que no se haya escrito.
-- ---------------------------------------------------------------------------
create or replace function public.private_chat_mark_delivered(
  p_conversation_id uuid,
  p_message_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;
  perform public.mark_private_message_receipts(p_conversation_id, p_message_ids, false);
  return jsonb_build_object('confirmed', true);
end;
$$;

create or replace function public.private_chat_mark_read(
  p_conversation_id uuid,
  p_message_ids uuid[]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null then raise exception 'AUTH_REQUIRED'; end if;
  perform public.mark_private_message_receipts(p_conversation_id, p_message_ids, true);
  return jsonb_build_object('confirmed', true);
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Privilegios
--    La tabla de recibos no se expone al cliente: solo las RPC.
-- ---------------------------------------------------------------------------
alter table public.private_message_receipts enable row level security;
revoke all on table public.private_message_receipts from public, anon, authenticated;
grant all  on table public.private_message_receipts to service_role;

revoke all on function public.private_message_vm(jsonb, uuid) from public, anon;
revoke all on function public.private_chat_get_messages(uuid, integer, text) from public, anon;
revoke all on function public.private_chat_send(uuid, text, text, uuid, text) from public, anon;
revoke all on function public.private_chat_mark_delivered(uuid, uuid[]) from public, anon;
revoke all on function public.private_chat_mark_read(uuid, uuid[]) from public, anon;

grant execute on function public.private_chat_get_messages(uuid, integer, text) to authenticated, service_role;
grant execute on function public.private_chat_send(uuid, text, text, uuid, text) to authenticated, service_role;
grant execute on function public.private_chat_mark_delivered(uuid, uuid[]) to authenticated, service_role;
grant execute on function public.private_chat_mark_read(uuid, uuid[]) to authenticated, service_role;

commit;

-- ============================================================================
-- POSTRUN (no se ejecuta aqui):
--   A) Reutilizacion verificable de la autoridad de recibos:
--        select count(*) from pg_proc
--         where proname='mark_private_message_receipts';   -- exactamente 1
--   B) Monotonia: marcar read y despues delivered NO borra read_at.
--   C) Reply fuera de la conversacion -> INVALID_INPUT.
--   D) Notificaciones: send NO escribe en public.notifications:
--        select count(*) from public.notifications
--         where created_at > <t0>;   -- 0 por este RPC
-- ============================================================================

-- <<< END ART08 <<<

-- ============================================================================
-- PASO 8b · ACL DE LAS DOS FUNCIONES QUE SÓLO EXISTEN EN EL QA
--          (SQL NUEVO DE ESTE GATE — no ejecutado todavía)
--
-- Por qué existe este paso:
--   `get_or_create_direct_conversation(uuid)` (ART07) y
--   `mark_private_message_receipts(uuid,uuid[],boolean)` (ART08) se crean con
--   `execute $ddl$ ... $ddl$` y NO llevan REVOKE/GRANT: se quedan con el ACL por
--   defecto de Postgres, que da EXECUTE a PUBLIC (y por tanto a anon).
--   En Production ambas existen ya con su ACL propia; en un QA creado aquí
--   nacerían sin cerrar. Este paso las deja como el resto de RPC del paquete.
--
-- Es el ÚNICO SQL del paquete que toca privilegios de funciones, y sólo de dos
-- funciones que el propio paquete acaba de crear.
-- ============================================================================
do $$
begin
  if to_regprocedure('public.get_or_create_direct_conversation(uuid)') is not null then
    revoke all on function public.get_or_create_direct_conversation(uuid) from public, anon;
    grant execute on function public.get_or_create_direct_conversation(uuid) to authenticated, service_role;
  end if;

  if to_regprocedure('public.mark_private_message_receipts(uuid, uuid[], boolean)') is not null then
    revoke all on function public.mark_private_message_receipts(uuid, uuid[], boolean) from public, anon;
    grant execute on function public.mark_private_message_receipts(uuid, uuid[], boolean) to authenticated, service_role;
  end if;

  raise notice 'P0_DIFF_ACL_OK: las dos funciones dinámicas quedan sin EXECUTE para anon';
end $$;

-- ============================================================================
-- PASO 9 · POSTCONDICIONES (SQL NUEVO DE ESTE GATE — no ejecutado todavía)
-- Comprueba que está lo que el paquete debía dejar. Si falta algo, avisa.
-- NO verifica políticas/RLS/grants/triggers: eso lo hace el verifier READ ONLY.
-- ============================================================================
do $$
declare
  v_fail text[] := '{}';
  v_t    text;
begin
  foreach v_t in array array[
    'product_rules','blocks','reports','presence_leases','onboarding_policy_receipts',
    'profile_privacy','private_requests','private_message_receipts'
  ] loop
    if to_regclass('public.' || v_t) is null then v_fail := v_fail || ('falta tabla ' || v_t); end if;
  end loop;

  if to_regprocedure('public.app_get_rules()') is null then v_fail := v_fail || 'falta app_get_rules()'; end if;
  if to_regprocedure('public.photo_get_rules()') is null then v_fail := v_fail || 'falta photo_get_rules()'; end if;
  if to_regprocedure('public.person_card(uuid)') is null then v_fail := v_fail || 'falta person_card(uuid)'; end if;
  if to_regprocedure('public.requests_send(uuid, text, text)') is null then v_fail := v_fail || 'falta requests_send(uuid,text,text)'; end if;
  if to_regprocedure('public.private_chat_send(uuid, text, text, uuid, text)') is null then v_fail := v_fail || 'falta private_chat_send(...)'; end if;
  if to_regprocedure('public.get_or_create_direct_conversation(uuid)') is null then v_fail := v_fail || 'falta get_or_create_direct_conversation(uuid)'; end if;

  -- columnas que el paquete añade a tablas preexistentes
  if not exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='conversations' and column_name='direct_key') then
    v_fail := v_fail || 'falta conversations.direct_key';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='private_messages' and column_name='client_id') then
    v_fail := v_fail || 'falta private_messages.client_id';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='private_messages' and column_name='reply_to_message_id') then
    v_fail := v_fail || 'falta private_messages.reply_to_message_id';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='profiles' and column_name='bio') then
    v_fail := v_fail || 'falta profiles.bio';
  end if;
  if not exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='profiles' and column_name='city') then
    v_fail := v_fail || 'falta profiles.city';
  end if;

  -- el paquete NO debe haber creado productores de notificacion sobre private_requests
  if exists (
    select 1 from pg_trigger t join pg_proc p on p.oid = t.tgfoid
     where t.tgrelid = 'public.private_requests'::regclass
       and not t.tgisinternal and p.prosrc ~* 'notifications'
  ) then
    v_fail := v_fail || 'hay un productor de notificaciones en private_requests (debe venir de su propio gate)';
  end if;

  -- el defecto 42702 no puede reaparecer: la funcion tiene que traer el pragma
  if not exists (
    select 1 from pg_proc
     where pronamespace = 'public'::regnamespace
       and proname = 'get_or_create_direct_conversation'
       and prosrc ~* 'variable_conflict'
  ) then
    v_fail := v_fail || 'get_or_create_direct_conversation sin #variable_conflict: el 42702 vuelve al aceptar una solicitud';
  end if;

  -- paso 8b: anon no puede ejecutar las dos funciones dinamicas
  if has_function_privilege('anon', 'public.get_or_create_direct_conversation(uuid)', 'EXECUTE') then
    v_fail := v_fail || 'anon puede ejecutar get_or_create_direct_conversation';
  end if;
  if has_function_privilege('anon', 'public.mark_private_message_receipts(uuid, uuid[], boolean)', 'EXECUTE') then
    v_fail := v_fail || 'anon puede ejecutar mark_private_message_receipts';
  end if;

  if array_length(v_fail, 1) > 0 then
    raise exception 'P0_DIFF_POSTCONDICIONES_FALLAN: %', array_to_string(v_fail, ' | ');
  end if;

  raise notice 'P0_DIFF_POSTCONDICIONES_OK';
end $$;

-- ============================================================================
-- FIN DEL PAQUETE
-- Después de ejecutar (si se autoriza), correr:
--   V2_P0_EXISTING_QA_DIFFERENTIAL_VERIFIER_R1.sql   (READ ONLY)
-- ============================================================================
