# V2_QA_MESSAGES_SCHEMA_PRINCIPAL500_RECONCILIATION_R1

- **Fecha:** 2026-11-03
- **Agente:** MORADO / AGENTE 2
- **Target:** `lbabocnkvdxjuddbaarn` (QA)
- **Production:** `uvggszuvxdrdbaaedqyr` — **ABSOLUTAMENTE PROHIBIDA / NO CONTACTADA**
- **Veredicto:** `QA_MESSAGES_SCHEMA_RECONCILED_FOR_PRINCIPAL500`
- **Bloqueo:** `NONE`

## Contexto

CIAN detuvo `V2_PRINCIPAL500_QA_IMPORT_EXECUTION_R1` antes de escribir nada porque
el executor congelado envía `client_id` en cada fila y el verifier R2 consulta
`messages.is_historical`, pero QA no tenía esas columnas. Este gate auditó el
contrato canónico real de `public.messages` y reparó QA únicamente con el
schema canónico.

La foundation anterior permanece `REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN`: sus
columnas de importación (`legacy_source`, `legacy_message_id`,
`historical_author`, `reply_to_id`, `import_batch`, `imported_at`) siguen
presentes y el verifier post-reparación las confirmó 4/4. Este gate **no la
invalida**.

## Decisiones

| Columna | Clasificación | Acción | Estado |
|---|---|---|---|
| `client_id` | `CANONICAL_REQUIRED` | Añadir `text` + check de longitud + índice único parcial | RESUELTO |
| `edited_at` | `CANONICAL_REQUIRED` | Añadir `timestamptz` | RESUELTO |
| `is_historical` | `R2_VERIFIER_CONTRACT_DRIFT` | **NO añadir** a `messages`; CIAN debe corregir el verifier R2 | ABIERTO (CIAN) |

## Ejecución

El Owner ejecutó una sola vez `QA_SCHEMA_REPAIR_CANDIDATE.sql` en el SQL Editor
de QA:

```text
Éxito. No se devolvió ninguna fila.
```

Después ejecutó `QA_SCHEMA_REPAIR_VERIFIER.sql`: **17 checks, 12 PASS, 5 INFO,
0 FAIL**. El agente no re-ejecutó nada y corroboró en read-only vía PostgREST.

## Estado de QA

```text
MESSAGES_COLUMNS_PRE   = 17
MESSAGES_COLUMNS_POST  = 19
SCHEMA_REPAIR_REQUIRED = YES
SCHEMA_REPAIR_EXECUTED = YES (Owner, 1 ejecución)

MESSAGES_TOTAL         = 0
PRINCIPAL_MESSAGES     = 0
PROFILES_TOTAL         = 36
OPIN_POSTS             = 0
OPIN_COMMENTS          = 0
DUPLICATE_CLIENT_KEYS  = 0

DATA_ROWS_CHANGED      = 0
QA_CHANGED             = YES
PRODUCTION_CHANGED     = NO
```

## Artefactos

| Archivo | Contenido |
|---|---|
| `MESSAGES_SCHEMA_PRE.md` | Snapshot read-only previo (17 columnas) — no modificado |
| `CANONICAL_COLUMN_CONTRACT.md` | Contrato canónico completo de `messages` |
| `CLIENT_ID_DECISION.md` | Evidencia y decisión sobre `client_id` |
| `IS_HISTORICAL_DECISION.md` | Evidencia y decisión sobre `is_historical` |
| `EDITED_AT_DECISION.md` | Evidencia y decisión sobre `edited_at` |
| `QA_SCHEMA_REPAIR_CANDIDATE.sql` | Reparación aditiva fail-closed — ejecutada por el Owner |
| `QA_SCHEMA_REPAIR_VERIFIER.sql` | Verificador read-only — 17/17 sin FAIL |
| `QA_SCHEMA_REPAIR_ROLLBACK.sql` | Rollback de emergencia — no ejecutado |
| `EXECUTION_RESULT.md` | Ejecución real y validación del verifier |
| `MESSAGES_SCHEMA_POST.md` | Snapshot post (19 columnas) |
| `STATUS.json` | Estado estructurado |
| `SHA256SUMS.txt` | Checksums del paquete |

## Siguiente acción

```text
NEXT_EXACT_ACTION =
CIAN_RECONCILE_R2_VERIFIER_THEN_RERUN_PRINCIPAL500_QA_IMPORT
```

El schema QA ya cumple el contrato canónico de 19 columnas. El siguiente paso
pertenece a CIAN: corregir la consulta `is_historical` de su verifier R2 y luego
reintentar el import de Principal500. Este gate no modifica el executor, el
adapter, el corpus, el plan ni el runbook R2.

## Fuera de alcance

```text
PRINCIPAL500_IMPORT   = NO
OPIN_IMPORT           = NO
NORMS                 = NO
PRODUCTION            = NO
DEPLOY                = NO
PUSH                  = NO
CIAN_EXECUTOR_CHANGED = NO
R2_RUNBOOK_CHANGED    = NO
```

## Nota de seguridad

Sin secretos, tokens, claves ni `.env` en el paquete. `preserved/` está ignorado
por git.
