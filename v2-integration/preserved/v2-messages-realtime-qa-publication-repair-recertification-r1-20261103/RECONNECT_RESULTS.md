# RECONNECT RESULTS — reconexión y evento posterior

**Gate:** `V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1`
**Target:** `lbabocnkvdxjuddbaarn` (QA)
**Corrida:** `rtrecert-20261103-fdbc94` (`RECERT_RUN_RESULT.json`)
**Modo:** contrato del producto, `filter=room_id=eq.principal`, suscriptor
**autenticado** (JWT real).

---

## 1. Resultado

```text
RECONNECT             = PASS
EVENT_AFTER_RECONNECT = YES
ASYNC_SYSTEM_ERRORS   = 0
DUPLICATES            = 0
```

## 2. Secuencia ejecutada

1. Canal combinado INSERT+UPDATE filtrado, abierto y validado.
2. Canal cerrado (`ws.close()`).
3. Nueva conexión WebSocket y nuevo `phx_join` combinado filtrado.
4. Escritura posterior a la reconexión: `UPDATE` de `msg2`
   (`56184ce1-cd8e-425a-a5a5-93473c3584cd`), no un tercer INSERT, para respetar
   el límite de 2 mensajes sintéticos.

| Comprobación | Resultado |
|---|---|
| Reconexión `phx_join` | `ok` (1631 ms) |
| Frame `system` asíncrono tras reconectar | **0 errores** |
| Escritura post-reconnect | `200` |
| Evento recibido tras reconectar | **SÍ**, 897 ms |
| Tipo | `UPDATE` |
| `record.id` = `msg2` | **SÍ** |
| Contenido coincide | **SÍ** (`… edited-after-reconnect`) |
| Duplicados | **0** (`matches = 1`) |
| Suscripciones (`join_ok`) en la nueva conexión | **1** |
| `system` errors acumulados tras reconectar | **0** |

## 3. Lectura

La reconexión re-suscribe correctamente el canal filtrado y entrega eventos
posteriores sin duplicar la suscripción ni acumular errores.

## 4. Limpieza

`msg2` eliminado por id exacto. Residual: **0**. Ver `CLEANUP_PROOF.md`.
