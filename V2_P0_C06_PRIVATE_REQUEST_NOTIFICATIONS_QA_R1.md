# V2_P0_C06_PRIVATE_REQUEST_NOTIFICATIONS_QA_R1

**Gate:** `V2_P0_C06_PRIVATE_REQUEST_NOTIFICATIONS_QA_R1`
**Destino único:** QA `lbabocnkvdxjuddbaarn` ("Chactivo QA temporal")
**Modo:** QA_ONLY · una sola capacidad faltante · sin mutación de Production
**Fecha:** 2026-10-28

---

## §0 — Campos obligatorios

| Campo | Valor |
|---|---|
| `PRODUCTION_PRODUCER_SOURCE_IDENTIFIED` | **YES** — `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` §4d (l. 575–629) y §4e (l. 631–653). Es el paquete que Production recibió en su COMMIT accidental del 2026-10-28. Ver §1.3 para la segunda implementación que Production también tiene. |
| `QA_MISSING_PRODUCERS_CONFIRMED` | **YES** — funcional, no catalogal: el QA emite `privateMessage = 4` y `privateRequest = 0` tras ejercitar solicitudes (`FUNCTIONAL_RUN.json`). El canal SQL del QA no está disponible, así que `pg_proc` no se puede leer desde aquí; el preflight A3 del SQL aborta si las funciones ya existieran. |
| `PRODUCER_CONTRACT_MATCH` | **YES** — los dos cuerpos del entregable son token-idénticos a la plantilla canónica resuelta (`verify-contract.sh`: `req 28430c3857cc3e0c`, `ack 0494ed82c0cc6a84` en ambos lados). |
| `TRIGGERS_REQUIRED` | **2** — `notifications_private_request_created` (`AFTER INSERT`) y `notifications_private_request_status` (`AFTER UPDATE OF status`). |
| `NOTIFICATION_EVENT_MATRIX` | Ver §4. |
| `DEDUPE_CONTRACT` | Ver §3. |
| `LOCAL_C06_CHECKS` | **post 48/48 PASS · pre 29/36 con 7 fallos** (los 7 son exactamente las aserciones de aviso de solicitud). Bancos desechables, PostgreSQL 17.11, puerto 55441. |
| `EXPECTED_PRIVATE_REQUEST_NOTIFICATION_COUNT` | **5** al terminar la batería completa de 12 casos (1 por envío aplicable + 1 por aceptación; reject/cancel/bloqueo/preferencia apagada = 0). |
| `NOTIFICATIONS_DOMAIN_SCOPE` | 2 funciones de trigger + 2 triggers + 2 `REVOKE`. **0 DML.** `notification_emit()` **no se toca**. Productor de mensajes **no se toca**. OPIN: 0 funciones, 0 filas. |
| `PRODUCTION_CHANGED` | **NO** |
| `QA_CHANGED` | **NO** — el SQL se entrega; no se ha ejecutado contra QA. |

**Entregables:** `V2_P0_C06_PRIVATE_REQUEST_NOTIFICATIONS_QA_R1.sql` (`f5061527…3693`) y este informe.

---

## §1 — FASE 1: reconocimiento (sólo lectura)

### §1.1 Lo que el QA ya tiene

Del inventario y la certificación funcional del QA (`v2-integration/preserved/p0-qa-functional-r1/FUNCTIONAL_RUN.json`):

| Pieza | Estado en QA | Evidencia |
|---|---|---|
| `public.notifications` (18 columnas, con `body`/`event`/`entity_type`/`entity_id` generadas) | presente | `notifications.total = 4` |
| `notifications_dedupe_uidx` `(user_id, type, dedupe_key)` | presente | `uniqueMsgKeys = 4` para 4 avisos |
| `public.notification_emit(...)` 10 args, `SECURITY DEFINER` | presente y **funcionando** | `privateMessage = 4` |
| `notifications_writer_guard()` + trigger | presente | avisos escritos sólo vía emisor |
| `notifications_produce_private_message()` + trigger | presente | 4 avisos de mensaje, 1 por destinatario |
| `notifications_produce_private_request()` | **ausente** | `privateRequest = 0` tras 12 operaciones de solicitud (gate 4: 88 llamadas, 0 avisos) |
| `notifications_produce_private_request_status()` | **ausente** | ídem |

La conclusión no depende de leer el catálogo: el emisor está probado en vivo por la vía de mensajes, y la vía de solicitudes produce cero. Lo que falta es el productor, no el sustrato.

> Nota de honestidad: `pg_proc` no es legible desde este entorno (no hay canal SQL al QA, y las funciones que devuelven `trigger` no aparecen en el OpenAPI de PostgREST). Por eso el entregable **no asume** la ausencia: el preflight **A3** aborta sin escribir si alguna de las dos ya existe.

### §1.2 Lo que la autoridad define

`V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql`:

- **§4d l. 576–599** — `notifications_produce_private_request()`: `AFTER INSERT`, destinatario `new.<to>`, actor `new.<from>`, evento `private_request_received`, categoría `private_requests`, cuerpo **genérico**, intent `request`, `dedupe_key = 'private_request:' || id`.
- **§4d l. 603–626** — `notifications_produce_private_request_status()`: sólo `new.status = 'accepted' AND old.status IS DISTINCT FROM new.status`; destinatario `new.<from>`, actor `new.<to>`, intent `conversation`/`conversationId` si hay `conversation_id`, si no `request`/`requestId`; `dedupe_key = 'private_request_accepted:' || id`. **`rejected` no emite** (comentario del propio paquete: OD-4 pendiente).
- **§4e l. 631–653** — los dos triggers, con guardas por existencia de tabla/columna.
- La plantilla resuelve `%1$s`/`%2$s` según existan `from_user_id`/`to_user_id` y `%3$s` según exista `conversation_id` (l. 564–573).

El QA tiene las tres columnas, así que la resolución es la rama completa — la que se entrega.

### §1.3 ⚠ Production tiene DOS implementaciones, no una

Esto no bloquea este gate, pero **bloquea cualquier promoción**:

| | Legacy en Production (`send_private_request` / `respond_private_request`) | Canónico (§4d) |
|---|---|---|
| Dónde emite | **dentro del RPC**, `insert into notifications` | por **trigger** |
| `type` del envío | `private_request` (no está en el allowlist del emisor) | `private_request_received` |
| Cuerpo | **copia el mensaje del cliente** | genérico |
| `resource_type` de la aceptación | `conversation`, `resource_id = conversation_id` | `private_request`, `resource_id = request_id` |
| `dedupe_key` | ausente → default aleatorio | determinista |
| Estado de rechazo | `declined` | `rejected` |

Consecuencia: si el §4d se aplicara tal cual sobre Production, cada solicitud enviada por el RPC legacy produciría **dos** filas (`private_request` + `private_request_received`) — el índice único **no** las dedupe porque difieren en `type`. Un doble aviso visible. En el QA esto no puede ocurrir: el QA no tiene `send_private_request`/`respond_private_request`, sólo `requests_send`/`requests_respond`/`requests_cancel`, que no escriben en `notifications`.

---

## §2 — FASE 2: diseño

Mínimo, y por adjunción:

```
requests_send ──INSERT private_requests──▶ [AFTER INSERT] ──▶ notification_emit(private_request_received) ──▶ 1 fila al destinatario
requests_respond(accept) ──UPDATE status──▶ [AFTER UPDATE OF status] ──▶ notification_emit(private_request_accepted) ──▶ 1 fila al solicitante
```

- **No se toca ningún cuerpo de REQUESTS.** Ni `requests_send`, ni `requests_respond`, ni `requests_cancel`, ni `requests_invalidate_on_block`.
- **No se toca `notification_emit()`.** Se usa tal cual; el preflight comprueba firma, `prosecdef` y allowlist y aborta si algo no cuadra (`A0`, `A1`).
- **No se duplica ningún productor.** `A3` aborta si ya existen.
- **No se toca el productor de mensajes** ni su trigger (`A5` sólo avisa).
- El SQL tiene **8 sentencias DDL y 0 DML**: 2 funciones, 2 `REVOKE`, 2 `DROP TRIGGER IF EXISTS` (no-op si no está) y 2 `CREATE TRIGGER`.

### §2.1 Las seis condiciones del gate

| # | Condición | Cómo se cumple | Medido |
|---|---|---|---|
| 1 | `requests_send` ⇒ exactamente 1 aviso al destinatario cuando aplica | trigger `AFTER INSERT` + dedupe por solicitud | CASE 1: `1`; CASE 2 duplicado: sigue `1` |
| 2 | accept/reject/cancel/invalidación ⇒ el evento del contrato | accept emite; reject/cancel/invalidación **no** | CASE 3 `+1`; CASE 5/6/7 `+0` |
| 3 | sin duplicados | `ON CONFLICT (user_id,type,dedupe_key) DO NOTHING` + clave determinista | CASE 10: `0` |
| 4 | `private_message` sigue 1:1 | no se toca su productor | CASE 9: pre `3` = post `3` |
| 5 | productores OPIN intactos | no existen en QA; no se crean | CASE 11: `0` funciones, `0` filas |
| 6 | `notification_emit` intacto | 0 DDL sobre él | `grep` en §6 |

### §2.2 Por qué esto no rompe nada

- `requests_send` es idempotente: si ya hay una abierta, devuelve la misma y **no inserta** ⇒ el trigger no dispara (CASE 2).
- `requests_respond` con `accept` repetido retorna temprano sin `UPDATE` (rama `v_row.status = v_status`) y, aunque actualizara, `old.status IS DISTINCT FROM new.status` lo frena (CASE 4).
- La invalidación por bloqueo **no escribe `status`** (deja `pending` + `reason_code='blocked'`) ⇒ `AFTER UPDATE OF status` no se dispara (CASE 7).
- Aunque algo emitiera entre bloqueados, el emisor devuelve `NULL` sin insertar (CASE 12).

---

## §3 — `DEDUPE_CONTRACT`

Clave única de sustrato: **`(user_id, type, dedupe_key)`** (`notifications_dedupe_uidx`), con `ON CONFLICT … DO NOTHING` en el emisor.

| Evento | `dedupe_key` | Cardinalidad garantizada |
|---|---|---|
| `private_request_received` | `private_request:<request_id>` | 1 por solicitud y destinatario, para siempre |
| `private_request_accepted` | `private_request_accepted:<request_id>` | 1 por solicitud |
| `private_message` (existente) | `private_message:<message_id>:<user_id>` | 1 por mensaje y destinatario |

El `dedupe_key` no incluye el `client_mutation_id` a propósito: el reintento del cliente y la repetición de la operación caen en la misma clave.

---

## §4 — `NOTIFICATION_EVENT_MATRIX`

| Operación REQUESTS | Trigger que dispara | ¿Emite? | Evento | Destinatario | Actor | `intent` | `resource` |
|---|---|---|---|---|---|---|---|
| `requests_send` (nueva) | `…_created` | **sí, 1** | `private_request_received` | destinatario (`to_user_id`) | solicitante | `kind=request` + `requestId` | `private_request` / id |
| `requests_send` (ya existía) | — (no inserta) | 0 | — | — | — | — | — |
| `requests_respond('accept')` | `…_status` | **sí, 1** | `private_request_accepted` | solicitante (`from_user_id`) | quien acepta | `kind=conversation` + `conversationId` (o `request` si no hubiera) | `private_request` / id |
| `requests_respond('reject')` | `…_status` | **0** | — (OD-4 abierta) | — | — | — | — |
| `requests_cancel` | `…_status` | **0** | — (sin evento en la matriz V2) | — | — | — | — |
| invalidación por bloqueo | **ninguno** (no cambia `status`) | **0** | — | — | — | — | — |
| preferencia `private_requests.inApp=false` | `…_created` | **0** (el emisor corta) | — | — | — | — | — |
| par bloqueado | — | **0** (el emisor corta) | — | — | — | — | — |

`private_request_rejected` existe en el allowlist del emisor pero este gate **no lo emite**: la decisión OD-4 sigue abierta y no se toma por la puerta de atrás.

---

## §5 — FASE 3: validación local

Banco desechable PostgreSQL 17.11 en `v2-integration/preserved/p0-c06-private-request-notifications-r1/local/`, puerto 55441. Dos bases **idénticas** (`bank_pre_c06`, `bank_post_c06`) construidas por el mismo `run.sh`; la única variable es aplicar o no el entregable.

| | `pre` (sin el SQL) | `post` (con el SQL) |
|---|---|---|
| Checks | 29 PASS / **7 FAIL** / 36 | **48 PASS / 0 FAIL** / 48 |
| `private_request_*` en `notifications` | **0** | **5** |
| `private_message` | 3 | **3** (sin cambio) |
| Duplicados `(user_id,type,dedupe_key)` | 0 | **0** |
| Avisos OPIN | 0 | **0** |
| Funciones `notifications_produce_*` | 1 | 3 |
| Triggers en `private_requests` | 0 | 2 |

Los 7 fallos de `pre` son exactamente las aserciones de la capacidad faltante (1 envío, 1 aceptación, envíos de los casos 5/6/7 y el `REQUEST_SEND_NOTIFICATION_COUNT`). Ninguna otra aserción se mueve: mensajes, dedupe, OPIN y guarda de bloqueo pasan en ambos bancos. Eso es el control negativo: la batería mide la capacidad, no el entorno.

Evidencia: `local/C06_LOCAL_RUN.json` (`9bbe4add…1f24`, run `20261028201723`), `local/pre.log`, `local/post.log`.

### §5.1 Pruebas en negativo de las guardas

Se reprodujo cada rama de aborto antes de darla por buena:

| Prueba | Resultado |
|---|---|
| Reaplicar el C06 sobre una base que ya lo tiene | `P0_C06_ABORT[ya existe]` — no sobrescribe; las 2 funciones y el 48/48 siguen intactos |
| Cerradura sin el bucket `profile-original` | `P0_C06_ABORT[no es el QA canónico]` |
| Cerradura sin `set p0.confirm_target` | `P0_C06_ABORT[interlock]` |
| `CHECK` que menciona la palabra `type` sin `private_request_received` | `P0_C06_ABORT[preflight]` — y 0 productores escritos tras el aborto |
| `CHECK` que sólo menciona `resource_type` | **no** aborta (falso positivo descartado); el script completa |

El stub `storage.buckets('profile-original')` existe **sólo** en el banco local para poder ejercitar la cerradura; no es una copia del QA.

### §5.2 Defecto encontrado y corregido en el banco, no en QA

El primer borrador del entregable declaraba `v_def text` para un `prosecdef` (boolean) y abortaba al ejecutarse. Se detectó en la primera pasada local, se corrigió y se volvió a certificar. También se afinó `A4` de `position('type' …)` a `\ytype\y` para no abortar por `resource_type`/`entity_type`. Ninguna de las dos cosas llegó a QA, porque nada se ejecutó allí.

---

## §6 — Alcance y garantías de no-mutación

`NOTIFICATIONS_DOMAIN_SCOPE`: 2 productores + 2 triggers + 2 `REVOKE`. Nada más.

Verificado sobre el fichero entregado:

- 8 sentencias DDL, **0 DML** (`insert/update/delete`: ninguna).
- `notification_emit` aparece sólo en comentarios, en el preflight (lectura de `prosecdef`/`prosrc`) y en dos `perform` dentro de los cuerpos nuevos. **Ningún `create or replace` sobre él.**
- `notifications_produce_private_message` aparece sólo en el `to_regprocedure` de aviso (A5). No se recrea ni se modifica.
- Ninguna referencia a OPIN.
- **`PRODUCTION_CHANGED = NO`**: no hubo ninguna llamada a Production en este gate.
- **`QA_CHANGED = NO`**: no hubo ninguna llamada de escritura al QA; no se ejecutó SQL remoto por ningún canal.

---

## §7 — Lo que este gate NO demuestra

1. **No demuestra el estado del catálogo del QA.** Sin canal SQL no se puede leer `pg_proc`. La ausencia se sostiene por el comportamiento medido (4 avisos de mensaje, 0 de solicitud) y, en el peor caso, `A3` protege.
2. **No resuelve OD-4.** El rechazo no notifica; sigue siendo decisión del owner.
3. **No resuelve el doble productor de Production** (§1.3). Es el bloqueante real de cualquier promoción, y no se puede tocar en un gate `QA_ONLY`.
4. **No mide el QA después de aplicar el SQL.** Eso es el paso siguiente, y depende de que el owner ejecute el fichero.
5. El banco local reproduce la forma del sustrato, no el QA entero: no incluye RLS, `auth`, ni los 38 RPC del OpenAPI. Las políticas de fila no intervienen aquí porque los productores son `SECURITY DEFINER` y el emisor también.

---

## §8 — Siguiente paso (para el owner, ejecución manual)

1. Aplicar `V2_P0_C06_PRIVATE_REQUEST_NOTIFICATIONS_QA_R1.sql` **completo, en un solo batch**, en el SQL editor del QA `lbabocnkvdxjuddbaarn`. La cerradura del principio lo exige.
2. Pegar en el informe la salida del BLOQUE C (triggers, recuento por tipo, `private_request_notifications = 0`).
3. Re-medir `PRIVATE_REQUEST_NOTIFICATION_COUNT` con un envío real: debe pasar de `0` a `1`, y `C06_STATUS` de `C06_BLOCKED_MISSING_PRODUCER` a `C06_IMPLEMENTED_PENDING_VERIFICATION`.
4. **No** preparar todavía el diferencial de Production.

---

## §9 — Veredicto

```
V2_P0_C06_PRIVATE_REQUEST_NOTIFICATIONS_QA_R1_READY
```

Diseño, cuerpo canónico, guardas y validación local cerrados. Nada ejecutado contra QA ni contra Production.
