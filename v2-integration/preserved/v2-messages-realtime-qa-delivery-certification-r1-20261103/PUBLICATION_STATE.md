# PUBLICATION STATE — `public.messages` vs `supabase_realtime`

**Gate:** `V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1`
**Target:** `lbabocnkvdxjuddbaarn`
**Resultado:** `MESSAGES_PUBLICATION_PRESENT = NO`

---

## 1. Método

No hay canal SQL directo a QA (sin DB password ni PAT). Se usó el propio
servidor Realtime como sonda: una suscripción `postgres_changes` sólo es
aceptada si la tabla es miembro de la publication usada por Realtime. El
servidor responde en dos frames:

1. `phx_reply` con `status: ok` — **respuesta optimista**, no certifica nada.
2. `system` con `status: error` — **validación real**. Si la tabla no está
   publicada para ese evento, el canal queda rechazado.

El segundo frame es la evidencia usada.

## 2. Matriz (read-only, sin mensajes)

Socket: `wss://lbabocnkvdxjuddbaarn.supabase.co/realtime/v1/websocket?vsn=1.0.0`
Todos los joins en la misma conexión. Fuente: `PUBLICATION_MATRIX.json`.

| Tabla | Evento | Filtro | `phx_join` | `system` | Aceptada |
|---|---|---|---|---|---|
| `messages` | INSERT | — | ok | `Unable to subscribe... [event: INSERT, table: messages, filters: []]` | **NO** |
| `messages` | INSERT | `room_id=eq.principal` | ok | mismo error, con filtro | **NO** |
| `messages` | `*` | — | ok | mismo error | **NO** |
| `messages` | UPDATE | `room_id=eq.principal` | ok | `... [event: UPDATE ...]` | **NO** |
| `rooms` | INSERT | — | ok | rechazado | NO |
| `profiles` | INSERT | — | ok | rechazado | NO |
| `opin_posts` | INSERT | — | ok | rechazado | NO |
| `notifications` | INSERT | — | ok | **sin error** | **YES (control)** |

## 3. Interpretación

- El control `notifications` descarta fallo de protocolo, red, apikey o
  publication inexistente: el servidor acepta suscripciones correctamente.
- `messages` es rechazada en **todas** las variantes (sin filtro, con filtro,
  `*`, INSERT y UPDATE). Por tanto no es miembro de la publication para ningún
  evento.
- `rooms`, `profiles` y `opin_posts` tampoco son miembros; es consistente con
  el diseño diferido del MVP (`REALTIME_REQUIREMENTS_MATRIX.md`).
- `notifications` sí pertenece a la publication del proyecto QA.

## 4. Error del servidor (literal)

```text
Unable to subscribe to changes with given parameters. Please check Realtime is
enabled for the given connect parameters: [event: INSERT, schema: public,
table: messages, filters: [], select: nil]
```

Capturado en `REALTIME_RUN_RESULT.json` y `PUBLICATION_MATRIX.json`.

## 5. Consecuencia

Sin pertenencia a la publication, `postgres_changes` no emite eventos para
`public.messages`. Los dos mensajes sintéticos insertados por el camino
canónico (HTTP 201) no produjeron ningún evento en el listener.

## 6. STOP

El gate ordena: si `messages` no pertenece a `supabase_realtime`, **STOP** y no
añadirla sin candidate QA específico y autorización adicional.

```text
PUBLICATION_STATE        = MESSAGES_NOT_MEMBER
PUBLICATION_WRITE        = NOT_PERFORMED
TABLES_ADDED             = 0
ACTION                   = STOP
NEXT_GATE_REQUIRED       = QA-only publication candidate for public.messages
```
