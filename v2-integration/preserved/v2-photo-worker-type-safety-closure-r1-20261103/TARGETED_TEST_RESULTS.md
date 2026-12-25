# TARGETED TEST RESULTS

```
gate:       V2_PHOTO_WORKER_TYPE_SAFETY_CLOSURE_R1
entorno:    copia temporal + vitest local
red:        NINGUNA
QA:         NO EJECUTADO
PRODUCTION: NO EJECUTADO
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

| Árbol | Test Files | Tests | Duration |
|---|---|---|---|
| baseline (original) | 7 passed (7) | **85 passed (85)** | 13.47s |
| candidato | 7 passed (7) | **85 passed (85)** | 11.23s |

Ningún test se saltó, ninguno fue `todo`, ninguno requirió red. Los dobles de
PostgREST/Storage son locales. La suite se ejecutó dos veces sobre la misma
copia temporal, restaurando los dos archivos entre ejecuciones.

## 3. Cobertura de los comportamientos críticos

| Comportamiento | Test(s) | Resultado |
|---|---|---|
| original → processing | `photo-mutation-ports` · «upload escribe en la ruta exacta…»; «activate envía la versión esperada y mapea processing» | PASS |
| processing → derivado | `photo-derivative-processor` · `HAPPY_PATH` (blur + upload a `profile-blurred`) | PASS |
| derivado → ready | `HAPPY_PATH` · `photo_set_derivative` ok ⇒ `activated` | PASS |
| estado de fallo | `OVERSIZE`, `DIMENSIONS`, `INVALID_MIME`, `DERIVATIVE_FAILURE`, `DERIVATIVE_TOO_BIG` | PASS |
| reintento | `MISSING_ORIGINAL`, `RPC_FAILURE`, `RETRY_AFTER_FAILURE`, `FAIL_CLOSED` ×3 | PASS |
| idempotencia | `DUPLICATE_DELIVERY` ×2, `POLL_FALLBACK`, reintento de subida 409 | PASS |
| sweep (plan) | `photo-maintenance` · caducidad, otro perfil, ruta viva, retired, umbral | PASS |
| retirada / reemplazo | `VERSION_REPLACED_MID_PROCESS`, `RETIRED_VERSION/TARGET` | PASS |
| frontera de usuario | `CROSS_USER_ATTEMPT`, `PATH_TRAVERSAL` | PASS |
| contrato de puertos | `photo-ports`, `photo-mutation-ports` | PASS |

## 4. Límites de esta ejecución

| Límite | Detalle |
|---|---|
| `sharp` real no ejecutado | los tests inyectan motores falsos y comprueban que `unavailableEngine` falla cerrado |
| sweep `--apply` no ejecutado | requiere PostgREST/Storage reales; la lógica de plan sí está cubierta |
| transición SQL `original → processing` no re-ejecutada | es `photo_activate` en la base; se validó en el arnés PostgreSQL del gate P1, no aquí |
| worker no arrancado | sin host (`HOST_STATUS = NOT_ASSIGNED`) |

## 5. Relación con el diff

El candidato es **sólo de tipos**. El objetivo de esta suite no es probar una
funcionalidad nueva, sino confirmar que el estrechamiento de `SharpLike.resize`
y la ampliación del parámetro de `JobStore.fail` no alteran ningún
comportamiento observable. Los 85 tests pasan idénticamente antes y después.

```
TESTS_PASSED = 85/85
TEST_FILES   = 7/7
NETWORK_USED = NO
```
