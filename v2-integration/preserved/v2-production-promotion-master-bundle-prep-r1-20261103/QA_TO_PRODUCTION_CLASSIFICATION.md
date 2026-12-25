# QA → PRODUCTION CLASSIFICATION

```text
GATE = V2_PRODUCTION_PROMOTION_MASTER_BUNDLE_PREP_R1
RULE = ningún TEST_FIXTURE, QA_ONLY o SUPERSEDED entra en la secuencia
```

## 1. Clases

| Clase | Significado | ¿Puede entrar en Production? |
|---|---|---|
| `QA_ONLY` | Sólo tiene sentido en QA: reparaciones QA, imports QA, evidencia, corpus | **NO** |
| `TEST_FIXTURE` | Datos, salas, actores o receipts creados para probar | **NO** |
| `READ_ONLY_VERIFIER` | Consulta el estado; no muta schema ni datos | Sí, sólo lectura |
| `PRODUCTION_CANDIDATE` | Cambio aditivo con preflight/verifier/rollback propios | Sí, tras autorización |
| `SUPERSEDED` | Reemplazado por un artefacto posterior | **NO** |

## 2. Clasificación de los artefactos del bundle

| ID | Artefacto | Clase | Justificación |
|---|---|---|---|
| PRE-01 | `PRODUCTION_CATALOG_READONLY.sql` | READ_ONLY_VERIFIER | Sólo consulta catálogo |
| PRE-02 | `V2_P0_MASTER_VERIFIER_R1_READ_ONLY.sql` | READ_ONLY_VERIFIER | Verificación agregada |
| PRE-03 | `V2_P0_VERIFIER_R1_READ_ONLY.sql` | READ_ONLY_VERIFIER | Verificación por unidad |
| PRE-04 | `PRODUCTION_VERIFIER_PLAN.md` | READ_ONLY_VERIFIER | Plan de comprobaciones |
| PRE-05 | `CATALOG_EXPECTED_OUTPUT.md` | READ_ONLY_VERIFIER | Interpretación del catálogo |
| PRE-06 | `PROMOTION_SEQUENCE_CANDIDATE.md` | READ_ONLY_VERIFIER | Secuencia de referencia |
| PRE-07 | `00_APPLY_ORDER.md` | READ_ONLY_VERIFIER | Orden P0 de referencia |
| — | `PRODUCTION_ORDER.md` (catalog prep) | READ_ONLY_VERIFIER | Orden histórico; contiene el desajuste corregido en P03G |
| PRIN-01 | M01 candidate | PRODUCTION_CANDIDATE | Aditivo, idempotente, rollback propio |
| PRIN-02 | M01 verifier | READ_ONLY_VERIFIER | Sólo lectura |
| PRIN-03 | M01 rollback | PRODUCTION_CANDIDATE | Sólo se usa si M01 se aplicó |
| PRIN-04 | M02 candidate | PRODUCTION_CANDIDATE | Aditivo; no recrea `client_id`/`edited_at` |
| PRIN-05 | M02 verifier | READ_ONLY_VERIFIER | Sólo lectura |
| PRIN-06 | M02 rollback | PRODUCTION_CANDIDATE | Sólo se usa si M02 se aplicó |
| PRIN-07 | M03 candidate | PRODUCTION_CANDIDATE | `profiles.email` nullable |
| PRIN-08 | M03 verifier | READ_ONLY_VERIFIER | Sólo lectura |
| PRIN-09 | M03 rollback | PRODUCTION_CANDIDATE | Sólo se usa si M03 se aplicó |
| PRIN-10 | M04 candidate | PRODUCTION_CANDIDATE | `access_restricted` con default |
| PRIN-11 | M04 verifier | READ_ONLY_VERIFIER | Sólo lectura |
| PRIN-12 | M04 rollback | PRODUCTION_CANDIDATE | Sólo se usa si M04 se aplicó |
| AUTH-01 | ART01 app rules | PRODUCTION_CANDIDATE | `product_rules` + función |
| AUTH-02 | ART05 onboarding | PRODUCTION_CANDIDATE | Requiere P1A + M04 + ART01 |
| AUTH-03 | Trigger de perfil | PRODUCTION_CANDIDATE | Requiere M03 + ART05; evidencia QA ausente |
| AUTH-04 | Verifier del trigger | READ_ONLY_VERIFIER | Sólo lectura |
| AUTH-05 | Rollback del trigger | PRODUCTION_CANDIDATE | Sólo si AUTH-03 se aplicó |
| PPS-01 | Privilegios de `profiles` | PRODUCTION_CANDIDATE | Grants por columna; requiere snapshot |
| PPS-02 | Verifier profile/safety | READ_ONLY_VERIFIER | Sólo lectura |
| PPS-03 | Rollback privilegios | PRODUCTION_CANDIDATE | Sólo si PPS-01 se aplicó |
| PPS-04 | Safety report target | PRODUCTION_CANDIDATE | Depende de ART01/ART02/ART05/M01/M04 |
| PPS-05 | Rollback safety target | PRODUCTION_CANDIDATE | Sólo si PPS-04 se aplicó |
| PPS-06 | ART02 safety | PRODUCTION_CANDIDATE | `blocks` + columnas target |
| PPS-07 | ART04 presence | PRODUCTION_CANDIDATE | Requerido por ART06 |
| PPS-08 | ART06 privacy | PRODUCTION_CANDIDATE | Requiere ART02 + ART04 + ART05 |
| PHOTO-01 | P1A canonical | PRODUCTION_CANDIDATE | Schema + buckets + RPC en una transacción |
| PHOTO-02 | P1C verifier | READ_ONLY_VERIFIER | 29 comprobaciones |
| PHOTO-03 | P1 rollback | PRODUCTION_CANDIDATE | Sólo si P1A se aplicó |
| PHOTO-04 | Worker production patch | PRODUCTION_CANDIDATE | Código; `git apply --check` obligatorio |
| PHOTO-05 | Type-safety patch | PRODUCTION_CANDIDATE | Código; aplicado localmente, no commiteado |
| PHOTO-06 | Worker MANIFEST | PRODUCTION_CANDIDATE | Descriptor de runtime |
| PHOTO-07 | Worker RUNBOOK | PRODUCTION_CANDIDATE | Procedimiento operativo |
| PHOTO-08 | systemd unit | PRODUCTION_CANDIDATE | Instalación en host |
| PHOTO-09 | env example | PRODUCTION_CANDIDATE | Sin secretos |
| PHOTO-10…20 | Scripts de runtime | PRODUCTION_CANDIDATE | Operación del worker |
| PHOTO-21 | P1B storage config | READ_ONLY_VERIFIER | SB1–SB7 |
| PHOTO-22 | Env contract | PRODUCTION_CANDIDATE | Contrato de variables |
| PHOTO-23 | systemd contract | PRODUCTION_CANDIDATE | Contrato de unidad |
| PHOTO-24 | Block invalidation plan | READ_ONLY_VERIFIER | Plan de prueba; no certificado |
| PHOTO-25 | P1 promotion order | READ_ONLY_VERIFIER | Orden P1 de referencia |
| SUP-01 | PHOTO_CORE candidate | SUPERSEDED | Reemplazado por PHOTO-01 |
| SUP-02 | WORKER_PRODUCTION_PATCH | SUPERSEDED | Reemplazado por PHOTO-04 (2 bytes de espacios) |
| SUP-03 | ART03 photo rules | SUPERSEDED | Reemplazado por PHOTO-01 |

## 3. Conteo

```text
PRODUCTION_CANDIDATE = 40
READ_ONLY_VERIFIER   = 18
QA_ONLY              = 0 (en el bundle)
TEST_FIXTURE         = 0 (en el bundle)
SUPERSEDED           = 3
TOTAL_REFERENCIADO   = 61
```

## 4. Material excluido de Production

Estos elementos **no son artefactos del bundle** y no se clasifican como
promovibles. Se listan para que no se confundan con candidatos:

| Material | Por qué no entra |
|---|---|
| Principal500 QA import (corpus, executor, adapter, tests) | `QA_ONLY`; es un import de QA |
| OPIN historical import | `QA_ONLY`; corpus histórico |
| `QA_SCHEMA_REPAIR_*` | `QA_ONLY`; reparación de QA ya ejecutada |
| `QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql` | `QA_ONLY`; foundation de QA |
| QA receipts / `AI_PRINCIPAL_QA_EVIDENCE.json` / proof rows | `QA_ONLY`; evidencia, no schema |
| Fixtures de salas `qa-room-*`, actores desechables | `TEST_FIXTURE` |
| Norms draft / legal text / public copy | Decisión de Owner, no SQL |
| `supabase/migrations/202608270001…040` | No certificadas para Production; el ledger las marca `REQUIRES_RECONCILIATION` |
| `SOCIAL` / `REQUESTS` / `PRIVATE_CHAT` (ART07/08) | Fuera de este bundle |

## 5. Regla de promoción

Un artefacto sólo puede pasar a `PRODUCTION_CANDIDATE` ejecutable si:

1. Está listado con SHA-256 vigente en `ARTIFACT_HASH_MATRIX.md`.
2. Tiene preflight, verifier y rollback propios.
3. Su dependencia está aplicada y verificada, o es P00.
4. El Owner autorizó la ventana (`PRODUCTION_AUTHORIZATION_PENDING` resuelto).

Ningún `QA_ONLY`, `TEST_FIXTURE` o `SUPERSEDED` cumple estos criterios.
