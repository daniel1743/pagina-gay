# INSERT RESULTS — contrato filtrado del producto

**Gate:** `V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1`
**Target:** `lbabocnkvdxjuddbaarn` (QA)
**Corrida:** `rtrecert-20261103-fdbc94` (`RECERT_RUN_RESULT.json`)
**Contrato:** `postgres_changes` INSERT, `schema=public`, `table=messages`,
`filter=room_id=eq.principal`, suscriptor **autenticado** (JWT real).

---

## 1. Resultado

```text
INSERT_SUBSCRIPTION   = PASS
INSERT_EVENT_RECEIVED = YES
ASYNC_SYSTEM_ERRORS   = 0
DUPLICATES            = 0
```

## 2. Detalle

| Comprobación | Resultado |
|---|---|
| Preflight de la misma suscripción filtrada | aceptada (`JOIN_OK`, 0 errores async) |
| `phx_join` del canal INSERT | `ok` (885 ms) |
| Frame `system` asíncrono (ventana 4 s) | **0 errores** |
| Envío canónico (autor A, RLS de INSERT) | `201`, id `45ff77dd-5be1-433f-ad3c-7a4d916068ba` |
| Evento entregado | **SÍ**, 633 ms |
| Tipo | `INSERT` |
| Tabla | `messages` |
| `record.id` = id enviado | **SÍ** |
| `record.room_id` = `principal` | **SÍ** |
| `record.author_id` = autor A | **SÍ** |
| `record.content` = contenido enviado | **SÍ** |
| Duplicados | **0** (`matches = 1`) |
| `system` errors acumulados | **0** |

Contenido: `QA realtime recert fixture rtrecert-20261103-fdbc94 msg1`.

## 3. Nota sobre el rol del suscriptor

Una suscripción filtrada idéntica hecha **sin JWT (anon)** es rechazada con
`invalid column for filter room_id`, porque `anon` no tiene grants sobre
`messages`. Con JWT **authenticated** —el camino del producto— es aceptada.
Evidencia: `FILTER_AUTH_PROBE.json` y `FILTER_CONTROL_PROBE.json`.

## 4. Limpieza

Fixture eliminado por id exacto. Residual: **0**. Ver `CLEANUP_PROOF.md`.
