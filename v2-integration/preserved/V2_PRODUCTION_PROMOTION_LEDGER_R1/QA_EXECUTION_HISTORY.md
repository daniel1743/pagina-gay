# QA EXECUTION HISTORY — V2_PRODUCTION_PROMOTION_LEDGER_R1 (reconciled)

Proyecto QA: `lbabocnkvdxjuddbaarn`. Fecha del ledger: 2026-11-02.

Solo se registra lo que tiene evidencia guardada. `QA_APPLIED` cuenta **5 artefactos SQL ejecutados**; `QA_CERTIFIED` cuenta **3 gates**. No se infiere ejecucion por la existencia de un archivo.

## Cronologia

| Fecha | Gate | Que se ejecuto | Resultado | Evidencia |
|---|---|---|---|---|
| 2026-10-29 | `V2_P0_PHOTO_PRIVACY_REVEAL_QA_R1` | `V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql` | Aplicado. Estructural T01–T30 PASS, 0 FAIL. Conductual NO. Storage E2E no certificado. | `preserved/p0-photo-privacy-reveal-qa-r1-20261029/V2_P0_PHOTO_PRIVACY_REVEAL_QA_RECERTIFICATION_R1.md` |
| 2026-10-29 | `V2_PHOTO_UPLOAD_PRODUCER_BACKEND_PREFLIGHT_R1` | Nada | `PREPARED_NOT_EXECUTED`; sin rollback | paquete `photo-upload-producer-preflight-r1-20261029` |
| 2026-10-29 | `V2_MODERATION_STAFF_QA_AMENDMENT_PACKAGE_R2_PREPARATION` | Nada en QA; solo PostgreSQL local 17.11 | 91/91, verifier 31 MATCH, rollback 6/6, legal 20/20 — **local only** | `preserved/moderation-staff-qa-r2-20261029/README.md` |
| 2026-10-29 | `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1` | Nada en QA; solo local | Patch de sancion 27/27 local; `PREPARED_NOT_EXECUTED` | `.../artifacts/V2_IS_ELIGIBLE_SANCTION_EXPIRATION_*` |
| 2026-10-31 | `V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1` | `OWNER_ONEPASTE`: APPLY → VERIFIER → FIXTURES → PROOFS | APPLY y FIXTURES persistidos. **`R1_PROOFS_FAILED: 4`**. Cleanup no ejecutado. | `evidence/20_remote_qa_channel_probe.log`, `evidence/27_remote_qa_diagnostic_readonly.log` |
| s/f (local) | `V2_QA_CHAT_OPIN_REPAIR_ONEPASTE_MATERIALIZATION_R1` | `REPAIR_ONEPASTE.sql` en PostgreSQL local | 19/0 proofs, 38/0 verifier, cleanup PASS, `REPAIRED_CLEAN`. **`REMOTE_SQL_EXECUTED = NO`** | `evidence/29_repair_onepaste_run_certified.log`, `evidence/31_repair_post_run_state.log` |
| 2026-11-02 | `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` | Suite QA auth/rules/eligibility | 37/37 PASS. `AUTH-01` signup `RATE_LIMITED` (email confirmation activo); fallback admin. Trigger de perfil ausente; bootstrap servidor. | `preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102/QA_EVIDENCE.json` |
| 2026-11-02 19:40:23–19:41:37Z | `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CLOSURE_R1` | Suite QA perfil/people/safety | 81 checks, 80 PASS, **1 FAIL** | `AI_PROFILE_PEOPLE_SAFETY_QA_EVIDENCE.json` (raiz) |
| 2026-11-02 19:44:53–19:46:23Z | `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CLOSURE_R1` | Suite ampliada | 83 checks, 81 PASS, **2 FAIL** | `preserved/v2-mvp-profile-people-safety-qa-r1-20261102/QA_EVIDENCE.json` |
| 2026-11-02 | `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1` | `QA_REPAIR_ONEPASTE.sql` (owner) | `SUCCESS`; post-repair **97/97 PASS, 0 FAIL**; gate `CERTIFIED` | `QA_EVIDENCE_POST_REPAIR.json`, `STATUS.json` |

---

## Chat/OPIN — traza `FAILED → REPAIRED (LOCAL) → REMOTE_PENDING`

- **Fallo remoto:** `R1_PROOFS_FAILED = 4`.
- **Proofs en FAIL:**
  - `P00_fixture_user_is_eligible`
  - `P08a_eligible_can_send_message`
  - `P08b_eligible_can_post_opin`
  - `P09_historical_opin_renders_without_account`
- **Falso positivo:** `P08c` paso de forma vacua.
- **Causa raiz:** drift de esquema en QA. La `is_eligible` viva delega en `onboarding_requirement_state`; los fixtures escribieron 0 receipts. No era un defecto del APPLY.
- **Reparacion:** `FIXTURE_COMPATIBILITY_REPAIR_R1` y `REPAIR_ONEPASTE.sql` (SHA `e9f42067f4897679b959837e9f91c5630f639f63547a3e052893c18e9c11ac22`).
- **Estado de la reparacion:** certificada **solo en local** (19/0 proofs, 38/0 verifier, cleanup PASS, `REPAIRED_CLEAN`). `REMOTE_SQL_EXECUTED = NO`.
- **Estado remoto residual:** 20 mensajes, 10 posts, 2 comentarios, 32 filas de ledger, 0 receipts. `FIXTURE_CLEANUP_RAN=NO`.
- **Certificacion:** **NO**. No hay evidencia de re-ejecucion remota post-repair. Por eso el ledger no lo marca `QA_CERTIFIED`.

### Estado final reconciliado

```
INITIAL_RUN       = 2026-10-31, OWNER_ONEPASTE en QA (APPLY -> VERIFIER -> FIXTURES -> PROOFS)
INITIAL_FAILURE   = R1_PROOFS_FAILED: 4
REPAIR_APPLIED    = YES (local replica) / NO (QA remota)
REPAIR_RESULT     = REPAIRED_CLEAN local: PROOFS 19/0, VERIFIER 38/0, CLEANUP PASS, FIXTURE_ROWS_REMAINING=0, FIXTURE_RECEIPTS_REMAINING=0
FINAL_QA_STATE    = LOCAL_REPAIRED_CLEAN / REMOTE_QA_REPAIR_PENDING
FIXTURES_REMAINING= QA remota 20 mensajes / 10 posts / 2 comentarios / 32 import_ledger / 0 receipts; local 0
TRACE             = FAILED -> REPAIRED (LOCAL ONLY) -> REMOTE_RERUN_PENDING
```

El fallo historico **no se borra**: sigue siendo el resultado de la ejecucion remota del 2026-10-31. Lo que cambia es la lectura del estado vigente: el panel ya no presenta "4 proofs failed" como estado actual, sino `REPAIRED_CLEAN (local replica) / REMOTE_QA_PENDING`.

Evidencia de alcance local: `evidence/31_repair_post_run_state.log` declara `db=qa_repair cluster=127.0.0.1:55440 (local)`; `README_RUNBOOK.md` dice explicitamente "Certificacion local del REPAIR (replica del estado residual real de QA)". `REMOTE_SQL_EXECUTED = NO`.

---

## Profile/People/Safety — traza `FAILED → REPAIRED → CERTIFIED`

**Fallo inicial (2 checks):**

1. `PROFILE_AUTHENTICATED_PRIVATE_READ_DENIED` — la lectura directa de tabla en `profiles` exponia `email` (cross-read `ALLOW_200`).
2. `REPORT_INVALID_TARGET_DENIED` — `safety_report` aceptaba un target inexistente.

**Bloque de reparacion obligatorio (verbatim del gate):**

```
GATE: V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1
QA: lbabocnkvdxjuddbaarn
ARTIFACT: QA_REPAIR_ONEPASTE.sql
SHA256: 39dcf02fb4c7c67c6e66b4cfe2f9445fe5300585ecc371d7a402c9e30581179b
OWNER EXECUTION: SUCCESS
SQL EDITOR RESULT: "Éxito. No se devolvió ninguna fila."
STATUS: QA_APPLIED / POST_RUN_CERTIFICATION_PENDING
```

**Actualizacion post-run (evidencia entregada por MORADO):**

- `QA_EVIDENCE_POST_REPAIR.json`: 97 checks, **97 PASS, 0 FAIL** (2026-11-02T20:44:25Z–20:45:15Z).
- `STATUS.json`: `status = CERTIFIED`, `finalVerdict = V2_MVP_PROFILE_PEOPLE_SAFETY_QA_CERTIFIED`, `profileEmailCrossReadAfter = DENIED`.
- El gate pasa de `POST_RUN_CERTIFICATION_PENDING` a **`QA_CERTIFIED`** porque existe el runner post-SQL con 0 FAIL que la instruccion exigia.
- Salvedad registrada: `READ_ONLY_VERIFIER.sql` **no se ejecuto**; `STATUS.json` declara `NOT_EXECUTED_NO_SQL_CHANNEL_BEHAVIORAL_EQUIVALENT_PASS`.
- `productionChanged=false`, `deploy=false`, `push=false`. Los usuarios/perfiles/blocks/reports de prueba quedaron en 0.

**Gates certificados por esta evidencia:** 3 (Foto estructural, Profile/People/Safety, Auth runtime).

---

## Evidencia que falta

| Item | Falta |
|---|---|
| `PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` | Nunca aplicado en QA; no hay evidencia de trigger |
| `WORKER_PRODUCTION_PATCH.diff` | No aplicado; solo apply-check |
| Worker deploy / systemd | No instalado ni arrancado |
| Photo Production smoke | No ejecutado |
| Eligibility sanction patch | Sin QA, sin verifier, sin rollback |
| Chat/OPIN repair | Sin evidencia remota post-repair |
| `profiles.email` (substrate) | No existe `ALTER ... ADD COLUMN` aplicable; solo `CREATE TABLE IF NOT EXISTS` (no-op) |
| `rooms.is_public` (substrate) | No existe `ALTER ... ADD COLUMN` aplicable; solo `CREATE TABLE IF NOT EXISTS` (no-op) |
