# V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1

**Gate:** `V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1`
**Agente:** MORADO / AGENTE 2
**Fecha:** 2026-11-03
**Target:** `lbabocnkvdxjuddbaarn` (QA)
**Production:** `uvggszuvxdrdbaaedqyr` — **NO CONTACTADA**
**Veredicto:** `MESSAGES_REALTIME_QA_DELIVERY_CERTIFIED`

---

## 1. Resultado en una frase

La publicación se reparó (`public.messages` es miembro), y el **contrato real
del producto** —suscripción `postgres_changes` **con filtro**
`room_id=eq.principal`, canal INSERT+UPDATE, como suscriptor autenticado— quedó
**certificado extremo a extremo**: INSERT, UPDATE, combinado, reconexión y
evento posterior, con **0 errores asíncronos**, 2 fixtures y limpieza exacta.

```text
PUBLICATION_EXISTS              = YES
PUBLICATION_FOR_ALL_TABLES      = FALSE
MESSAGES_ALREADY_MEMBER_PRE     = FALSE
PUBLICATION_REPAIR_EXECUTED     = YES (Owner, QA SQL Editor)
REPAIR_POST_VERIFIED            = YES
MESSAGES_IS_MEMBER_AFTER        = YES
INSERT_SUBSCRIPTION             = PASS
INSERT_EVENT_RECEIVED           = YES
UPDATE_SUBSCRIPTION             = PASS
UPDATE_EVENT_RECEIVED           = YES
COMBINED_INSERT_UPDATE          = PASS
ASYNC_SYSTEM_ERRORS             = 0
RECONNECT                       = PASS
EVENT_AFTER_RECONNECT           = YES
PRINCIPAL500_ROWS               = 500
PRINCIPAL500_DUPLICATES         = 0
PRINCIPAL500_REPLIES            = 33
CLEANUP                         = PASS
PRODUCTION_CONTACTED            = NO
```

## 2. Reparación (OBJETIVOS A–D)

Owner, QA SQL Editor:

| Paso | Resultado |
|---|---|
| PRECHECK | `members = [public.notifications]`, `count = 1`, `messages_is_member = false` |
| REPAIR | `SUCCESS` — "Éxito. No se devolvió ninguna fila." — sin errores |
| POSTCHECK | `members = [public.messages, public.notifications]`, `count = 2`, `messages_is_member = true` |

Guards respetados: publicación existente, `FOR ALL TABLES = false`, `messages`
no era miembro, sólo se añadió `messages`, ningún miembro previo desapareció.
PK presente; replica identity `DEFAULT`; Principal500 intacto. Rollback **no**
ejecutado. Detalle: `PRE_PUBLICATION_STATE.md`, `EXECUTION_RECEIPT.md`,
`POST_PUBLICATION_STATE.md`.

## 3. Certificación del contrato del producto (OBJETIVO E)

Corrida `rtrecert-20261103-fdbc94` (`RECERT_RUN_RESULT.json`), suscriptor con
JWT de usuario real, filtro `room_id=eq.principal` en todas las fases:

| Fase | Suscripción | `system` async | Entrega | Duplicados |
|---|---|---|---|---|
| INSERT-only | `PASS` (885 ms) | 0 | **YES** (633 ms) | 0 |
| UPDATE-only | `PASS` (2623 ms) | 0 | **YES** | 0 |
| COMBINED INSERT+UPDATE | `PASS` (909 ms; events `[INSERT, UPDATE]`) | 0 | **ambos YES** | 0 |
| Reconnect + evento | `PASS` (1631 ms) | 0 | **YES** (897 ms) | 0 |

Se validó el **frame `system` asíncrono** en cada fase, no sólo `phx_join ok`
(el error que engañó al gate anterior). Payloads verificados por id, sala,
autor y contenido. Escritura anónima: **401**.

El *topic* del canal es un identificador de cliente; el harness usó uno propio
(`realtime:public:messages:room_id=eq.principal`). El contrato efectivo es la
configuración `postgres_changes` (schema, tabla, filtro y eventos) más el JWT
del suscriptor, que es exactamente la del producto
(`src/services/supabaseChatService.js`: INSERT, UPDATE y reacciones con
`filter: room_id=eq.${roomId}`).

Detalle: `INSERT_RESULTS.md`, `UPDATE_RESULTS.md`,
`COMBINED_CHANNEL_RESULTS.md`, `RECONNECT_RESULTS.md`.

### 3.1 Nota sobre el falso negativo anónimo

Los primeros intentos filtrados de este gate suscribían **sin JWT (rol anon)**
y fueron rechazados con `invalid column for filter`. Se investigó y se aisló:

| Suscriptor | Filtro | Resultado |
|---|---|---|
| **anon** | `messages` / `notifications` | **rechazado** (`invalid column for filter`) |
| **authenticated (JWT)** | `messages` INSERT `room_id` | **aceptado** |
| **authenticated (JWT)** | `messages` UPDATE `room_id` | **aceptado** |
| **authenticated (JWT)** | `messages` combinado `*` `room_id` | **aceptado** |
| **authenticated (JWT)** | `notifications` INSERT `user_id` | **aceptado** |
| **authenticated (JWT)** | `notifications` UPDATE `user_id` | **aceptado** |

Explicación consistente con la evidencia: `anon` no tiene grants (`revoke all …
from … anon` en la fundación) y la validación de columnas de Realtime depende
de los privilegios del suscriptor; `authenticated` sí tiene `SELECT` y la
validación pasa. La RLS de `messages` es `to authenticated`, de modo que un
usuario anónimo tampoco puede leer mensajes: el camino anónimo no forma parte
del contrato del producto. (Causa inferida del comportamiento; el diagnóstico
de privilegios incluido no se ejecutó.)

Evidencia: `FILTER_AUTH_PROBE.json` (autenticado) frente a
`FILTER_CONTROL_PROBE.json` / `FILTER_VARIANT_PROBE.json` (anónimo). Este
hallazgo se registra como `ANON_FILTERED_SUBSCRIPTION_REJECTED`, **informativo
y no bloqueante**.

## 4. Diagnóstico sin filtro (evidencia de soporte)

Antes de identificar el rol como variable, se ejecutó la misma secuencia sin
`filter` (`rtrecert-20261103-5926a5`,
`RECERT_RUN_RESULT_UNFILTERED.json`): INSERT, UPDATE, combinado, reconnect y
evento posterior, todos `PASS`, 0 errores async, 2 fixtures y limpieza exacta.
Sirve como evidencia de que publicación, WAL, RLS de entrega y fan-out son
correctos; no sustituye la certificación filtrada.

Nota de medición: algunas latencias relativas son negativas (p. ej. `-1309`
ms). El frame se recibió **antes** de que el waiter empezara a medir (la
respuesta HTTP de la escritura llegó después del evento). En todos los casos
`received = true`, `matches = 1` y el contenido coincide con el fixture; no es
un fallo de entrega.

## 5. Protección de datos y limpieza

| Comprobación | Antes | Después |
|---|---:|---:|
| `principal500` rows | 500 | 500 |
| `principal500` replies | 33 | 33 |
| `principal500` duplicados | 0 | 0 |
| ids idénticos (500) | — | **SÍ** |
| delta en 11 tablas observadas | — | **0** |

Fixtures de la corrida certificada: 2 mensajes (`45ff77dd-…`,
`56184ce1-…`) + 2 usuarios + soporte de elegibilidad, eliminados por id exacto.
Residual: **0** (REST y Auth admin 404). Los probes de diagnóstico crearon un
usuario temporal por corrida; todos fueron eliminados (`200`, relectura `404`).
Ver `CLEANUP_PROOF.md` y `PRINCIPAL500_PROTECTION.md`.

## 6. Delta para Production

El candidato de Production **no se modificó** y Production no fue contactada.
La evidencia nueva: en QA, añadir `messages` a la publicación y suscribir como
usuario **autenticado** con filtro funciona extremo a extremo. Una suscripción
filtrada como **anon** se rechaza por falta de grants, pero el contrato del
producto es autenticado (la RLS de mensajes es `to authenticated`).

Antes de cualquier cambio en Production: aplicar el candidato en un gate de
Production autorizado y verificar el contrato filtrado **como usuario
autenticado**; no usar un probe anónimo como criterio (produce falso negativo).
Ver `PRODUCTION_CANDIDATE_EVIDENCE_DELTA.md`.

## 7. Nota de infraestructura de prueba

Durante los diagnósticos se observaron fallos transitorios de handshake
WebSocket (`error` + `close 1006`, sin `open`) desde este entorno. Una corrida
filtrada terminó en `TIMEOUT` por ese motivo y se repitió; los resultados
certificados corresponden a conexiones establecidas, con `system` frames
capturados. Este artefacto de red no altera el veredicto.

## 8. Índice del paquete

| Archivo | Contenido |
|---|---|
| `README.md` | Este resumen |
| `PRE_PUBLICATION_STATE.md` | Captura previa y censo |
| `PRE_PUBLICATION_CENSUS.json` | Evidencia read-only de 27 tablas |
| `QA_MESSAGES_REALTIME_PUBLICATION_REPAIR.sql` | Candidate ejecutado una vez |
| `QA_MESSAGES_REALTIME_PUBLICATION_VERIFIER_READONLY.sql` | Verifier read-only |
| `QA_MESSAGES_REALTIME_PUBLICATION_ROLLBACK.sql` | Rollback manual (NO ejecutado) |
| `DIAGNOSTIC_FILTER_VALIDATION_PRIVILEGES_READONLY.sql` | Diagnóstico read-only de privilegios (NO ejecutado) |
| `EXECUTION_RECEIPT.md` | Receipt completado |
| `POST_PUBLICATION_STATE.md` | Estado post-repair |
| `INSERT_RESULTS.md` | Certificación INSERT filtrada |
| `UPDATE_RESULTS.md` | Certificación UPDATE filtrada |
| `COMBINED_CHANNEL_RESULTS.md` | Certificación del canal combinado |
| `RECONNECT_RESULTS.md` | Reconexión y evento posterior |
| `PRINCIPAL500_PROTECTION.md` | Antes/después con identidad de ids |
| `CLEANUP_PROOF.md` | Fixtures y residuales |
| `PRODUCTION_CANDIDATE_EVIDENCE_DELTA.md` | Delta documental para Production |
| `STATUS.json` | Estado máquina-legible |
| `SHA256SUMS.txt` | Checksums |
| `RECERT_RUN_RESULT.json` | Corrida certificada filtrada (PASS) |
| `RECERT_RUN_RESULT_UNFILTERED.json` | Corrida diagnóstica sin filtro (PASS) |
| `FILTER_AUTH_PROBE.json` | Filtros autenticados: messages + notifications |
| `FILTER_VARIANT_PROBE.json` | Variantes de filtro anónimas sobre `messages` |
| `FILTER_CONTROL_PROBE.json` | Control anónimo `notifications` + `messages` |
| `SNAPSHOT_BEFORE.json` / `SNAPSHOT_AFTER.json` | Snapshots QA |
| `tools/qa-publication-census.mjs` | Censo read-only |
| `tools/qa-realtime-recert.mjs` | Harness (`FILTER_MODE=room|none`) |
| `tools/qa-filter-probe.mjs` | Probe de variantes (anon) |
| `tools/qa-filter-control-probe.mjs` | Probe de control (anon) |
| `tools/qa-filter-auth-probe.mjs` | Probe con JWT autenticado |
| `tools/qa-snapshot.mjs` | Snapshot read-only |

## 9. Conclusión

```text
QA_REALTIME_PUBLICATION_REPAIR = APPLIED + POST_VERIFIED
MESSAGES_REALTIME_QA_DELIVERY   = CERTIFIED (contrato filtrado, autenticado)
ROLLBACK_EXECUTED               = NO
PRODUCTION_CONTACTED            = NO
DEPLOY / PUSH                   = NO / NO
```
