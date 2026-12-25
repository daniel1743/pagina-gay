# V2 · CANONICAL GIT COVERAGE REPAIR — CANDIDATE R1

**Gate:** `V2_CANONICAL_GIT_COVERAGE_REPAIR_CANDIDATE_R1`
**Paquete:** `v2-integration/preserved/v2-canonical-git-coverage-repair-candidate-r1-20261103/`
**Modo:** `READ_ONLY + CANDIDATE_DIFF_ONLY`
**Fecha local:** 2026-11-03
**Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc`
**Árbol canónico:** `v2-integration/approved`
**Plan previo auditado:** `V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1` (documento en la raíz + bloque de reglas en `v2-integration/.gitignore`)

> Este paquete **no aplica** el candidato. No hay `git add`, ni `commit`, ni `push`, ni `clean`,
> ni `rm`, ni `reset`. No se ha movido ni borrado ningún archivo del árbol canónico.
> No se ha ejecutado build, deploy, ni G0. El índice de Git del repo real está intacto
> (`26` archivos rastreados siguen modificados y `0` archivos nuevos entraron al índice).

---

## 1 · Correcciones del coordinador aplicadas en este gate

| Corrección | Estado en este paquete |
|---|---|
| `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1 = CERTIFIED / FROZEN_100` y `V2_PRINCIPAL500_OPIN_CANONICAL_ADAPTER_CERTIFICATION_R1 = PARTIAL` son gates **distintos** | **Aceptado.** Principal operativo **no** se marca PARTIAL aquí. `G0-B4` (Principal PARTIAL) queda **eliminado** como blocker del tree freeze. Este gate no lo usa como bloqueo. |
| E2E transversal existe | `E2E_RUNNER_AVAILABLE = YES` — `approved/evidence/e2e-runner-r1/e2e-runner.mjs` (39 624 B, SHA256 `607C33BC…B6219`). **No ejecutado.** |
| Bun | `BUN_PATH = ENVIRONMENT_CHECK_REQUIRED`. **No** se clasifica `TOOLCHAIN_GAP`. Este gate no invoca Bun. |

---

## 2 · Resultado en una pantalla

| Medida | Valor |
|---|---|
| Archivos rastreados en el repo (árbol de HEAD) | **886** |
| Archivos rastreados bajo `v2-integration/` | **0** |
| `CURRENT_PLAN_EXISTS` | **YES** (`v2-integration/.gitignore`, 43 líneas, bloque R1 en líneas 10-36) |
| `CURRENT_PLAN_EXECUTED` | **NO** (0 archivos del canónico en Git) |
| Archivos del canónico **incluibles** hoy (`git ls-files -o --exclude-standard -- approved`) | **402** |
| Archivos del canónico incluibles **tras el candidato** | **408** (+6) |
| `approved/tools/**` incluibles hoy | **0 de 6** ← **exclusión accidental** |
| `approved/tools/**` incluibles tras el candidato | **6 de 6** |
| Archivos en disco bajo `approved/` | **39 088** = 402 incluibles hoy + 38 686 ignorados |
| Rutas de producto auditadas | **29 superficies** (ver `CANONICAL_PRODUCT_PATH_MATRIX.md`) |
| Rutas accidentalmente excluidas | **1 superficie / 6 archivos** (`approved/tools/**`) |
| Rutas generadas/evidencia protegidas | **38 680 archivos ignorados** bajo `approved/` (node_modules 37 833 · `tools/photo-worker/node_modules` 125 · evidence 344 · delivery/evidence 128 · .output 246 · .wrangler 1 · .lovable 1 · logs dev 2) |
| Rutas sensibles protegidas | `.env*`, `.env.local`, `.dev.vars`, `*.local`, `secrets.json`, `credentials.json` → **0 coincidencias dentro de `approved/`**; reglas intactas |
| Delta del candidato | 1 adición crítica + 3 generalizaciones · **0 exclusiones nuevas** |
| `CANDIDATE_APPLIED` | **NO** |

---

## 3 · Hallazgo principal

`v2-integration/.gitignore` línea 7 (`approved/*`) excluye **todo** `approved/` y el bloque
`V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1` re-incluye `src/`, `public/`, `scripts/`,
`docs/`, `delivery/` y 15 entradas sueltas de configuración/documentación (líneas 17-31,
incluido el glob `V2_*.md`) — **pero no `tools/`**.

Consecuencia medida, no supuesta:

```text
$ git ls-files --others --exclude-standard -- approved/tools        → 0
$ git check-ignore -v approved/tools/photo-worker/worker.ts
  v2-integration/.gitignore:7:approved/*   approved/tools/photo-worker/worker.ts
```

`approved/tools/photo-worker/**` es **PHOTO WORKER**: un proceso real (no esqueleto) que
importa `../../src/shared/runtime-environment.ts` y
`../../src/server/photo/derivative/{processor,engine}.ts`. Si el checkpoint se hace con las
reglas actuales, **el worker no entra en Git y el pipeline de foto queda irreconstruible**
desde el repositorio, aunque `src/` sí entre.

Corrección propuesta (una línea):

```diff
+!approved/tools/
```

Ver `PHOTO_WORKER_GIT_COVERAGE.md` y `V2_CANONICAL_GITIGNORE_COVERAGE_CANDIDATE.diff`.

---

## 4 · Delta propuesto (no aplicado)

```diff
@@ -12,16 +12,15 @@ approved/*
 !approved/src/
 !approved/public/
 !approved/scripts/
+!approved/tools/
 !approved/docs/
 !approved/delivery/
 !approved/package.json
-!approved/bun.lock
+!approved/bun.lock*
 !approved/bunfig.toml
 !approved/components.json
-!approved/eslint.config.js
-!approved/tsconfig.json
-!approved/vite.config.ts
-!approved/vitest.config.ts
+!approved/tsconfig*.json
+!approved/*.config.*
 !approved/.prettierrc
 !approved/.prettierignore
 !approved/.gitignore
```

| Cambio | Tipo | Motivo |
|---|---|---|
| `+!approved/tools/` | **CRÍTICO** | PHOTO WORKER queda fuera de Git sin esta línea |
| `bun.lock` → `bun.lock*` | Generalización | cubre `bun.lockb` si aparece; hoy sólo existe `bun.lock` |
| `tsconfig.json` → `tsconfig*.json` | Generalización | cubre `tsconfig.node.json`, `tsconfig.app.json`… |
| 4 líneas de config → `*.config.*` | Generalización | cubre `vite/vitest/eslint/nitro/tailwind/postcss` y cualquier `X.config.*` futuro |

**No se agrega ninguna exclusión nueva.** El cortafuegos de generados y secretos queda igual.

---

## 5 · Entregables de este paquete

| Archivo | Contenido |
|---|---|
| `README.md` | Este documento |
| `CURRENT_IGNORE_ANALYSIS.md` | Reglas literales (3 `.gitignore`), clasificación de zonas, regla exacta por ruta |
| `CANONICAL_PRODUCT_PATH_MATRIX.md` | Matriz `PATH / EXISTS / CURRENTLY_INCLUDED / CANDIDATE_INCLUDED / CLASSIFICATION / REASON` |
| `PHOTO_WORKER_GIT_COVERAGE.md` | Auditoría dedicada de `approved/tools/photo-worker/**` |
| `GENERATED_AND_SECRET_EXCLUSIONS.md` | Generados, secretos y separación producto/evidencia/preservado |
| `V2_CANONICAL_GITIGNORE_COVERAGE_CANDIDATE.diff` | Diff unificado **no aplicado** (sólo `v2-integration/.gitignore`) |
| `POST_CANDIDATE_COVERAGE_SIMULATION.md` | Simulación empírica antes/después en repo desechable fuera del repo real |
| `STATUS.json` | Estado estructurado del gate |
| `SHA256SUMS.txt` | Integridad del paquete |

---

## 6 · Gaps nominales residuales (no bloquean este gate)

| ID | Gap | Estado | Tratamiento |
|---|---|---|---|
| `GAP-1` | `approved/evidence/**` — incluido el runner E2E transversal — no se versionea (línea 33) | **POR DISEÑO** (`RELEASE_EVIDENCE`) | Si el runner debe ser reconstruible desde Git, debe vivir en ruta de producto (`approved/tools/e2e-runner/`). Decisión del owner; **no se mueve nada ahora**. Hoy basta: el archivo existe en el árbol local. |
| `GAP-2` | El `.gitignore` **raíz** aplica patrones genéricos sobre `approved/` (`*RESUMEN*.md`, `*MIGRACION*.md`, `CONFIGURAR-*.md`, `VERIFICAR-*.md`, `*.local`, `*.bak/.tmp/.temp/.backup`, `coverage/`, `dist/`, `build/`) | **HAZARD, sin víctimas hoy** (0 coincidencias medidas) | El candidato no lo toca (no son exclusiones arbitrarias nuestras). Mitigación: el guard de G0 debe comparar archivos en disco vs incluibles por superficie. |
| `GAP-3` | `!approved/*.config.*` es una negación amplia: un futuro `algo.config.json` con material sensible en la raíz de `approved/` quedaría incluible | **RIESGO ACEPTADO Y DECLARADO** | No afecta a `.env*`, `.dev.vars`, `*.local`, `secrets.json`, `credentials.json`. Si aparece un `*.config.*` nuevo, debe revisarse en el checkpoint. |
| `GAP-4` | Presencia de Bun no verificada en este shell | `BUN_PATH = ENVIRONMENT_CHECK_REQUIRED` | Verificación al abrir G0; otros shells/agentes ya ejecutaron Bun en esta máquina. |

---

## 7 · Salida normalizada

```text
GATE = V2_CANONICAL_GIT_COVERAGE_REPAIR_CANDIDATE_R1

CURRENT_TRACKED_FILES      = 886 (repo, árbol de HEAD) · 0 (v2-integration/)
CURRENT_PLAN_EXISTS        = YES
CURRENT_PLAN_EXECUTED      = NO

PHOTO_WORKER_CURRENTLY_INCLUDED = NO  (0/6)
PHOTO_WORKER_CANDIDATE_INCLUDED = YES (6/6)

PRODUCT_PATHS_AUDITED      = 29 superficies · 402 archivos incluibles hoy · 408 tras candidato
                             (39 088 archivos en disco bajo approved/)
ACCIDENTALLY_EXCLUDED_PATHS = 1 superficie · 6 archivos (approved/tools/**)
GENERATED_PATHS_PROTECTED  = 38 680 archivos ignorados bajo approved/ (node_modules 37 833 ·
                             tools/photo-worker/node_modules 125 · evidence 344 ·
                             delivery/evidence 128 · .output 246 · .wrangler 1 · .lovable 1 · logs 2)
SECRET_PATHS_PROTECTED     = .env* / .dev.vars / *.local / secrets.json / credentials.json
                             (0 archivos sensibles dentro de approved/; reglas intactas)

CANDIDATE_DIFF_READY       = YES (sólo v2-integration/.gitignore)
CANDIDATE_APPLIED          = NO

GIT_ADD = NO · COMMIT = NO · PUSH = NO · G0_EXECUTED = NO

E2E_RUNNER_AVAILABLE = YES (no ejecutado)
BUN_PATH             = ENVIRONMENT_CHECK_REQUIRED
G0-B4 (Principal PARTIAL) = RETIRADO

BLOCKED_BY = NINGUNO PARA ESTE GATE.
             G0 sigue bloqueado por G0-B1 (escritores), G0-B2 (árbol sin protección),
             G0-B3 (capabilities stale), G0-B5 (suite no medida) y
             BUN_PATH = ENVIRONMENT_CHECK_REQUIRED.

NEXT_EXACT_ACTION = OWNER autoriza checkpoint Git → aplicar el diff candidato a
             v2-integration/.gitignore, re-verificar cobertura con
             `git ls-files --others --exclude-standard -- approved` (= 408) y sólo entonces
             `git add` del árbol canónico. Nada de esto se ejecuta en este gate.

FINAL_VERDICT = CANONICAL_GIT_COVERAGE_CANDIDATE_READY
```

**STOP.**
