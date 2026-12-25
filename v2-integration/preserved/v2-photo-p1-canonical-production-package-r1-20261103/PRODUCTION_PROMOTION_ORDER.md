# PRODUCTION PROMOTION ORDER

```
gate:      V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1
target:    uvggszuvxdrdbaaedqyr
estado:    PROPUESTO / NO EJECUTADO
```

Secuencia para la ventana autorizada. Ningún paso se ejecutó.

## 0. Precondiciones comunes

| Precondición | Estado hoy |
|---|---|
| Paquete aprobado por el dueño | NO |
| Ventana de Production abierta | NO |
| Host persistente asignado | NO (`NOT_ASSIGNED`) |
| P1 no aplicado previamente | SÍ (0/9 tablas, 0/2 buckets) |
| P2 no requerido para P1A–P1F | SÍ, salvo exhibits de terceros |

## 1. Secuencia

### P1A — Canonical photo core

| | |
|---|---|
| Artefacto | `PHOTO_P1_CANONICAL_CANDIDATE.sql` |
| Ejecuta | dueño / DBA |
| Duración | una transacción |
| Incluye | 4 tablas, 9 RPC, 3 triggers, policy de Storage, buckets |
| No incluye | P2, datos de usuario, fixtures |
| Éxito | `NOTICE: PHOTO_P1_CANONICAL_READY`, commit |
| Fallo | excepción ⇒ rollback total, sin cambios |
| Punto de rollback | `PHOTO_P1_ROLLBACK.sql` |

> Los buckets se crean **dentro** de P1A a propósito: esquema y Storage nacen en
> la misma transacción. P1B no los crea; los verifica.

### P1B — Storage buckets/config

| | |
|---|---|
| Artefacto | `PHOTO_P1_STORAGE_CONFIG.md` + checks `SB1`–`SB7` |
| Ejecuta | dueño / DBA (sólo lectura) |
| Comprueba | privacidad, límites, MIME, policy INSERT, ausencia de SELECT/UPDATE/DELETE |
| Éxito | 7/7 |
| Fallo | rollback P1A |

### P1C — Verifier

| | |
|---|---|
| Artefacto | `PHOTO_P1_VERIFIER_READONLY.sql` |
| Ejecuta | dueño / DBA (sólo lectura) |
| Éxito | `PHOTO_P1_VERIFIER_RESULT=PASS` (29/29) |
| Fallo | `FAIL` ⇒ rollback; `INCOMPLETE` ⇒ no se aprueba |
| Criterio | ningún `FAIL` y ningún `UNREADABLE` |

### P1D — Worker patch

| | |
|---|---|
| Artefacto | `PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff` |
| Ejecuta | dueño / operador |
| Requisito | release `approved` presente |
| Aplica | `apply-patch.sh` (exige `PATCH_APPLY_CONFIRM=YES`) |
| Éxito | `PATCH_APPLIED=YES`, `PATCH_APPLY_CHECK=PASS` |
| Fallo | el release no arranca: el guard QA sigue activo |
| Reversible | sí, revirtiendo el diff; no afecta a la base |

Puede ejecutarse en paralelo con P1A–P1C: es cambio de código, no de datos.

### P1E — Host assignment

| | |
|---|---|
| Requisito | Linux + systemd, Bun 1.3.x, usuario `chactivo-photo` |
| Ejecuta | dueño |
| Éxito | unidad instalada, `env-verify.sh` PASS |
| Fallo | no se arranca; P1A–P1D quedan aplicados pero inertes |

### P1F — Worker start

| | |
|---|---|
| Requisito | P1A + P1C PASS + P1D aplicado + P1E completo |
| Ejecuta | dueño |
| Éxito | `worker.ready` en journal con `target=production` |
| Fallo | `worker.fatal` / `worker.refused`; revisar ref y env |
| Rollback | `systemctl stop`; no borra datos |

### P1G — Production E2E photo

| | |
|---|---|
| Requisito | P1F con el worker vivo |
| Ejecuta | dueño (actores reales, datos de prueba controlados) |
| Comprueba | upload → processing → ready; original privado; derivado servido |
| Esperado sin P2 | `/api/photo/blur` a terceros: `403 ONBOARDING_REQUIRED` |
| Esperado sin P2 | reveal: RPC ausente |
| Éxito parcial | upload y procesamiento funcionan; terceros no ven foto |
| Limpieza | borrar versiones/objetos de prueba con autorización explícita |

P1G **no** puede declarar Photo completo: la exhibición a terceros es P2
(MORADO).

## 2. Diagrama

```
P1A ──► P1B ──► P1C ──┬──► P1F ──► P1G
                      │
P1D ──────────────────┤
P1E ──────────────────┘
```

P1D y P1E pueden avanzar en paralelo a P1A–P1C. P1F exige todo lo anterior.

## 3. Rollback por fase

| Fase | Rollback |
|---|---|
| P1A/P1B/P1C | `PHOTO_P1_ROLLBACK.sql` (aborta si hay datos u objetos) |
| P1D | revertir el diff en el release |
| P1E | desinstalar unidad; no toca la base |
| P1F | `systemctl stop`; la base queda |
| P1G | limpieza acotada de datos de prueba |

El rollback de esquema **no** es un borrado de fotos. Si hay datos reales, se
detiene y decide el dueño.

## 4. Fuera de esta secuencia

- P2 (elegibilidad, persona, onboarding, reveal RPC): MORADO.
- Normas: `BLOCKED_OWNER_DECISION`.
- Regeneración del build cliente limpio: recomendada, no bloqueante para P1.
- `user-media`, `rooms`, `messages`: `DO_NOT_TOUCH`.
