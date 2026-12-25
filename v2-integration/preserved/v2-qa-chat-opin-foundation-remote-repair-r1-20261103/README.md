# V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_REMOTE_REPAIR_R1

- **Estado:** `REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN`
- **Fecha de cierre:** 2026-11-03
- **Agente:** MORADO / AGENTE 2
- **Veredicto del artefacto:** `V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIRED_CLEAN`

## Target y alcance

| Campo | Valor |
|---|---|
| Proyecto QA autorizado | `lbabocnkvdxjuddbaarn` |
| Proyecto Production | `uvggszuvxdrdbaaedqyr` — **ABSOLUTAMENTE PROHIBIDO / NO TOCADO** |
| Artefacto | `QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql` |
| SHA-256 del artefacto | `e9f42067f4897679b959837e9f91c5630f639f63547a3e052893c18e9c11ac22` |
| Reparación ejecutada | SÍ — una sola vez |
| Ejecutor | Owner, manualmente en el SQL Editor de QA (rol `postgres`) |
| Ejecución por el agente | NO (sin canal SQL disponible en el entorno) |

## Procedencia de la evidencia

El Owner ejecutó el artefacto **una sola vez** en el SQL Editor del proyecto QA
`lbabocnkvdxjuddbaarn`. La salida fue entregada al agente y se registra
**literalmente** en `REPAIR_EXECUTION_OUTPUT.txt`.

El agente **no** ejecutó SQL remoto, **no** re-ejecutó el artefacto y **no**
modificó el hash ni reconstruyó el SQL. La corroboración independiente del
estado final se hizo **solo lectura** vía PostgREST con `service_role` sobre el
mismo target QA.

## Resultado real entregado por el Owner

| key | value |
|---|---|
| REPAIR_RESULT | COMMITTED |
| FIXTURES_RESULT | COMMITTED |
| PROOFS_PASS_COUNT | 19 |
| PROOFS_FAIL_COUNT | 0 |
| VERIFIER_PASS_COUNT | 38 |
| VERIFIER_FAIL_COUNT | 0 |
| PRINCIPAL_ACTIVE | YES |
| OTHER_ROOMS_INACTIVE | YES |
| ANON_PARTICIPATION_BLOCKED | YES |
| INELIGIBLE_PARTICIPATION_BLOCKED | YES |
| HISTORICAL_AUTHOR_SUPPORTED | YES |
| IMPORT_LEDGER_READY | YES |
| FIXTURE_CLEANUP_RESULT | PASS |
| FIXTURE_ROWS_REMAINING | 0 |
| FIXTURE_RECEIPTS_REMAINING | 0 |
| FOUNDATION_PRESERVED_AFTER_CLEANUP | YES |
| FINAL_VERDICT | V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIRED_CLEAN |

La salida coincide con el contrato de 17 claves del artefacto certificado
(etapa 7, `RESULTADO_REPARACION`) y con la certificación local
(`evidence/29_repair_onepaste_run_certified.log`).

## Corroboración read-only independiente (PostgREST, 2026-11-03)

| Comprobación | Resultado |
|---|---|
| `messages` fixtures (`import_batch = fixtures-r1-messages`) | 0 |
| `opin_posts` fixtures (`fixtures-r1-opin`) | 0 |
| `opin_comments` fixtures (`fixtures-r1-comments`) | 0 |
| `import_ledger` fixtures (`like fixtures-r1%`) | 0 |
| Recibos de fixture U1/U2 | ninguno |
| Salas | `principal` activa; 6 salas no-principal inactivas y preservadas |
| Columnas foundation (`messages`, `opin_posts`, `opin_comments`, `import_ledger`) | presentes |

## Contenido del paquete

| Archivo | Contenido |
|---|---|
| `README.md` | Resumen del gate y procedencia |
| `PRECHECK.md` | SHA, identidad de destino, estado residual y guardas |
| `REPAIR_EXECUTION_OUTPUT.txt` | Salida literal entregada por el Owner |
| `PROOFS_RESULT.md` | PROOFS 19/0 y catálogo contractual |
| `VERIFIER_RESULT.md` | VERIFIER_FINAL 38/0 y catálogo contractual |
| `CLEANUP_RESULT.md` | Limpieza de fixtures |
| `POST_CLEANUP_RESULT.md` | Estado posterior a la limpieza |
| `FOUNDATION_OBJECT_MATRIX.md` | Objetos reales de la foundation |
| `RERUN_SAFETY.md` | Análisis de re-ejecución (sin rerun remoto) |
| `STATUS.json` | Estado estructurado |
| `SHA256SUMS.txt` | Checksums del paquete |

## Fuera de alcance (no ejecutado)

```text
PRINCIPAL500_IMPORT = NO
OPIN_IMPORT         = NO
NORMS               = NO (BLOCKED_OWNER_DECISION)
DEPLOY              = NO
PUSH                = NO
PRODUCTION_CHANGED  = NO
```

## Nota de seguridad

Este paquete no contiene secretos, tokens, claves ni archivos `.env`.
El directorio `preserved/` está ignorado por git en este repositorio.
