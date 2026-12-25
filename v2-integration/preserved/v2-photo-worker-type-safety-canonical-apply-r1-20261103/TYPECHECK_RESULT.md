# TYPECHECK RESULT

```
gate:   V2_PHOTO_WORKER_TYPE_SAFETY_CANONICAL_APPLY_R1
árbol:  v2-integration/approved (real, ya aplicado)
```

## 1. Worker focalizado

```
./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module ESNext \
    --moduleResolution Bundler --allowImportingTsExtensions \
    --skipLibCheck --types node tools/photo-worker/worker.ts
```

```
EXIT = 0
ERRORS = 0
```

Antes del candidato (medido en el gate anterior y en copia temporal) reportaba
2 errores: `TS2322` en `worker.ts:117` y `TS2345` en `worker.ts:180`.

## 2. App

```
./node_modules/.bin/tsc -p tsconfig.json
```

```
EXIT = 0
ERRORS = 0
```

El tsconfig de la app incluye `src/**/*.ts`, por lo que este comando compila
`engine.ts` y `processor.ts` en el contexto real del proyecto (incluida la
resolución de `sharp` ausente desde `src/`, que el contrato estructural evita).

## 3. Comparación

| Compilación | Baseline | Aplicado |
|---|---|---|
| worker (`worker.ts`) | 2 | **0** |
| app (`tsc -p tsconfig.json`) | 0 | **0** |

```
WORKER_TS_ERRORS = 0
APP_TS_ERRORS    = 0
NEW_TS_ERRORS    = 0
```

## 4. Nota

`package.json` declara `typecheck` con `tsgo`. Este gate ejecuta `tsc` del
proyecto, que es el compilador usado para reproducir y medir los dos errores y
el exigido en el encargo (`app tsc -p tsconfig.json`). No se cambió ninguna
configuración de compilación.
