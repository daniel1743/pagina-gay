# RELEASE_INPUT_MATRIX

Qué insumos del release existen, en qué estado y con qué evidencia. Verificación **read-only**: no se
modificó ni se regeneró ningún paquete.

Clasificación: `READY` · `PARTIAL` · `BLOCKED` · `STALE`.

---

## §1 · Matriz

| # | insumo | ruta | estado | evidencia |
|---|---|---|---|---|
| 1 | **Paquete G1** (preview Vercel) | `preserved/v2-g1-vercel-preview-preparation-r1-20261102` | **READY** | 10 archivos, `verdict = G1_PREVIEW_PACKAGE_READY`, `SHA256SUMS` verificado en este gate |
| 2 | **Paquete HG-03** (cabeceras) | `preserved/v2-hg03-security-headers-routerules-prep-r1-20261102` | **READY** | 11 archivos, `verdict = HG03_HEADERS_PACKAGE_READY`, `SHA256SUMS` verificado |
| 3 | **E2E runner** | `approved/tools/photo-worker/e2e.ts` · `approved/scripts/qa-v2-*.ts` · `approved/evidence/gate8-e2e-smoke/` | **PARTIAL** | hay runner **de foto** y harnesses **por superficie**; no hay runner E2E transversal único. La matriz E2E del MVP existe como documento: `evidence/launch-legal-minimum-r1/04_E2E_MVP_MATRIX_AND_ABORT_R1.md` |
| 4 | **Principal certification** | `preserved/v2-mvp-principal-operational-qa-closure-r1-20261102` (CERTIFIED, 22:26) · `preserved/v2-principal500-opin-canonical-adapter-certification-r1-20261102` (PARTIAL, **22:56**) · `preserved/v2-principal500-opin-continuation-readiness-r1-20261102` (PARTIAL, 22:24) | **PARTIAL** | el documento **más nuevo** dice `final_verdict = PARTIAL / NAMED_CONTRACT_GAPS` y el STATUS de continuación dice `PRINCIPAL500_QA_MIGRATION_CERTIFIED = NO`, con bloqueadores `BLK-QA-FOUNDATION`, `BLK-NO-SQL-CHANNEL`, `BLK-NO-REMOTE-EXECUTOR`, `BLK-RUNNER-FIELDS`, `BLK-OPIN-STATUS` |
| 5 | **Photo certification** | `preserved/v2-photo-worker-production-runtime-package-r1-20261102` · `preserved/v2-photo-production-promotion-preflight-r1-20261102` · `approved/tools/photo-worker/PRODUCTION_CANDIDATE.md` | **PARTIAL / BLOCKED (producción)** | ledger: `PHOTO_QA = CERTIFIED`, `PHOTO_PRODUCTION_PREFLIGHT = PACKAGE_READY`, `PHOTO_CORE_PRODUCTION_SQL = PRODUCTION_PENDING`, `PHOTO_WORKER_DEPLOY = PRODUCTION_PENDING`; manifest: `verdict = V2_PHOTO_PRODUCTION_PROMOTION_PREFLIGHT_BLOCKED`. QA certificado, producción pendiente |
| 6 | **Profile / People / Safety certification** | `preserved/v2-mvp-profile-people-safety-qa-final-repair-r1-20261102` | **READY** | `status = CERTIFIED`, 13 archivos, `SHA256SUMS` presente |
| 7 | **Auth certification** | `preserved/v2-mvp-auth-rules-eligibility-qa-r1-20261102` | **READY** | `QA_EVIDENCE.json` → `verdict = PASS`, gate `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1`, 7 archivos con `SHA256SUMS` |
| 8 | **Promotion ledger** | `preserved/V2_PRODUCTION_PROMOTION_LEDGER_R1` | **READY** (como insumo) / **PENDING** (como ejecución) | `MASTER_LEDGER.json` + `PRODUCTION_APPLIED.md` + `PRODUCTION_PENDING.md`; `PRODUCTION_APPLIED_BY_PROMOTION = 0` en todas las categorías, `PRODUCTION_PENDING_ITEMS = 13` |
| 9 | *(dependencia)* **Normas / legal** | `approved/evidence/norms-owner-decision-r1/**` · `evidence/legal-publication-readiness-r1/**` · `evidence/launch-legal-minimum-r1/**` | **BLOCKED para el switch público** | ledger: `NORMS_RECORDABLE = NO`, `NORMS_STATUS = P0 / NOT CLOSED` |

## §2 · Lo que dice la matriz en una frase

Los **paquetes de release** están sanos (1, 2, 6, 7, 8), el **E2E es parcial** (3) y las dos
superficies que más se movieron en la última ventana —**Principal** (4) y **foto en producción** (5)—
están en `PARTIAL`. Normas (9) no bloquea congelar el árbol; bloquea publicar.

## §3 · Cómo se verificó (reproducible)

```powershell
# existencia + tamaño + mtime de cada paquete
Get-ChildItem 'v2-integration/preserved/<paquete>' -File -Recurse |
  Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1

# verdict de un paquete
(Get-Content 'v2-integration/preserved/<paquete>/STATUS.json' -Raw | ConvertFrom-Json).verdict

# integridad (no se ejecutó para los paquetes que no se van a usar en G0)
# ver PRE_FREEZE_TEST_MATRIX.md §4
```

## §4 · Conflictos de fecha que hay que resolver antes de citar «certificado»

| superficie | documento que dice CERTIFIED | documento más nuevo que dice PARTIAL | delta |
|---|---|---|---|
| Principal | `v2-mvp-principal-operational-qa-closure-r1` — 22:26 | `v2-principal500-opin-canonical-adapter-certification-r1` — **22:56** | **30 min** |

Regla adoptada en este gate: **gana el documento más nuevo**, y se registra la discrepancia en lugar
de elegir el más favorable. Un release que cita el `CERTIFIED` de las 22:26 ignorando el `PARTIAL` de
las 22:56 está citando lo que le conviene.

## §5 · Qué NO se hizo

```
PACKAGES_MODIFIED       = 0
PACKAGES_REGENERATED    = 0
SUMS_RECOMPUTED         = 0   (sólo verificación de lectura)
CERTIFICATIONS_REOPENED = 0
```
