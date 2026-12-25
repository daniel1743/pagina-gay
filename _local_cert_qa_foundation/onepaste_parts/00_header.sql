-- ============================================================================
-- CHACTIVO V2 · AGENTE 2
-- V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_OWNER_ONEPASTE_R1
-- (+ FIXTURE_CLEANUP_R1: limpieza de fixtures al final, foundation intacta)
--
-- DESTINO:    QA canónico lbabocnkvdxjuddbaarn (SOLO QA)
-- PRODUCCIÓN: PROHIBIDO. Este archivo aborta si detecta un esquema de Production.
--
-- QUÉ HACE (un solo pegado, sin cambiar ninguna lógica certificada):
--   1. APPLY
--   2. VERIFIER read-only (pre-fixtures)
--   3. FIXTURES
--   4. PROOFS
--   5. VERIFIER read-only (final)
--   6. FIXTURE CLEANUP      (sólo si 4 y 5 pasaron; borra SOLO lo del gate)
--   7. POST-CLEANUP VERIFIER (fixtures a cero + foundation intacta)
--
-- Las secciones 1, 3, 4 y 5 son COPIA LITERAL de los archivos certificados en
-- V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1 (APPLY, FIXTURES, PROOFS, VERIFIER).
-- Cada bloque va entre marcadores BEGIN_EMBED / END_EMBED con su SHA-256; el
-- archivo ONEPASTE_EMBEDDED_SHA256.txt permite comprobar que no se alteró nada.
-- Las etapas 6 y 7 son código nuevo de empaquetado: no tocan esquema, RLS ni
-- políticas, y no están dentro de ningún bloque embebido.
--
-- CÓMO USARLO
--   SQL Editor de QA > rol `postgres` > pegar TODO este archivo > ejecutar UNA vez.
--   Resultado esperado: tabla RESULTADO_ONEPASTE con
--     FINAL_VERDICT = V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_CERTIFIED_CLEAN
--
-- Al terminar, QA queda con la FOUNDATION aplicada (esquema, RLS, ledger,
-- columnas legacy, sala principal activa) y SIN filas de fixture sintético.
--
-- ROLLBACK COMPLETO (emergencia, NO limpieza normal): se mantiene aparte,
--   QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_ROLLBACK.sql
-- ============================================================================


-- ============================================================================
-- ETAPA 0 · GUARDA DE DESTINO (antes de tocar nada)
-- ============================================================================
do $$
begin
  if to_regclass('public.onboarding_completions') is null then
    raise exception 'ONEPASTE_ABORT: no es el QA canónico (falta onboarding_completions)';
  end if;

  if to_regclass('public.auth_identity_links') is not null then
    raise exception 'ONEPASTE_ABORT: este destino parece Production; sólo QA está autorizado';
  end if;

  raise notice 'ONEPASTE_GUARD_OK: destino QA verificado';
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

