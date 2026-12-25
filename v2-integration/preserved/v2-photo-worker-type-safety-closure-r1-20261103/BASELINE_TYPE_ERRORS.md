# BASELINE TYPE ERRORS

```
gate:     V2_PHOTO_WORKER_TYPE_SAFETY_CLOSURE_R1
estado:   PREEXISTENTE (no introducido por ningún patch de este gate)
```

## 1. Comando

Desde una copia temporal de `approved/` (ver `TEMP_COPY_VALIDATION.md`):

```
tsc --noEmit --strict --target ES2022 --module ESNext \
    --moduleResolution Bundler --allowImportingTsExtensions \
    --skipLibCheck --types node tools/photo-worker/worker.ts
```

```
EXIT = 2
ERRORS = 2
```

## 2. Por qué el typecheck de la app no los ve

`approved/tsconfig.json` incluye sólo:

```
src/**/*.ts, src/**/*.tsx, vite.config.ts, vitest.config.ts, eslint.config.js
```

`tools/photo-worker/worker.ts` queda fuera. El typecheck de la app
(`tsc -p tsconfig.json`) da **0 errores** antes y después del candidato; estos
dos errores sólo aparecen al compilar el punto de entrada del worker.

Además `sharp` sólo está instalado en `tools/photo-worker/node_modules/sharp`
(0.35.5). Desde `src/server/photo/derivative/engine.ts` **no** es resoluble, y
por eso ese módulo declara su puerto de forma estructural en lugar de importar
el tipo real.

## 3. Error 1 — texto literal

```
tools/photo-worker/worker.ts(117,42): error TS2322: Type 'Sharp' is not assignable to type 'Readonly<{ rotate(): Readonly<...>; resize(width: number, height: number, options: { fit: string; position: string; }): Readonly<...>; blur(sigma: number): Readonly<...>; webp(options: { ...; }): Readonly<...>; metadata(): Promise<...>; toBuffer(): Promise<...>; }>'.
  Types of property 'resize' are incompatible.
    Type '{ (widthOrOptions?: number | ResizeOptions | null | undefined, height?: number | null | undefined, options?: ResizeOptions | undefined): Sharp; (options: ResizeOptions): Sharp; }' is not assignable to type '(width: number, height: number, options: { fit: string; position: string; }) => Readonly<{ ... }>'.
      Types of parameters 'options' and 'options' are incompatible.
        Type '{ fit: string; position: string; }' is not assignable to type 'ResizeOptions'.
          Types of property 'fit' are incompatible.
            Type 'string' is not assignable to type 'keyof FitEnum | undefined'.
```

Línea: `worker.ts:117`

```ts
engine: createSharpEngine((bytes) => sharp(bytes, { failOn: 'error', limitInputPixels: 40_000_000 })),
```

## 4. Error 2 — texto literal

```
tools/photo-worker/worker.ts(180,53): error TS2345: Argument of type '"upload_expired" | "processing_timeout"' is not assignable to parameter of type 'FailureCode'.
  Type '"upload_expired"' is not assignable to type 'FailureCode'.
```

Línea: `worker.ts:180`

```ts
const ok = await store.fail(action.versionId, action.reason);
```

## 5. Alcance de la línea 180

`action.reason` procede de `MaintenanceAction` (`maintenance.ts`), no de
`FailureCode`. `store` es el `JobStore` de `processor.ts`, que declaraba
`reason: FailureCode`. Ver `FAILURE_CODE_ANALYSIS.md`.

## 6. Estado

```
BASELINE_TS_ERRORS = 2
INTRODUCED_BY_PATCH  = NO
INTRODUCED_BY_THIS_GATE = NO
```
