# PHOTO TEST RESULTS

```
gate:    V2_PHOTO_WORKER_TYPE_SAFETY_CANONICAL_APPLY_R1
árbol:   v2-integration/approved (real, ya aplicado)
runner:  vitest 4.1.11
```

## 1. Comando

```
vitest run \
  src/test/photo-derivative-processor.test.ts \
  src/test/photo-maintenance.test.ts \
  src/test/photo-derivative-supabase-io.test.ts \
  src/test/photo-orphan-scan.test.ts \
  src/test/photo-ports.test.ts \
  src/test/photo-mutation-ports.test.ts \
  src/test/photo-endpoint.test.ts
```

## 2. Resultado

```
Test Files  7 passed (7)
Tests       85 passed (85)
Duration    15.30s
```

Sin tests saltados, sin `todo`, sin red. No se rebajó ninguna assertion: no se
modificó ningún archivo de test.

## 3. Suites que dependen de los módulos tocados

Búsqueda de importadores de `derivative/{processor,maintenance,engine,supabase-io,orphan-scan}`
y de `tools/photo-worker` en tests:

| Suite | Depende de |
|---|---|
| `photo-derivative-processor.test.ts` | `processor`, `engine` |
| `photo-maintenance.test.ts` | `maintenance`, `contract` |
| `photo-derivative-supabase-io.test.ts` | `supabase-io` |
| `photo-orphan-scan.test.ts` | `orphan-scan` |

Las tres suites Photo restantes (`photo-ports`, `photo-mutation-ports`,
`photo-endpoint`) se ejecutaron igualmente como cobertura de contrato de la
vertical. No hay ninguna otra suite en `src/` que importe estos módulos.

## 4. Cobertura funcional relevante

| Comportamiento | Estado |
|---|---|
| processing → derivado → ready (`HAPPY_PATH`) | PASS |
| fallo persistido (`OVERSIZE`, `DIMENSIONS`, `DERIVATIVE_FAILURE`) | PASS |
| reintento (`MISSING_ORIGINAL`, `RPC_FAILURE`, `FAIL_CLOSED`) | PASS |
| idempotencia (`DUPLICATE_DELIVERY` ×2, `POLL_FALLBACK`) | PASS |
| sweep / caducidad (`photo-maintenance`) | PASS |
| reemplazo y retirada (`VERSION_REPLACED_MID_PROCESS`, `RETIRED_VERSION`) | PASS |
| frontera de usuario (`CROSS_USER_ATTEMPT`, `PATH_TRAVERSAL`) | PASS |

## 5. Límites

- `sharp` real no se ejecuta; los tests inyectan motores falsos.
- El camino `sweep --apply` del worker no tiene test unitario; la lógica de plan
  sí está cubierta.
- El worker no se arrancó: `HOST_STATUS = NOT_ASSIGNED`.

```
PHOTO_TESTS = 85/85 PASS
NETWORK     = NO
QA          = NO
PRODUCTION  = NO
```
