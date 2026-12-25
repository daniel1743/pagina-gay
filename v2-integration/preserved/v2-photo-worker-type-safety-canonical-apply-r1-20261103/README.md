# V2 · PHOTO WORKER TYPE SAFETY · CANONICAL APPLY R1

```
gate:        V2_PHOTO_WORKER_TYPE_SAFETY_CANONICAL_APPLY_R1
fecha:       2026-11-03
árbol:       v2-integration/approved
clase:       LOCAL_APPLY / NOT_COMMITTED / NOT_PUSHED
veredicto:   PHOTO_WORKER_TYPE_SAFETY_CANONICAL_CERTIFIED
```

## 1. Qué se aplicó

Exactamente `PHOTO_WORKER_TYPE_SAFETY_CANDIDATE.diff`
(SHA-256 `14664c0f…3348`), aprobado en el gate anterior:

| Archivo | Cambio |
|---|---|
| `src/server/photo/derivative/engine.ts` | `SharpFit` + `resize(fit)` con literales reales |
| `src/server/photo/derivative/processor.ts` | `MaintenanceCloseReason`, `FailReason`, `JobStore.fail(reason: FailReason)` |

```
FILES_CHANGED = 2
+32 / -2 · 3 hunks
EXECUTABLE_STATEMENTS_CHANGED = 0
```

Ningún otro archivo se modificó. `tools/photo-worker/worker.ts` conserva
`94b62c64…74992`.

## 2. Resultado

| Chequeo | Antes | Después |
|---|---|---|
| Worker `tsc` | 2 errores | **0** |
| App `tsc -p tsconfig.json` | 0 | **0** |
| Tests Photo | 85/85 | **85/85** |
| Patch P1D `git apply --check` | PASS | **PASS** (no aplicado) |
| `any` / `@ts-ignore` / `@ts-expect-error` añadidos | — | **0** |

## 3. Incidente de fin de línea (resuelto)

`git apply` con `core.autocrlf=true` convirtió los dos archivos a CRLF. Se
detectó, se revirtió el contenido, se restauró LF byte a byte (verificado por
SHA-256 del baseline) y se reaplicó con `git -c core.autocrlf=false apply`.
Los archivos finales son byte a byte los del candidato validado y usan LF, como
el resto del árbol. Detalle en `PRE_APPLY.md`.

## 4. Lo que NO se hizo

| Acción | Estado |
|---|---|
| `tools/photo-worker/worker.ts` | sin cambios |
| Patch P1D | no aplicado |
| SQL P1 / Storage | sin cambios |
| QA `lbabocnkvdxjuddbaarn` | sin acceso |
| Production `uvggszuvxdrdbaaedqyr` | sin acceso |
| Supabase / photo schema | sin cambios |
| frontend / Principal500 / Norms | sin cambios |
| Worker | no arrancado |
| Deploy / push / commit | no ejecutados |

## 5. Límites

- La certificación es **local**: typecheck + tests + diff audit.
- Sin host (`HOST_STATUS = NOT_ASSIGNED`) no hay evidencia de ejecución real.
- Sin autorización de Production no hay evidencia remota.
- `sharp`/libvips no se ejecutaron en tests; el motor por defecto falla cerrado.
- El cambio queda en el workspace; el dueño decide cuándo commitear.

## 6. Re-verificación

El gate se re-invocó sobre el mismo árbol. Estado comprobado de nuevo:

| Chequeo | Resultado |
|---|---|
| Hashes actuales | `aebab990…` / `92cd4ef5…` (= salida del candidato) |
| Cambios de terceros desde la aplicación | ninguno |
| `git apply --check` del candidato | no aplicable: su post-estado ya está presente (no es conflicto) |
| Worker `tsc` | 0 errores |
| App `tsc -p tsconfig.json` | 0 errores |
| Tests Photo | 85/85 PASS |
| Patch P1D `git apply --check` | PASS (no aplicado) |

`SCOTTX = WRITER_CLOSED`

## 7. Archivos del paquete

```
README.md
PRE_APPLY.md
APPLIED_DIFF.md
TYPECHECK_RESULT.md
PHOTO_TEST_RESULTS.md
PRODUCTION_PATCH_COMPATIBILITY.md
RUNTIME_DIFF_AUDIT.md
STATUS.json
SHA256SUMS.txt
```

## 8. Salida

```
GATE                          = V2_PHOTO_WORKER_TYPE_SAFETY_CANONICAL_APPLY_R1
CANDIDATE_SHA_MATCH           = YES
APPLY_CHECK                   = PASS
APPLIED                       = YES (workspace; no commit, no push)

FILES_CHANGED                 = 2
EXECUTABLE_STATEMENTS_CHANGED = 0

WORKER_TS_ERRORS              = 0
APP_TS_ERRORS                 = 0

PHOTO_TESTS                   = 85/85 PASS
PRODUCTION_PATCH_COMPATIBLE   = YES

ANY_ADDED                     = 0
TS_IGNORE_ADDED               = 0

QA_CHANGED                    = NO
PRODUCTION_CHANGED            = NO
STORAGE_CHANGED               = NO
WORKER_STARTED                = NO
DEPLOY                        = NO
PUSH                          = NO

FINAL_VERDICT                 = PHOTO_WORKER_TYPE_SAFETY_CANONICAL_CERTIFIED
SCOTTX                        = WRITER_CLOSED
```
