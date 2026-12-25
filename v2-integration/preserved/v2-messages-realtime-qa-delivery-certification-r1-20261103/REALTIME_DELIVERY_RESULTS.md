# REALTIME DELIVERY RESULTS — Tests 1–5 y 7

**Gate:** `V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1`
**Run:** `rtqa-20261103-3592e8`
**Target:** `lbabocnkvdxjuddbaarn` · Sala `principal` · Actor emisor `REALTIME_SENDER_A`
**Fuente:** `REALTIME_RUN_RESULT.json`

---

## 0. Resumen

```text
TEST1 SUBSCRIPTION      = JOIN_REPLY_OK_THEN_SERVER_REJECTED   (fail efectivo)
TEST2 SEND              = PASS (201 por camino canónico)
TEST3 DELIVERY          = FAIL (0 eventos)
TEST4 ROOM_FILTER_NEG   = NOT_EXECUTED / NO_SAFE_SYNTHETIC_ROOM
TEST5 UPDATE/DELETE     = UPDATE rechazado; DELETE no es dependencia
TEST7 ANON WRITE        = PASS (401 denegado)
```

> `REALTIME_RUN_RESULT.json` conserva la aserción literal
> `SUBSCRIPTION_READY.pass=true` porque sólo refleja el frame `phx_reply`. La
> autoridad es el frame `system` posterior, registrado en
> `diagnostics.listener_transcript_test1`. El veredicto usa el frame `system`.

---

## 1. Test 1 — Suscripción SSR-ready (timeout 15 000 ms)

Transcript del listener (ms desde apertura):

| t (ms) | Frame | Contenido |
|---|---|---|
| 207 | `open` | WebSocket abierto |
| 208 | `send` | `phx_join` con `postgres_changes` INSERT / `public.messages` / `room_id=eq.principal` |
| 367 | `join_ok` | `status: ok`, `errors: [null]`, id de suscripción `63258140` |
| 506 | `system_error` | `Unable to subscribe... [event: INSERT, schema: public, table: messages, filters: [{"room_id","eq","principal",false}], select: nil]` |

Resultado efectivo: **NO**. El canal queda rechazado 140 ms después de un join
aparentemente correcto. El identificador `63258140` ya no representa una
suscripción activa.

Repetido con el `service_role` JWT (diagnóstico):
`svc_transcript_test1` muestra el mismo orden (`join_ok` en t=632, `system_error`
en t=1122). No es un problema de permisos del actor.

## 2. Test 2 — Envío sintético por camino canónico

Contrato del cliente: `from('messages').insert(...)` con el JWT del usuario
(`supabaseChatService.js:171–183`). Se replicó con PostgREST y el JWT de
`REALTIME_SENDER_A` (no SQL directo).

| Campo | Valor |
|---|---|
| Momento | `2026-11-03T16:26:48.355Z` |
| HTTP | **201** |
| `id` | `77530603-4b9f-4d27-87cc-fba6ef1949f3` |
| `room_id` | `principal` |
| `author_id` | `ef99b2ca-52e7-403c-9dc1-d7c8644cc084` (sintético) |
| `content` | `QA realtime fixture rtqa-20261103-3592e8 msg1` |
| `message_type` | `text` |
| `legacy_source` / `legacy_message_id` / `import_batch` | `null` (no reutilizados) |
| Elegibilidad del autor | `is_eligible = true` |

El PASS de RLS demuestra que el contrato de escritura funciona: el bloqueo no
está en la escritura sino en la entrega.

## 3. Test 3 — Validación de entrega

| Comprobación | Resultado |
|---|---|
| Evento recibido | **NO** |
| Latencia | `null` |
| `data.type` | `null` |
| `data.table` | `null` |
| `room_id` coincide | n/a |
| `id` coincide con el insertado | n/a |
| `author_id` / `content` | n/a (sin payload) |
| Duplicados | 0 |
| PII en payload | No aplica: ningún payload fue entregado |

Ventana configurada: 15 000 ms. La comprobación concluyó a las
`16:27:00.479Z` (12.1 s tras el envío) con 0 coincidencias.

## 4. Test 4 — Filtro de sala negativo

```text
ROOM_FILTER_NEGATIVE = ROOM_FILTER_NEGATIVE_NOT_EXECUTED
NAMED_REASON         = NO_SAFE_SYNTHETIC_ROOM
```

Sólo existe una sala activa y pública: `principal`. Las otras seis son salas
legacy QA inactivas (`qa-room-*`, `qa-room-off-*`). Crear o activar una sala
mutaría la foundation certificada y el gate lo prohíbe expresamente
("No activar salas legacy sólo para la prueba"). No se ejecutó.

## 5. Test 5 — Contrato UPDATE / DELETE

| Comprobación | Resultado |
|---|---|
| INSERT es la dependencia del MVP | SÍ (`supabaseChatService.js:298`) |
| DELETE es dependencia del frontend | NO (no hay `DELETE` en el canal; no se suscribió, no se mutó) |
| UPDATE suscrito por el cliente | SÍ (`supabaseChatService.js:319`) |
| Suscripción UPDATE | **Rechazada**: `system_error ... [event: UPDATE, schema: public, table: messages, filters: [{"room_id","eq","principal",false}], select: nil]` |
| `event: '*'` sobre `messages` | **Rechazada** (matriz) |

El cliente real abre INSERT y UPDATE en **el mismo canal**. Como ambos eventos
son rechazados por pertenencia a publication, el canal completo falla. Cuando
se publique la tabla, el gate de re-ejecución debe validar el canal combinado.

## 6. Test 7 — Denegación de escritura anónima

| Comprobación | Resultado |
|---|---|
| `POST /messages` con anon key | **HTTP 401** (denegado) |
| Clasificación | `MESSAGE_WRITE_DENIED` |
| Fila creada | Ninguna (el rechazo ocurre antes del insert) |

La distinción `REALTIME_READ` vs `MESSAGE_WRITE` no es observable en QA hoy:
la lectura Realtime anónima se rechaza por publication, no por RLS, así que no
puede atribuirse a autorización. Se registra como limitación de evidencia.

## 7. PII

- Los actores son sintéticos: `rtqa-20261103-3592e8-a@chactivo-qa.invalid` y
  `...-b@chactivo-qa.invalid` (dominio no enrutable).
- No se usó ningún usuario real.
- Los dos mensajes sintéticos fueron eliminados por id exacto (ver
  `CLEANUP_PROOF.md`).
- No hubo payload entregado, por lo que no circuló PII por Realtime.
