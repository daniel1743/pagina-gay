# TEMP COPY VALIDATION

```
gate:        V2_PHOTO_WORKER_TYPE_SAFETY_CLOSURE_R1
modo:        LOCAL / CANDIDATE_DIFF_ONLY
QA:          NO EJECUTADO
PRODUCTION:  NO EJECUTADO
approved/:   SIN CAMBIOS APLICADOS
```

## 1. Entorno

| Elemento | Valor |
|---|---|
| Copia | `%TEMP%\pwts-r1` |
| Origen | `v2-integration/approved` (sólo lectura) |
| `node_modules` | junction a `approved/node_modules` (no se copió) |
| `tools/photo-worker/node_modules` | junction a `approved/tools/photo-worker/node_modules` |
| TypeScript | 5.9.3 (`approved/node_modules/typescript`) |
| sharp | 0.35.5, sólo para tipos en `worker.ts` |
| Red | ninguna |
| Limpieza | directorio temporal eliminado al cerrar el gate |

Se copiaron `src/`, `scripts/`, `tools/photo-worker/*.ts`, `package.json`,
`tsconfig.json`, `vitest.config.ts` y `vite.config.ts`. Los `node_modules` se
enlazaron, no se duplicaron: el compilador y el runner resuelven exactamente los
mismos paquetes que en el árbol canónico, y `approved/` permanece intacto.

## 2. Baseline

```
tsc --noEmit --strict --target ES2022 --module ESNext \
    --moduleResolution Bundler --allowImportingTsExtensions \
    --skipLibCheck --types node tools/photo-worker/worker.ts
```

```
tools/photo-worker/worker.ts(117,42): error TS2322  … Sharp / SharpLike.resize
tools/photo-worker/worker.ts(180,53): error TS2345  … upload_expired / FailureCode
EXIT = 2
ERRORS = 2
```

Typecheck de la app sobre el baseline:

```
tsc -p tsconfig.json
EXIT = 0
ERRORS = 0
```

## 3. Candidato

Se aplicaron las dos ediciones descritas en `SHARP_TYPE_ANALYSIS.md` y
`FAILURE_CODE_ANALYSIS.md` **sólo en la copia temporal**.

```
tsc --noEmit … tools/photo-worker/worker.ts
EXIT = 0
ERRORS = 0

tsc -p tsconfig.json
EXIT = 0
ERRORS = 0
```

### Comparación exigida

| Métrica | Esperado | Obtenido |
|---|---|---|
| `BASELINE_TS_ERRORS` | 2 | 2 |
| `CANDIDATE_TS_ERRORS` | 0 | 0 |
| `NEW_TS_ERRORS` | 0 | 0 |
| `RUNTIME_BEHAVIOR_CHANGED` | NO | NO |
| `WORKER_PATCH_STILL_APPLIES` | YES | YES |

### Por qué no hay cambio de runtime

El diff añade exclusivamente alias de tipo y comentarios:

```
+export type SharpFit = 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
+export type MaintenanceCloseReason = 'upload_expired' | 'processing_timeout';
+export type FailReason = FailureCode | MaintenanceCloseReason;
```

y sustituye una anotación de parámetro (`FailureCode` → `FailReason`) y un
literal de tipo (`string` → `SharpFit`). Ninguna sentencia ejecutable nueva, ni
eliminada, ni reordenada. Bun/TypeScript borran los tipos al ejecutar.

## 4. Contenido del diff

| Métrica | Valor |
|---|---|
| Archivos | 2 |
| Hunks | 3 |
| Líneas añadidas | 32 (`git apply --stat`) |
| Líneas eliminadas | 2 |
| `any` añadidos | 0 |
| `@ts-ignore` / `@ts-expect-error` | 0 |
| Cambios en `worker.ts` | 0 |

SHA-256 del diff:

```
14664c0f6b7047bba6f97823480c418db57ae44f19185dffe79e1267d2723348
```

## 5. Integridad del árbol canónico

| Archivo | SHA-256 (sin cambios) |
|---|---|
| `engine.ts` (base) | `381af4824ded7125c9c60cf77c3886f49f49fd583bd62ecaac0a205b9704db14` |
| `processor.ts` (base) | `ea9a27c5f193a1d80db26e7f7e37de1ca818843a35f77df130043409f95f66a7` |
| `worker.ts` | `94b62c64b544c2879ded3a1d7b1133cdcbca5f29cebc1e273b3584a1e0874992` |
| `PHOTO_P1_CANONICAL_CANDIDATE.sql` | `6542b7aa…3972` |
| `PHOTO_P1_VERIFIER_READONLY.sql` | `cd0f0456…4d021` |
| `PHOTO_P1_ROLLBACK.sql` | `2fbab03b…bf008` |

`git apply --check` del candidato contra `v2-integration/approved`:

```
CANDIDATE_GIT_APPLY_CHECK = PASS (no aplicado)
```

## 6. Qué NO prueba

| No probado | Por qué |
|---|---|
| Ejecución real del worker | sin host (`HOST_STATUS = NOT_ASSIGNED`) |
| Procesamiento real con libvips | el motor por defecto es `unavailableEngine`; los tests lo verifican |
| Storage/PostgREST reales | sin red; dobles locales |
| RLS/grants de Production | fuera de alcance |
| Comportamiento de terceros | requiere P2 y actores reales |

Nada de esto se presenta como evidencia de Production.
