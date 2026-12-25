# TARGET_RUNNER_CONTRACT — `V2_CHAT_OPIN_LEGACY_CONTENT_MIGRATION_RUNNER_R2`

Destino del adaptador:

```text
scripts/v2-chat-opin-migration-runner.mjs
VERSION   = V2_CHAT_OPIN_LEGACY_CONTENT_MIGRATION_RUNNER_R2
SHA-256   = c9fc8a3ec102fb0461a2f122c12e695ed7eac18ad5c350f158e856a212729ac2
Bytes     = 30 280
Mtime     = 2026-10-31 17:57:25 -0300
```

El runner **no se modificó** en este gate. Este documento fija lo que el
adaptador debe producir para que el runner lo acepte.

---

## 1 · Superficie del CLI

| Flag | Efecto |
|---|---|
| `--chat <file>` | input de chat (default `principal500_export.json`) |
| `--opin <file>` | input OPIN (default `opin_historical_export_sanitized.json`) |
| `--author-map <file>` | mapa Firebase UID → UUID Supabase |
| `--existing-state <file>` | plan/estado previo para detectar linkage |
| `--out <dir>` | directorio de salida local |
| `--validate` | valida y resume; **no escribe** plan |
| `--dry-run` | igual que validate (default) |
| `--plan` | escribe `migration-plan.json` + `migration-report.md` |
| `--execute` | recibo local; exige `--allow-local-execute --environment LOCAL\|QA --owner-authorized` |

`--execute` sólo escribe `local-execution-receipt.json`. No hay cliente
Firebase/Supabase, ni URL, ni HTTP, ni SQL en el runner.

---

## 2 · Descubrimiento de filas

- Chat: `collectRows(raw, ['rows','documents','items','data','messages'])`.
- OPIN: posts desde claves `posts|opinPosts|opin|rows|documents|items|data`;
  comentarios desde `opinContainer.comments`.
- Cada documento Firestore se desenvuelve (`fields`) y se decodifica.

El adaptador entrega:

```json
{ "rows": [ ... ] }                       // chat
{ "posts": [ ... ], "comments": [ ... ] } // opin
```

---

## 3 · Precedencia del ID legacy (crítica)

```js
legacyId = first(record, [
  'legacyMessageId','legacy_message_id',
  'legacyPostId','legacy_post_id',
  'legacyCommentId','legacy_comment_id',
  'legacyId','legacy_id','documentId','docId','id','__firestoreName'
])
```

**`legacy_post_id` precede a `legacy_comment_id`.** Por eso el adaptador
**nunca** emite `legacy_post_id` en una fila de comentario: usa
`legacy_comment_id` (ID propio) y `legacy_parent_post_id` (padre). Si se
emitiera `legacy_post_id` en comentarios, 427 comentarios colapsarían en 129
claves y producirían ~298 duplicados.

Claves de idempotencia:

```text
chat:messages:<legacy_message_id>
opin:posts:<legacy_post_id>
opin:comments:<legacy_comment_id>
```

---

## 4 · Campos que el runner **lee** al normalizar

### 4.1 Chat (`normalizeChat`)

| Concepto | Claves aceptadas (en orden) |
|---|---|
| sala | `roomId`, `room_id`, `room`, `chatId`, `chat_id`, `channelId` |
| contenido | `content`, `text`, `message`, `body` |
| reply | `reply_to`, `replyTo`, `reply_to_id`, `replyToId`, `quoted_message`, `legacyReplyToId`, `legacy_reply_to_id` |
| media | `mediaReference`, `media_reference`, `mediaPath`, `media_path`, `imageUrl`, `image_url`, `media` |
| tipo media | `mediaType`, `media_type`, `mimeType`, `mime_type` |
| tipo mensaje | `messageType`, `message_type`, `type` |
| autor | `authorId`, `author_id`, `userId`, `user_id`, `uid`, `authorUid`, `ownerId`, `owner_id`, `createdBy`, `legacyAuthorUid`, `legacy_author_uid` |
| nombre histórico | `displayName`, `display_name`, `username`, `authorName`, `author_name`, `name` |
| timestamp | `createdAt`, `created_at`, `timestamp`, `time`, `date`, `sentAt`, `publishedAt`, `__createTime`, `__updateTime` |

Validaciones → `errors`:

```text
MISSING_LEGACY_ID | MISSING_ROOM_ID | WRONG_ROOM (room != principal)
INVALID_CONTENT (vacío o > 2000) | INVALID_TIMESTAMP | PII_UNSANITIZED
```

### 4.2 Posts OPIN (`normalizeOpinPosts`)

| Concepto | Claves aceptadas |
|---|---|
| contenido | `content`, `text`, `body`, `message` |
| título | `title`, `subject` |
| color | `color`, `backgroundColor` (default `purple`) |
| **status** | `status`, **`state`** (default `buscando`) |
| tipo | `type`, `postType` (default `crush`) |
| `updated_at` | `updatedAt`, `updated_at` |

**`state` es leído como fallback de `status`.** El adaptador emite `status`
sólo cuando existe y guarda el ciclo de vida en `legacy_state`, nunca en
`state`, para no promoverlo.

Validaciones:

```text
MISSING_LEGACY_ID | INVALID_CONTENT (> 3000) | INVALID_TITLE (> 160)
INVALID_TIMESTAMP | INVALID_STATUS (fuera del enum) | PII_UNSANITIZED
```

Enum aceptado: `buscando`, `hablando`, `quiero_mas`, `cerrado`, `active`,
`hidden`, `deleted`, `expired`.

### 4.3 Comentarios OPIN (`normalizeOpinComments`)

| Concepto | Claves aceptadas |
|---|---|
| padre | `legacyParentPostId`, `legacy_parent_post_id`, `parentPostId`, `parent_post_id`, `postId`, `post_id` |
| contenido | `body`, `content`, `text`, `message` |

Validaciones:

```text
MISSING_LEGACY_ID | MISSING_PARENT_POST_ID | ORPHAN_COMMENT
INVALID_CONTENT (> 1200) | INVALID_TIMESTAMP | PII_UNSANITIZED
```

El adaptador emite `legacy_parent_post_id` (no está en la lista de precedencia
de IDs) y `content`.

---

## 5 · PII

`inspectPii` recorre **claves y valores**:

```js
PII_KEY = /(email|e-mail|phone|mobile|telephone|tel|address|street|password|
            secret|token|ip_?address|contact_?value)/i
EMAIL_RE       = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi
CHILE_PHONE_RE = /(?:\+?56[\s.-]?)?9(?:[\s.-]?\d){8}/g
```

Consecuencia: **una clave `contact_value` con valor `null` también dispara
`PII_UNSANITIZED`** (el runner marca la clave, no el valor). El adaptador omite
la clave vacía. Resultado real: **0 findings** (antes: 256 falsos positivos).

Las filas con findings se sanean antes de escribirse en el plan (redacción de
email/teléfono), pero quedan en cuarentena por el error.

---

## 6 · Identidad

```js
mapped = authorMap.get(legacy_author_uid) && UUID.test(...)
identity.status = mapped ? 'MAPPED_REGISTERED' : 'LEGACY_UNOWNED'
author_id       = mapped ?? null
```

- Sin mapa: `LEGACY_UNOWNED`, `author_id = null`, snapshot determinista
  (variante de avatar 1..50, `legacy_avatar_blurred = true`).
- El runner **nunca** crea usuarios ni fabrica UUID.

---

## 7 · Operaciones

```text
quarantine       si errors.length o duplicate
deferred         si está fuera de las últimas 500 filas de chat
update_linkage   si ya existía con author_id null y ahora hay mapa
update           si ya existía la clave de idempotencia
insert           si no existía
```

`--existing-state` acepta un array o un objeto con `rows`/`operations`; usa
`idempotency_key`/`idempotencyKey`/`key`.

---

## 8 · Salida del plan (campos que **sí** llegan al plan)

Por dataset, el runner reconstruye una fila fija:

```text
comunes: dataset, legacy_id, idempotency_key, author_id, legacy_author_uid,
         legacy_author_key, identity_status, profile_available,
         legacy_avatar_variant, legacy_avatar_blurred,
         historical_author_snapshot {legacy_avatar_variant,
         legacy_avatar_blurred, identity_status, profile_available,
         legacy_display_name?}, created_at, historical_display_name,
         legacy_marker, pii_findings, errors, operation
chat:    target_table, room_id, content, message_type, client_id,
         legacy_reply_to_id, reply_resolution, legacy_media_reference,
         legacy_media_type, media_status
posts:   target_table, title, content, color, status, type, intent_type, updated_at
comments:target_table, legacy_parent_post_id, content, body, parent_resolution
```

**No salen al plan** (aunque el adaptador los porte): `expires_at`, `state`,
`is_active`, `is_stable`, `contact_method`, `legacy_media_size_bytes`,
`legacy_tombstone`, `legacy_tombstone_reason`, `legacy_avatar_snapshot`,
`legacy_author_type`, `legacy_identity_link_status`, `legacy_order_index`,
`legacy_pii_redactions`. Es un gap del contrato del runner, no del adaptador;
el ejecutor futuro debe leerlos del output del adaptador.
