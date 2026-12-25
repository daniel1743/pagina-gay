# V2 · PHOTO WORKER TYPE SAFETY CLOSURE R1

```
gate:        V2_PHOTO_WORKER_TYPE_SAFETY_CLOSURE_R1
modo:        LOCAL / CANDIDATE_DIFF_ONLY
fecha:       2026-11-03
target:      uvggszuvxdrdbaaedqyr (sólo contexto; no se tocó)
veredicto:   PHOTO_WORKER_TYPE_SAFETY_CANDIDATE_READY
```

## 1. Qué cierra este gate

El paquete anterior dejó dos errores de TypeScript preexistentes en
`tools/photo-worker/worker.ts`. El patch de Production no los introdujo
(`PATCH_REGRESSION = NO`), pero el worker no estaba limpio de tipos
(`WORKER_TYPECHECK_CLEAN = NO`).

Este gate los clasifica y propone un diff mínimo. **No se aplicó al árbol
canónico.**

| Antes | Después (candidato) |
|---|---|
| 2 errores | 0 errores |
| `Sharp` no asignable a `SharpLike` | `SharpFit` con los literales reales |
| `upload_expired` no asignable a `FailureCode` | el puerto acepta ambos vocabularios |

## 2. Archivos tocados por el candidato

Dos archivos, ambos contratos de tipo. Ninguna línea de runtime.

| Archivo | Cambio |
|---|---|
| `src/server/photo/derivative/engine.ts` | `SharpFit` + `resize(options.fit)` con literales reales |
| `src/server/photo/derivative/processor.ts` | `MaintenanceCloseReason`, `FailReason`, `JobStore.fail(reason: FailReason)` |

No se toca `tools/photo-worker/worker.ts`: los dos errores se reportan ahí
porque ahí se satisface la interfaz, pero la causa está en los contratos que
consume.

## 3. Lo que NO se tocó

| Objeto | Estado |
|---|---|
| `PHOTO_P1_CANONICAL_CANDIDATE.sql` | intacto (`6542b7aa…3972`) |
| `PHOTO_P1_VERIFIER_READONLY.sql` | intacto (`cd0f0456…4d021`) |
| `PHOTO_P1_ROLLBACK.sql` | intacto (`2fbab03b…bf008`) |
| `tools/photo-worker/worker.ts` | intacto (`94b62c64…74992`) |
| `approved/` | sin cambios aplicados |
| QA `lbabocnkvdxjuddbaarn` | sin cambios |
| Production `uvggszuvxdrdbaaedqyr` | sin cambios |
| Storage | sin cambios |

## 4. Clasificación de los dos errores

| ID | Símbolo | Clase | Decisión |
|---|---|---|---|
| E1 | `SharpLike.resize` | `INCORRECT_LOCAL_INTERFACE` | estrechar la interfaz local, sin importar sharp |
| E2 | `JobStore.fail` | `PORT_CONTRACT_TOO_NARROW` | no ampliar `FailureCode`; el puerto acepta dos vocabularios |

Detalle en `SHARP_TYPE_ANALYSIS.md` y `FAILURE_CODE_ANALYSIS.md`.

## 5. Validación (sólo copia temporal)

| Chequeo | Resultado |
|---|---|
| `tsc` worker · baseline | 2 errores |
| `tsc` worker · candidato | **0 errores** |
| `tsc -p tsconfig.json` · baseline | 0 errores |
| `tsc -p tsconfig.json` · candidato | 0 errores |
| Patch de Production + candidato · `tsc` | 0 errores |
| Tests de foto (7 archivos) | **85/85 PASS** |
| `git apply --check` del candidato | PASS |
| `git apply --check` del patch de Production | PASS |

No hay `any`, `@ts-ignore` ni `@ts-expect-error` en el diff.

## 6. Límites declarados

- La validación es local. No es evidencia de Production.
- No se ejecutó el worker: no hay host asignado (`HOST_STATUS = NOT_ASSIGNED`).
- `sharp` real no se ejecutó en los tests; el motor por defecto es
  `unavailableEngine` y los tests lo verifican.
- El gate QA `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1` sigue
  `CERTIFIED / FROZEN_100`; no se reabrió.
- El candidato **no** está aplicado; aplicarlo es una decisión del dueño.

## 7. Archivos del paquete

```
README.md
BASELINE_TYPE_ERRORS.md
SHARP_TYPE_ANALYSIS.md
FAILURE_CODE_ANALYSIS.md
PHOTO_WORKER_TYPE_SAFETY_CANDIDATE.diff
TEMP_COPY_VALIDATION.md
TARGETED_TEST_RESULTS.md
PRODUCTION_PATCH_COMPATIBILITY.md
STATUS.json
SHA256SUMS.txt
```

## 8. Salida

```
GATE                          = V2_PHOTO_WORKER_TYPE_SAFETY_CLOSURE_R1
BASELINE_TS_ERRORS            = 2
CANDIDATE_TS_ERRORS           = 0
NEW_TS_ERRORS                 = 0
RUNTIME_BEHAVIOR_CHANGED      = NO
WORKER_PATCH_STILL_APPLIES    = YES
PATCH_REGRESSION              = NO
WORKER_TYPECHECK_CLEAN        = YES (candidato)
CANDIDATE_APPLIED             = NO
FINAL_VERDICT                 = PHOTO_WORKER_TYPE_SAFETY_CANDIDATE_READY
```
