-- ============================================================================
-- CHACTIVO V2 · MORADO / AGENTE 2
-- V2_QA_MESSAGES_SCHEMA_PRINCIPAL500_RECONCILIATION_R1
-- QA_SCHEMA_REPAIR_CANDIDATE
--
-- DESTINO: QA canónico lbabocnkvdxjuddbaarn (SOLO QA)
-- PRODUCCIÓN: uvggszuvxdrdbaaedqyr — PROHIBIDA.
--
-- CAMBIO MÍNIMO Y ADITIVO:
--   * messages.client_id text            (canónico: migración 002 + 040)
--   * messages.edited_at timestamptz     (canónico: migración 002 + 040)
--   * messages_client_id_check           (check canónico de longitud, 002)
--   * messages_room_author_client_uidx   (índice único parcial canónico, 040)
--
-- NO AÑADE messages.is_historical:
--   no es parte del contrato canónico de messages; es una expectativa
--   obsoleta del verifier R2 (R2_VERIFIER_CONTRACT_DRIFT). Ver
--   IS_HISTORICAL_DECISION.md.
--
-- NO toca filas, datos, RLS, políticas, executor, corpus ni Production.
-- ADD COLUMN nullable sin default no reescribe filas.
--
-- EJECUTAR UNA SOLA VEZ en el SQL Editor de QA, rol postgres.
-- ============================================================================

begin;

set local lock_timeout = '15s';
set local statement_timeout = '120s';

do $$
declare
  v_missing   text[] := '{}';
  v_has_client boolean;
  v_has_edited boolean;
  v_total     bigint;
begin
  -- 1. Marcador de QA
  if to_regclass('public.onboarding_completions') is null then
    raise exception 'REPAIR_ABORT: no es QA (falta public.onboarding_completions)';
  end if;

  -- 2. Marcador de Production: debe estar ausente
  if to_regclass('public.auth_identity_links') is not null then
    raise exception 'REPAIR_ABORT: este destino parece Production (auth_identity_links presente); sólo QA está autorizado';
  end if;

  -- 3. Objetos requeridos
  if to_regclass('public.messages') is null then
    v_missing := v_missing || 'public.messages';
  end if;
  if to_regclass('public.profiles') is null then
    v_missing := v_missing || 'public.profiles';
  end if;
  if to_regclass('public.onboarding_policy_receipts') is null then
    v_missing := v_missing || 'public.onboarding_policy_receipts';
  end if;
  if array_length(v_missing, 1) is not null then
    raise exception 'REPAIR_ABORT: faltan objetos de QA: %', array_to_string(v_missing, ', ');
  end if;

  -- 4. La foundation debe estar aplicada
  if (select count(*) from information_schema.columns
       where table_schema = 'public' and table_name = 'messages'
         and column_name in ('legacy_source','legacy_message_id','historical_author','reply_to_id')) <> 4 then
    raise exception 'REPAIR_ABORT: foundation de messages no aplicada (faltan columnas legacy)';
  end if;

  -- 5. Estado de las dos columnas canónicas: o ambas ausentes, o ambas presentes
  select exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'messages' and column_name = 'client_id'
  ) into v_has_client;

  select exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'messages' and column_name = 'edited_at'
  ) into v_has_edited;

  if v_has_client and v_has_edited then
    raise exception 'REPAIR_ABORT: client_id y edited_at ya existen; reparación ya aplicada (no-op)';
  end if;
  if v_has_client <> v_has_edited then
    raise exception 'REPAIR_ABORT: estado parcial (client_id=%, edited_at=%); revisar antes de reparar',
      v_has_client, v_has_edited;
  end if;

  -- 6. No se debe añadir is_historical a messages
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'messages' and column_name = 'is_historical'
  ) then
    raise exception 'REPAIR_ABORT: messages.is_historical existe; contrato inesperado (revisar)';
  end if;

  select count(*) into v_total from public.messages;
  raise notice 'REPAIR_PRE: messages_total=%', v_total;
end $$;

-- 7. Columnas canónicas (nullable, sin default: no reescribe filas)
alter table public.messages
  add column client_id text,
  add column edited_at timestamptz;

-- 8. Check canónico de longitud de client_id (migración 002)
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.messages'::regclass
      and conname = 'messages_client_id_check'
  ) then
    alter table public.messages
      add constraint messages_client_id_check
      check (client_id is null or char_length(client_id) between 8 and 160);
  end if;
end $$;

-- 9. Preflight fail-closed de duplicados antes del índice único
do $$
declare
  v_dups bigint;
begin
  select count(*) into v_dups
  from (
    select 1
    from public.messages
    where author_id is not null and client_id is not null
    group by room_id, author_id, client_id
    having count(*) > 1
  ) d;

  if v_dups > 0 then
    raise exception 'REPAIR_ABORT: A52_DUPLICATE_MESSAGE_CLIENT_KEYS=%', v_dups;
  end if;
end $$;

-- 10. Índice único parcial canónico (migración 040)
create unique index if not exists messages_room_author_client_uidx
  on public.messages (room_id, author_id, client_id)
  where client_id is not null;

do $$
declare
  v_total bigint;
begin
  select count(*) into v_total from public.messages;
  raise notice 'REPAIR_POST: messages_total=%', v_total;
  raise notice 'REPAIR_OK: messages.client_id + messages.edited_at + índice canónicos añadidos; is_historical NO añadido';
end $$;

commit;
