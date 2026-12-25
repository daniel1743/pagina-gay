# UPDATE RESULTS — contrato filtrado del producto

**Gate:** `V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1`
**Target:** `lbabocnkvdxjuddbaarn` (QA)
**Corrida:** `rtrecert-20261103-fdbc94` (`RECERT_RUN_RESULT.json`)
**Contrato:** `postgres_changes` UPDATE, `schema=public`, `table=messages`,
`filter=room_id=eq.principal`, suscriptor **autenticado** (JWT real).

---

## 1. Resultado

```text
UPDATE_SUBSCRIPTION   = PASS
UPDATE_EVENT_RECEIVED = YES
ASYNC_SYSTEM_ERRORS   = 0
DUPLICATES            = 0
```

## 2. Detalle

Escritura: `PATCH public.messages?id=eq.<msg1>` con `service_role`, **sólo**
sobre el fixture sintético `45ff77dd-5be1-433f-ad3c-7a4d916068ba`. No existe
política RLS de UPDATE para `messages` en esta base (sólo SELECT e INSERT), y
este gate no crea políticas; la escritura es una escritura de prueba del
harness sobre su propio fixture.

| Comprobación | Resultado |
|---|---|
| `phx_join` del canal UPDATE | `ok` (2623 ms) |
| Frame `system` asíncrono | **0 errores** |
| `PATCH` del fixture | `200`, id `45ff77dd-…` |
| Evento entregado | **SÍ** |
| Tipo | `UPDATE` |
| `record.id` | coincide con el fixture |
| `record.content` | coincide con el texto editado |
| Duplicados | **0** (`matches = 1`) |
| `system` errors acumulados | **0** |

Contenido tras la edición: `QA realtime recert fixture
rtrecert-20261103-fdbc94 msg1 edited-1`.

## 3. Nota de medición

La latencia relativa registrada es `-211` ms: el frame UPDATE se recibió antes
de que el waiter empezara a medir (la respuesta HTTP del `PATCH` llegó después
del evento). El evento se recibió (`matches = 1`) y el contenido coincide; no
es un fallo de entrega.

## 4. Limpieza

Fixture eliminado por id exacto. Residual: **0**. Ver `CLEANUP_PROOF.md`.
