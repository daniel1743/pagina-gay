# V2 · AUDITORÍA DE CLASIFICACIÓN SQL — QA vs PRODUCTION — R1

**Gate:** `V2_MASTER_IMPLEMENTATION_COVERAGE_AUDIT_R1` · **Modo:** READ_ONLY · **Fecha:** 2026-10-29
**QA:** `lbabocnkvdxjuddbaarn` (20 caracteres) · **Production:** `uvggszuvxdrdbaaedqyr`
**Regla aplicada:** *nunca* se infiere «ejecutado» por el nombre. Sólo se acepta un recibo con campo explícito.

---

## 1 · Distribución medida

| Ubicación | Archivos `.sql` |
|---|---:|
| **Raíz del repo** | **102** |
| `supabase/migrations` | 39 |
| `v2-integration/preserved/**` | 132 |
| `R2_EVIDENCE` + `R2_PUBLIC_USERS_EVIDENCE` + `R2_3_F1_EVIDENCE` | 30 |
| `supabase/preflight`, `supabase/functions`, `push-architecture`, `documentacion_md` | 6 |
| `v2-integration/approved` | **0** |
| **Total (sin `node_modules`)** | **311** |

**Hecho de gobierno:** el frontend canónico no contiene SQL. Correcto por diseño; también significa que **nada** en `approved/` puede validar el estado del backend que consume.

---

## 2 · Clasificación de los 102 SQL de raíz

| Cluster | N | Clasificación | Evidencia |
|---|---:|---|---|
| `V2_NOTIFICATIONS_*` | 19 | QA_ONLY / READ_ONLY_VERIFIER / PRODUCTION_CANDIDATE | Header explícito por archivo; paquetes de Production dicen `NOT_AUTHORIZED_FOR_EXECUTION` |
| `V2_MODERATION_*` | 11 | R2 = QA_ONLY (vigente), R1 = SUPERSEDED, VERIFIER = READ_ONLY | Header explícito |
| `V2_P0_*` | 10 | QA_ONLY | Header: «PROHIBIDO en Production» |
| `R2_5_STAGE_A_SAFE_BACKEND_SURFACES_*` | 6 | V3 = PRODUCTION_CANDIDATE **ejecutado**; V1/V2 SUPERSEDED | `R2_5_STAGE_A_V3_PRODUCTION_APPLY_RECEIPT.json` = `R2_5_STAGE_A_APPLIED` |
| `R2_4_COMBINED_RPC_DML_EXECUTABLE_*` | 3 | V3 ejecutado; V1/V2 SUPERSEDED | `R2_4_V3_PRODUCTION_APPLY_RECEIPT.json` = `R2_4_V3_APPLIED` |
| `R2_5_STAGE_B2A_SAFE_BACKEND_SURFACES_*` | 5 | V2 ejecutado; V1 SUPERSEDED; poststate READ_ONLY | `R2_5_STAGE_B2A_PRODUCTION_APPLY_RECEIPT_V2.json` |
| `R2_2_MEMBERSHIP_PRIVACY_*` | 6 | Ejecutado + borradores SUPERSEDED | `R2_2_PRODUCTION_APPLY_RECEIPT.json` |
| `R2_1_NOTIFICATION_LOCKDOWN_*` | 4 | PRODUCTION_CANDIDATE (borrador) | Header `EXECUTE: false` |
| `R2_3_NOTIFICATION_CONTAINMENT_*` | 2 | PRODUCTION_CANDIDATE **ejecutado** | `R2_3_PRODUCTION_APPLY_RECEIPT.json` → `R2_3_APPLIED`, `apply_attempts: 1` |
| `PUBLIC_USERS_P0_*` | 2 | PRODUCTION_CANDIDATE **ejecutado** | `PUBLIC_USERS_P0_EXECUTION_RECEIPT.json` → PASS 15/9 |
| `CH01_*` | 4 | PRODUCTION_CANDIDATE (no ejecutado) | `CH01_A5_2_STEP2_APPLY_EXECUTION_REPORT.json` → `ABORT_FREEZE_NOT_ACTIVE` |
| `CHACTIVO_*_CAPTURE` | 2 | READ_ONLY_VERIFIER | Header «READ ONLY … no DDL/DML» |
| `R2_4A_RPC_RUNTIME_REPAIR_*` | 2 | QA_ONLY (local) | Header `LOCAL_QA_ONLY` |
| `R2_5A_*`, `R2_5_STAGE_B2_*`, `R2_5_STAGE_B4_*` | 3 | TEST_FIXTURE / QA_ONLY | Header «LOCAL ONLY. Never execute in production» |
| `V2_CHAT_P0_*` | 2 | QA_ONLY / VERIFIER | «PREPARADO · NO EJECUTADO» |
| `V2_IS_ELIGIBLE_*` | 2 | TEST_FIXTURE / PRODUCTION_CANDIDATE | Header por archivo |
| `V2_LEGAL_ACCEPTANCE_QA_CANDIDATE_R1` | 1 | QA_ONLY | «QA_ONLY · PREPARED_NOT_EXECUTED» |
| `V2_PHOTO_UPLOAD_QA_CANDIDATE_R1` | 1 | QA_ONLY | «PREPARED_NOT_EXECUTED» |
| `V2_PRODUCTION_AGE_READONLY_VERIFIER_R1` | 1 | READ_ONLY_VERIFIER | Header |
| `V2_RECONCILIATION_QA_READONLY_VERIFIER_R1` | 1 | READ_ONLY_VERIFIER | Header |
| `_post_close*.sql`, `_post_now*.sql` | 4 | READ_ONLY_VERIFIER (4 byte-idénticos, md5 `7faad5a8…`) | «CAPTURA READ-ONLY», 0 DDL |
| **`a52_freeze.sql`, `a52_restore.sql`** | **2** | **UNKNOWN** | **Sin cabecera, sin guarda, sin recibo** |
| **`stagea-v2-bound.sql`, `stagea-v2-rollback-bound.sql`** | **2** | **UNKNOWN** (linaje dudoso) | Cabecera clona «Stage A V1»; hash no coincide con V1/V2/V3 |

---

## 3 · Qué se ejecutó realmente — recibos con campo explícito

### Production `uvggszuvxdrdbaaedqyr`

| Recibo | Campo probatorio | Veredicto |
|---|---|---|
| `PUBLIC_USERS_P0_EXECUTION_RECEIPT.json` | `apply_attempts: 1`, `PASS_15_CHECKS`, `PASS_9_CHECKS` | ✅ EJECUTADO |
| `R2_2_PRODUCTION_APPLY_RECEIPT.json` | `explicit_single_apply: true`, `apply_attempts: 1` | ✅ EJECUTADO |
| `R2_4_V3_PRODUCTION_APPLY_RECEIPT.json` | `status: R2_4_V3_APPLIED` | ✅ EJECUTADO |
| `R2_5_STAGE_A_V3_PRODUCTION_APPLY_RECEIPT.json` | `status: R2_5_STAGE_A_APPLIED` | ✅ EJECUTADO |
| `R2_5_STAGE_B2A_PRODUCTION_APPLY_RECEIPT_V2.json` | `applied_at: 2026-10-24`, `executor: OWNER_MANUAL` | ✅ EJECUTADO |
| `R2_3_PRODUCTION_APPLY_RECEIPT.json` | `states: ["R2_3_APPLIED","R2_3_POSTSTATE_PASS","R2_3_NOTIFICATION_IDENTITY_CLOSED",…]`, `apply_attempts: 1`, `exit_code: 0` | ✅ EJECUTADO |
| `R2_4_PRODUCTION_APPLY_RECEIPT.json` | `STOP_ARTIFACT_INTEGRITY_GUARD_NO_APPLY`, `apply_attempt_count: 0` | ⛔ NO |
| `R2_5_STAGE_A_PRODUCTION_APPLY_RECEIPT.json` | `STOP_CANDIDATE_GUARD_FAILURE_NO_COMMIT` | ⛔ NO |
| `CH01_A5_2_STEP2_APPLY_EXECUTION_REPORT.json` | `ABORT_FREEZE_NOT_ACTIVE` | ⛔ NO |

> **Corrección registrada en esta auditoría:** una versión anterior de esta tabla marcaba `R2_3` como NO ejecutado leyendo un campo `"executed": false` interno de un sub-intento abortado. El recibo completo dice lo contrario: `states` incluye `R2_3_APPLIED` y `R2_3_NOTIFICATION_IDENTITY_CLOSED`, `apply_attempts: 1`, `exit_code: 0`. **Lección de método:** en recibos multi-intento, el campo que prueba aplicación es `states` + `apply_attempts`, nunca un `executed` anidado en la sección del intento fallido.

### Recibos con SHA-256 del artefacto aplicado (5)

| Recibo | Campo | Valor |
|---|---|---|
| `R2_2_PRODUCTION_APPLY_RECEIPT.json` | `candidate.exact_sha256` | `b9fac2e596aff2bb…` |
| `R2_4_V3_PRODUCTION_APPLY_RECEIPT.json` | `artifact.sha256` | `e26a831cb3cfae2e…` |
| `R2_5_STAGE_B2A_PRODUCTION_APPLY_RECEIPT_V2.json` | `executable.sha256` | `4300051bb365d9a5…` |
| `PUBLIC_USERS_P0_EXECUTION_RECEIPT.json` | `candidate_sha256` | `a8f215190e2a851b…` |
| `preserved/agent2-stage1-r5-production-closeout-20261026/SHA256SUMS.txt` | por archivo | — |

Estos cinco permiten reconstruir **qué bytes** se aplicaron. Ningún recibo de QA ofrece lo mismo. Ésa es la asimetría: Production tiene custodia de bytes; QA tiene custodia de conducta, sin cadena hasta el script.

### QA `lbabocnkvdxjuddbaarn`

**Ningún artefacto SQL de raíz declara haber sido ejecutado en QA.** Todos dicen `PREPARED_NOT_EXECUTED` / `NO EJECUTADO`.

Única excepción y **contradictoria**: `v2-integration/preserved/agent2-stage2-qa-minimal-p0-sql-R4-20261027/receipt.json` declara `executed_in_qa: true` y `patched_in_qa: true`, mientras sus propios artefactos dicen `executed: false` / `sql_executed: false` (son copias `DESIGN_ONLY` de un esquema ya presente en QA).

**Consecuencia:** la frase «certificado en QA» **no se puede sostener** para ningún paquete desde el repositorio. La certificación de QA vive en documentos narrativos, no en un recibo ejecutable. Es exactamente el tipo de afirmación que este gate prohíbe heredar.

---

## 4 · Incidente documentado: paquete QA aplicado a Production

`V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql:9-12` declara, en su propia cabecera:

> «El paquete canónico (…_SUBSTRATE_NORMALIZATION_QA_R1.sql) se ejecutó por error en Production uvggszuvxdrdbaaedqyr.»

**Verificado por lectura directa del archivo.** Es la prueba de que el riesgo de mezcla de paquetes **ya se materializó una vez**. El paquete de reconciliación añade una guarda anti-Production (`ABORT[TARGET_STATE]` en línea 64), pero la guarda es del paquete nuevo, no del que causó el incidente.

---

## 5 · Top 10 archivos con riesgo de aplicarse a Production por error

| # | Archivo | Por qué |
|---|---|---|
| 1 | `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` | 65 DDL, etiquetado QA, **ya se aplicó por error a Production** |
| 2 | `a52_restore.sql` | **127 líneas, sin cabecera ni guarda**; concede `ALL` sobre cada tabla a `anon`, `authenticated` y `service_role` |
| 3 | `a52_freeze.sql` | **9 líneas, sin guarda**; revoca todos los privilegios (incluido `service_role`) y bloquea altas con un trigger |
| 4 | `V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R2.sql` | 97 DDL, QA-only |
| 5 | `V2_P0_EXISTING_QA_DIFFERENTIAL_EXECUTION_PACKET_R1.sql` | 205 DDL, QA-only |
| 6 | `V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql` | 81 DDL, QA-only |
| 7 | `V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R1.sql` | SUPERSEDED, 59 DDL; doble aplicación peligrosa |
| 8 | `V2_MODERATION_SUPERVISOR_STAFF_LOCAL_HARNESS_R2.sql` | TEST_FIXTURE que crea objetos con forma de producción |
| 9 | `R2_4_COMBINED_RPC_DML_EXECUTABLE_V2.sql` | SUPERSEDED, production-bound, sin recibo de aplicación |
| 10 | `stagea-v2-bound.sql` | Linaje UNKNOWN; cabecera dice «V1», hash no coincide con nada |

---

## 6 · Manifiesto de Production

| Artefacto | Fecha | Estado |
|---|---|---|
| `R2_5_STAGE_B2A_PRODUCTION_READONLY_BASELINE.json` | **2026-10-24 20:59** | `PRODUCTION_APPLIED_AND_POSTSTATE_VERIFIED`, `project_ref` correcto |
| `CHACTIVO_R2_5_STAGE_B2A_FULL_CATALOG_CAPTURE_OUTPUT.json` | 2026-10-24 15:11 | 648 KB de catálogo crudo |
| `CH01_A52_POST_STEP2_MANIFEST.json` | 2026-10-20 | histórico |
| `CH01_A52_PRE_STEP2_MANIFEST.json` | 2026-10-19 | histórico |

**Hueco medido:** el manifiesto de Production más reciente tiene **5 días** (y el baseline de estado, **8 días** respecto al trabajo preservado del 2026-10-29). Production **no tiene entrada de manifiesto** para ningún artefacto de octubre 29.

---

## 7 · Riesgos de gobierno

| Riesgo | Medición |
|---|---|
| Ejecución manual sin canal de agente | Daniel pega el script en Supabase; no hay barrera técnica |
| Sin cuarentena física | Los 102 SQL conviven con el código en la raíz |
| Nombres que no distinguen destino | `R2_5_STAGE_A_SAFE_BACKEND_SURFACES_EXECUTABLE_V1/V2/V3` comparten cabecera «candidate V1» |
| Recibos ausentes | CH01 B01 RLS hotfix no tiene recibo de aplicación, sólo un cierre de ventana |
| Duplicados silenciosos | 4 archivos `_post_*.sql` byte-idénticos, sin referencia en ningún recibo |
| Certificación QA no recibo-verificable | 0 campos `executed_in_qa: true` fiables |

---

## 8 · Veredicto

**`SQL_QA_PROD_SEPARATION = RISK`.**

No es «riesgo teórico»: hay un incidente real documentado en el propio repositorio. La separación existe en la *intención* (cabeceras, guardas, recibos por paquete) y no existe en la *mecánica* (una carpeta, nombres compartidos, ejecución manual). Dos archivos sin cabecera pueden abrir toda la base o cerrarla.

**Acción mínima requerida antes del switch:**
1. Mover los 102 SQL de raíz a `sql/qa/` y `sql/production/` con un índice único.
2. Eliminar o encabezar `a52_freeze.sql` y `a52_restore.sql`; el segundo reabre `PUBLIC` a `anon`.
3. Exigir `executed_in_qa: true` en un recibo por paquete o rebajar todas las afirmaciones «certificado en QA» a `UNVERIFIED`.
4. Regenerar el baseline de Production (2026-10-24) antes de cualquier nueva aplicación.
