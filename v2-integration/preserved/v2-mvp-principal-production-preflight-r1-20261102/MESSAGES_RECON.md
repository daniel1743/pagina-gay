# MESSAGES RECON — QA vs Production

Fuente: `recon.json` y `recon-rooms.json` (GET, 2026-11-02T22:48Z).
No se insertó, actualizó ni borró ningún mensaje.

## 1. Volumen

| Métrica | QA | Production |
|---|---:|---:|
| Filas en `public.messages` | 20 | **0** |
| Filas con `room_id = 'principal'` | 20 | 0 |
| Mensajes históricos/importados | presentes | 0 |

Production no tiene datos de mensajes que migrar en este momento. Eso **no**
elimina la necesidad de que el esquema soporte la procedencia y el autor
histórico que el contrato ya modela.

## 2. Columnas

### Production (27 columnas expuestas)

```
id, room_id, user_id, username, content, type, timestamp, _unauthenticated,
sender_uid, author_id, client_id, username_snapshot, avatar_url_snapshot,
city_snapshot, message_type, media, reply_to_id, status, is_guest,
created_at, updated_at, deleted_at, edited_at, media_path, media_bucket,
media_mime, media_size
```

`required` según OpenAPI de Production: `id, room_id, username, content`.
`message_type`, `created_at`, `client_id`, `reply_to_id`, `deleted_at` y las
columnas de media no aparecen como required.

### QA (17 columnas expuestas)

```
id, room_id, author_id, content, message_type, media_path, media_bucket,
media_mime, media_size, created_at, deleted_at, legacy_source,
legacy_message_id, historical_author, reply_to_id, import_batch, imported_at
```

`required` según OpenAPI de QA: `id, room_id, content, message_type,
created_at`. `author_id` es nullable para autores históricos.

## 3. Columnas que el adaptador certificado exige

`MESSAGE_SELECT` en `src/v2/rooms-ports.ts`:

```
id, room_id, author_id, content, message_type, media_path, created_at,
deleted_at, reply_to_id, legacy_source, historical_author
```

| Columna | QA | Production | Estado |
|---|---|---|---|
| `id` | sí | sí | `ALREADY_PRESENT`; PK UUID por artefacto |
| `room_id` | sí | sí | `ALREADY_PRESENT`; FK rooms (embed 200) |
| `author_id` | sí | sí | `ALREADY_PRESENT`; FK profiles (embed 200) |
| `content` | sí | sí | `ALREADY_PRESENT` |
| `message_type` | sí | sí | `ALREADY_PRESENT` |
| `media_path` | sí | sí | `ALREADY_PRESENT` |
| `created_at` | sí | sí | `ALREADY_PRESENT` |
| `deleted_at` | sí | sí | `ALREADY_PRESENT` |
| `reply_to_id` | sí | sí | `ALREADY_PRESENT` |
| `legacy_source` | sí | **NO** | `NEEDS_NEW_CANONICAL_MIGRATION` |
| `historical_author` | sí | **NO** | `NEEDS_NEW_CANONICAL_MIGRATION` |

Las columnas legacy de Production `username_snapshot`, `avatar_url_snapshot` y
`city_snapshot` **no** son leídas por el contrato. No se renombran ni se borran
en esta preflight.

## 4. Columnas legacy que pueden romper la escritura

`rooms.send` inserta exactamente:

```json
{
  "id": "<clientId UUID>",
  "room_id": "<roomId>",
  "author_id": "<auth.uid()>",
  "content": "<texto>",
  "message_type": "text",
  "reply_to_id": null
}
```

Production declara `username` como **required** en OpenAPI. Si en el catálogo
real sigue siendo `NOT NULL` sin default, el INSERT falla por `null value in
column "username"`. El artefacto histórico `202608270040` es aditivo y **no**
relaja `username`; hay que confirmarlo con el catálogo.

Clasificación:

```
messages.username = LEGACY_WRITE_BLOCKER (a verificar en catálogo)
                  → NEEDS_NEW_CANONICAL_MIGRATION (drop not null o default)
```

`user_id`, `type`, `timestamp`, `_unauthenticated`, `sender_uid`, `status`,
`is_guest`, `media` no son requeridas por el adaptador y no se tocan.

## 5. Idempotencia

El contrato no usa una columna `client_mutation_id` en `messages`: usa el
`clientId` UUID estable como **PK `messages.id`**. Un reintento choca con la PK
y el adaptador relee la fila para confirmar actor, sala, contenido y reply.

| Requisito | QA | Production |
|---|---|---|
| `id` UUID PK | sí | sí (artefacto `202608270002`: `id uuid primary key`) |
| `id` sin default que impida insertar el clientId | default `gen_random_uuid()`, el valor explícito prevalece | igual |
| `content` 1..2000 | check | check (artefacto) |
| `reply_to_id` FK a `messages(id)` | sí | existe la columna; FK/trigger **no leídos** |
| reply no cruza sala | trigger `r1_messages_reply_same_room` | **no verificado**; el adaptador valida, pero el servidor debe imponerlo |
| índice de reply | `messages_reply_to_idx` | **no verificado** |

Production además tiene `client_id` y el índice único legacy
`(room_id, author_id, client_id)`, pero el adaptador no lo usa. No se elimina.

## 6. Constraints e índices

| Objeto | QA | Production | Evidencia |
|---|---|---|---|
| PK `id` | sí | sí (artefacto) | migración `202608270002` |
| FK `room_id → rooms(id)` | sí | sí (embed 200) | PostgREST + artefacto |
| FK `author_id → profiles(id)` | sí | sí (embed 200) | PostgREST + artefacto |
| FK `reply_to_id → messages(id)` | sí | columna presente; FK no leída | artefacto QA; catálogo pendiente |
| Trigger reply misma sala | sí | no leído | artefacto QA |
| Índice `(room_id, created_at)` | sí | artefacto lo declara | catálogo pendiente |
| Índice `(author_id, created_at)` | sí | artefacto lo declara | catálogo pendiente |
| Checks de contenido/media | sí | artefacto los declara | catálogo pendiente |

No se afirma que estos objetos existan en Production: solo que el artefacto de
migración los declara y que la superficie PostgREST es compatible. El
verificador futuro debe leer `pg_constraint`, `pg_indexes` y `pg_trigger`.

## 7. Matriz

| OBJETO | QA_CERTIFIED_STATE | PRODUCTION_STATE | MATCH | MISSING | DIFFERENT | REQUIRED_FOR_PRINCIPAL | PRODUCTION_ACTION_LATER |
|---|---|---|---|---|---|---|---|
| `messages` | 20 filas | 0 filas | esquema parcial | columnas de procedencia | legacy `username` | SÍ | migración aditiva + compatibilidad legacy |
| `legacy_source` | existe | ausente | NO | columna | — | SÍ (lectura) | añadir |
| `historical_author` | existe | ausente | NO | columna | — | SÍ (lectura) | añadir |
| `username` | no existe | required | NO | — | legacy NOT NULL | indirecto | relajar o dar default |
| `reply_to_id` | FK + trigger | columna | parcial | FK/trigger no leídos | — | SÍ | verificar y, si falta, añadir FK/trigger |
| snapshots legacy | no usados | `*_snapshot` | no comparable | — | esquema distinto | NO | `DO_NOT_TOUCH` |

## 8. Clasificación

```
ALREADY_PRESENT            = messages, id, room_id, author_id, content,
                             message_type, media_*, created_at, deleted_at,
                             reply_to_id, FKs room/author
NEEDS_NEW_CANONICAL_MIGRATION = legacy_source, historical_author,
                             compatibilidad de username legacy,
                             FK/trigger de reply (si el catálogo confirma ausencia)
NEEDS_PROMOTION            = ninguno de datos (0 mensajes)
DO_NOT_TOUCH               = columnas snapshot legacy, client_id e índice legacy,
                             0 filas existentes
BLOCKED_BY_DEPENDENCY      = elegibilidad + person_card (ver DEPENDENCY_MATRIX.md)
```
