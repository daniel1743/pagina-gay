# RUNTIME DIFF AUDIT

```
gate:   V2_PHOTO_WORKER_TYPE_SAFETY_CANONICAL_APPLY_R1
objetivo: demostrar que el diff aplicado no cambia runtime
```

## 1. Líneas modificadas

### Añadidas (32), clasificadas

| Línea | Clase |
|---|---|
| `export type SharpFit = 'cover' \| 'contain' \| 'fill' \| 'inside' \| 'outside';` | alias de tipo (se borra al compilar) |
| `resize(width, height, options: { fit: SharpFit; position: string }): SharpLike;` (sustituye a la anterior) | firma dentro de un tipo |
| `export type MaintenanceCloseReason = 'upload_expired' \| 'processing_timeout';` | alias de tipo |
| `export type FailReason = FailureCode \| MaintenanceCloseReason;` | alias de tipo |
| `fail(versionId: string, reason: FailReason): Promise<boolean>;` (sustituye a la anterior) | firma dentro de un tipo |
| comentarios `/** … */` y `* …` | documentación |

No hay ninguna sentencia: ni asignaciones, ni llamadas, ni imports, ni exports
de valor.

### Eliminadas (2)

| Línea | Motivo |
|---|---|
| `resize(… options: { fit: string; position: string }): SharpLike;` | sustituida por la firma con `SharpFit` |
| `fail(versionId: string, reason: FailureCode): Promise<boolean>;` | sustituida por la firma con `FailReason` |

```
EXECUTABLE_STATEMENTS_ADDED   = 0
EXECUTABLE_STATEMENTS_REMOVED = 0
EXECUTABLE_STATEMENTS_CHANGED = 0
IMPORTS_CHANGED               = 0
VALUE_EXPORTS_CHANGED         = 0
```

## 2. Por qué no hay efecto en ejecución

- `import type`/`export type`: TypeScript y Bun eliminan los alias de tipo.
  `SharpFit`, `MaintenanceCloseReason` y `FailReason` no existen en runtime.
- Las dos firmas modificadas viven dentro de tipos (`SharpLike`, `JobStore`); no
  generan código.
- Ningún valor, constante, función ni orden de ejecución cambia.
- `createSharpEngine` sigue llamando exactamente a `rotate` → `resize` → `blur`
  → `webp` → `toBuffer` con los mismos argumentos: `'cover'` y `'attention'`
  eran y siguen siendo válidos.

## 3. Comprobaciones residuales

| Chequeo | engine.ts | processor.ts |
|---|---|---|
| `any` | 0 | 0 |
| `@ts-ignore` | 0 | 0 |
| `@ts-expect-error` | 0 | 0 |
| `CRLF` | 0 | 0 |

```
ANY_ADDED        = 0
TS_IGNORE_ADDED  = 0
TS_EXPECT_ADDED  = 0
```

## 4. Prueba de identidad baseline + candidato

Reaplicar el candidato en reversa sobre los archivos actuales reproduce
exactamente el baseline:

```
engine.ts    → 381af4824ded7125c9c60cf77c3886f49f49fd583bd62ecaac0a205b9704db14
processor.ts → ea9a27c5f193a1d80db26e7f7e37de1ca818843a35f77df130043409f95f66a7
```

No hay cambios adicionales no registrados en el candidato.

## 5. Conclusión

```
RUNTIME_BEHAVIOR_CHANGED = NO
```
