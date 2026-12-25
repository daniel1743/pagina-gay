# COMBINED CHANNEL RESULTS — INSERT + UPDATE en el mismo canal

**Gate:** `V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1`
**Target:** `lbabocnkvdxjuddbaarn` (QA)
**Corrida:** `rtrecert-20261103-fdbc94` (`RECERT_RUN_RESULT.json`)
**Modo:** contrato del producto, `filter=room_id=eq.principal`, suscriptor
**autenticado** (JWT real).

---

## 1. Contrato real del producto

`src/services/supabaseChatService.js` crea un único canal
`supabase:room:${roomId}:messages` y registra en él:

- `postgres_changes` **INSERT** (línea 298),
- `postgres_changes` **UPDATE** (línea 319),
- `postgres_changes` de reacciones (línea 333),

con `filter: room_id=eq.${roomId}`.

## 2. Resultado

```text
COMBINED_INSERT_UPDATE = PASS
ASYNC_SYSTEM_ERRORS    = 0
```

| Comprobación | Resultado |
|---|---|
| `phx_join` combinado | `ok` (909 ms) |
| `response.postgres_changes[].event` | `["INSERT", "UPDATE"]` |
| Frame `system` asíncrono | **0 errores** |
| UPDATE de `msg1` | `200` |
| INSERT de `msg2` | `201`, id `56184ce1-cd8e-425a-a5a5-93473c3584cd` |
| Evento UPDATE recibido | **SÍ**, `msg1`, contenido editado |
| Evento INSERT recibido | **SÍ**, `msg2`, `matches = 1` |
| Ambos en el **mismo** canal/join | **SÍ** |
| Duplicados | **0** |
| `system` errors acumulados | **0** |

## 3. Nota de medición

`update_latency_ms = -1309` es un artefacto del harness: las dos escrituras se
emitieron antes de llamar a `waitForEvent`; el frame UPDATE ya estaba en el
buffer cuando el waiter arrancó. El evento se recibió, coincide con el id y el
contenido esperados, y `matches = 1`. `insert_latency_ms = 184` es la medición
directa.

## 4. Lectura

El patrón exacto del producto —un canal, INSERT + UPDATE, filtrado por
`room_id`— funciona y entrega ambos eventos sin duplicados ni errores
asíncronos.

## 5. Limpieza

`msg1` y `msg2` eliminados por id exacto. Residual: **0**. Ver
`CLEANUP_PROOF.md`.
