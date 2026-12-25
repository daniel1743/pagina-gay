-- ============================================================================
-- CHACTIVO V2 · AGENTE 2
-- V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_REPAIR_ONEPASTE_R1
--
-- QUÉ ES
--   Reparación de compatibilidad de fixtures sobre una QA que YA tiene la
--   foundation aplicada y los fixtures del gate sin limpiar. Corrige la causa
--   diagnosticada: la `is_eligible()` viva de QA deriva de
--   `onboarding_requirement_state()`, que exige filas en
--   `onboarding_policy_receipts`; el fixture antiguo no las creaba.
--
-- DESTINO:    QA canónico lbabocnkvdxjuddbaarn (SOLO QA)
-- PRODUCCIÓN: PROHIBIDA. El archivo aborta si detecta un esquema de Production.
--
-- QUÉ HACE (un solo pegado, sin cambiar ninguna lógica ya certificada):
--   1. GUARDA DE DESTINO + PRECONDICIÓN DE ESTADO (fail-closed)
--   2. FIXTURES reparado (idempotente: alinea el perfil y crea el recibo)
--   3. PROOFS reparadas (P08c exige filas insertadas reales)
--   4. VERIFIER read-only FINAL
--   5. FIXTURE CLEANUP      (sólo si 3 y 4 pasaron; borra SOLO lo del gate)
--   6. POST-CLEANUP VERIFIER (fixtures a cero + foundation intacta)
--   7. RESULTADO
--
-- NO incluye APPLY: la foundation ya está aplicada y verificada en QA.
-- NO incluye VERIFIER_PRE: con los fixtures ya presentes no describiría el
--   estado previo, y no se toca el esquema.
--
-- Los bloques FIXTURES, PROOFS y VERIFIER son COPIA LITERAL de los archivos
-- certificados del paquete, entre marcadores BEGIN_EMBED / END_EMBED con su
-- SHA-256. Las etapas 1, 5, 6 y 7 son empaquetado: no tocan esquema, RLS,
-- políticas ni contenido real.
--
-- CÓMO USARLO
--   SQL Editor de QA > rol `postgres` > pegar TODO este archivo > ejecutar UNA vez.
--   Resultado esperado: tabla RESULTADO_REPARACION con
--     FINAL_VERDICT = V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIRED_CLEAN
--
-- Al terminar, QA queda con la FOUNDATION aplicada y SIN fixtures sintéticos.
-- Ejecutarlo sobre una QA ya limpia aborta con REPAIR_ABORT: no hay nada que
-- reparar y este archivo no es el one-paste completo.
--
-- ROLLBACK COMPLETO (emergencia, NO limpieza normal), por separado:
--   QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_ROLLBACK.sql
-- ============================================================================


-- ============================================================================
-- ETAPA 0 · GUARDA DE DESTINO Y PRECONDICIÓN DE ESTADO (antes de tocar nada)
--
-- El estado esperado es el residual exacto que dejó el one-paste anterior:
--   foundation aplicada + 20 mensajes / 10 posts / 2 comentarios / 32 ledger
--   de fixture + 0 recibos de fixture.
-- Si cualquier cosa no cuadra, REPAIR_ABORT: no se improvisa.
-- ============================================================================
do $$
declare
  v_m int;
  v_o int;
  v_c int;
  v_l int;
  v_r int;
begin
  -- Destino
  if to_regclass('public.onboarding_completions') is null then
    raise exception 'REPAIR_ABORT: no es el QA canónico (falta onboarding_completions)';
  end if;

  if to_regclass('public.auth_identity_links') is not null then
    raise exception 'REPAIR_ABORT: este destino parece Production; sólo QA está autorizado';
  end if;

  -- El modelo de elegibilidad que se repara tiene que existir
  if to_regclass('public.onboarding_policy_receipts') is null then
    raise exception 'REPAIR_ABORT: falta onboarding_policy_receipts (modelo de elegibilidad de QA)';
  end if;

  -- Foundation aplicada
  if to_regclass('public.import_ledger') is null
     or to_regclass('public.opin_comments') is null
     or (select count(*) from information_schema.columns
          where table_schema = 'public' and table_name = 'messages'
            and column_name in ('legacy_source','legacy_message_id','historical_author','reply_to_id')) <> 4
     or (select count(*) from information_schema.columns
          where table_schema = 'public' and table_name = 'opin_posts'
            and column_name in ('legacy_source','legacy_post_id','is_historical','expires_at')) <> 4 then
    raise exception 'REPAIR_ABORT: la foundation no está aplicada (faltan tablas/columnas de APPLY)';
  end if;

  -- Estado residual exacto
  select count(*) into v_m from public.messages      where import_batch = 'fixtures-r1-messages';
  select count(*) into v_o from public.opin_posts    where import_batch = 'fixtures-r1-opin';
  select count(*) into v_c from public.opin_comments where import_batch = 'fixtures-r1-comments';
  select count(*) into v_l from public.import_ledger where import_batch like 'fixtures-r1%';
  select count(*) into v_r from public.onboarding_policy_receipts
   where user_id in ('11111111-1111-4111-8111-111111111111',
                     '22222222-2222-4222-8222-222222222222');

  if not (v_m = 20 and v_o = 10 and v_c = 2 and v_l = 32 and v_r = 0) then
    raise exception 'REPAIR_ABORT: estado inesperado (messages=%, posts=%, comments=%, ledger=%, receipts=%). Se esperaba 20/10/2/32/0.',
      v_m, v_o, v_c, v_l, v_r;
  end if;

  raise notice 'REPAIR_GUARD_OK: destino QA y estado residual verificados (20/10/2/32/0)';
end $$;


-- ============================================================================
-- ETAPA 0b · MARCADORES DE EJECUCIÓN (sesión)
-- ============================================================================
create temp table if not exists pg_temp.r1_onepaste_stage (
  stage text primary key,
  pass  int,
  fail  int,
  skip  int
) on commit preserve rows;

create temp table if not exists pg_temp.r1_onepaste_out (
  ord int,
  k   text,
  v   text
) on commit preserve rows;


-- ============================================================================
-- ETAPA 1 · FIXTURES REPARADO
-- Esperado: COMMIT (repone el perfil y crea el recibo de onboarding de U1)
-- ============================================================================
