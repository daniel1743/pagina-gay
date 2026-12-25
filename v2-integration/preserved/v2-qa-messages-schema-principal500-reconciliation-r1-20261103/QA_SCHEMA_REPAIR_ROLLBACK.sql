-- ============================================================================
-- V2_QA_MESSAGES_SCHEMA_PRINCIPAL500_RECONCILIATION_R1
-- QA_SCHEMA_REPAIR_ROLLBACK
--
-- EMERGENCIA / DESHACER LA REPARACIÓN. No usar en operación normal.
-- Destino: QA lbabocnkvdxjuddbaarn SOLO.
--
-- Guardas fail-closed:
--   * Aborta si no es QA o si parece Production.
--   * Aborta si existe cualquier valor no nulo en client_id o edited_at
--     (no se destruyen datos).
--   * Sólo elimina lo añadido por el candidato:
--       - índice messages_room_author_client_uidx
--       - columna edited_at
--       - columna client_id (arrastra su check)
--
-- NOTA: al ejecutarse, la app dejará de poder insertar client_id / editar
-- mensajes hasta que se vuelva a aplicar el candidato.
-- ============================================================================

begin;

set local lock_timeout = '15s';

do $$
declare
  v_bad bigint;
begin
  if to_regclass('public.onboarding_completions') is null then
    raise exception 'ROLLBACK_ABORT: no es QA (falta public.onboarding_completions)';
  end if;

  if to_regclass('public.auth_identity_links') is not null then
    raise exception 'ROLLBACK_ABORT: este destino parece Production (auth_identity_links presente)';
  end if;

  if to_regclass('public.messages') is null then
    raise exception 'ROLLBACK_ABORT: falta public.messages';
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'messages' and column_name = 'client_id'
  ) then
    execute 'select count(*) from public.messages where client_id is not null' into v_bad;
    if v_bad > 0 then
      raise exception 'ROLLBACK_ABORT: messages.client_id tiene % valores no nulos; no se borra', v_bad;
    end if;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'messages' and column_name = 'edited_at'
  ) then
    execute 'select count(*) from public.messages where edited_at is not null' into v_bad;
    if v_bad > 0 then
      raise exception 'ROLLBACK_ABORT: messages.edited_at tiene % valores no nulos; no se borra', v_bad;
    end if;
  end if;
end $$;

drop index if exists public.messages_room_author_client_uidx;

alter table public.messages drop column if exists edited_at;
alter table public.messages drop column if exists client_id;

do $$
begin
  raise notice 'ROLLBACK_OK: eliminados messages.edited_at, messages.client_id y messages_room_author_client_uidx';
end $$;

commit;
