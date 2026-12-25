# FIELD_MAPPING_MATRIX — canónico → adaptador → runner → plan

Leyenda:

- **R** = el runner lo lee en `normalize*`.
- **P** = aparece en `migration-plan.json`.
- **X** = el runner no lo lee (se conserva en la salida del adaptador como
  procedencia; el ejecutor futuro puede tomarlo de ahí).
- **GAP** = pérdida de contrato nombrada.

El adaptador **nunca** renombra un campo semántico a otro con significado
distinto, y **nunca** inventa valores.

---

## 1 · Chat — `rooms/principal/messages`

| Canónico | Adaptador | Runner lee | Plan | Nota |
|---|---|:---:|:---:|---|
| `legacy_message_id` | `legacy_message_id` | R | P (`legacy_id`, `idempotency_key`) | ID de idempotencia |
| *(sala implícita)* | `room_id: "principal"` | R | P | asignación explícita, no inferencia |
| `timestamp` | `createdAt` | R | P (`created_at`) | |
| `content` | `content` | R | P | |
| `historical_display_name` | `displayName` | R | P (`historical_display_name`, snapshot) | |
| `legacy_author_uid` | `legacy_author_uid` | R | P | procedencia |
| `author_type` | `legacy_author_type` | X | X | **GAP** de procedencia en el plan |
| `author_snapshot_only` | `legacy_author_snapshot_only` | X | X | |
| `profile_clickable` | `legacy_profile_clickable` | X | X | |
| `link_to_supabase_user` | `legacy_identity_link_status` | X | X | renombrado para no sugerir dependencia; sentinel `PENDING_MAPPING` |
| `message_type` | `messageType` | R | P | |
| `reply.message_id` | `reply_to` **sólo si `usable=true`** | R | P | una respuesta no usable no crea enlace |
| `reply.usable` | `legacy_reply_usable` | X | X | auditabilidad |
| `reply.parent_in_window` | `legacy_reply_parent_in_window` | X | X | |
| `reply.display_name_snapshot` | `legacy_reply_display_name_snapshot` | X | X | |
| `media[0].path` | `mediaReference` | R | P (`legacy_media_reference`) | en esta ventana: 0 filas |
| `media[0].content_type` | `legacy_media_type` | X | X | el runner lee `mediaType`; **GAP** menor |
| `media[0].kind` | `legacy_media_kind` | X | X | |
| `media[0].size_bytes` | `legacy_media_size_bytes` | X | X | |
| *(nº de media)* | `legacy_media_count` | X | X | |
| `tombstone` | `legacy_tombstone` | X | X | **GAP** en el plan |
| `tombstone_reason` | `legacy_tombstone_reason` | X | X | |
| `avatar_snapshot` | `legacy_avatar_snapshot` | X | X | **GAP** en el plan |
| `order_index` | `legacy_order_index` | X | X | |

---

## 2 · OPIN posts

| Canónico | Adaptador | Runner lee | Plan | Nota |
|---|---|:---:|:---:|---|
| `legacy_doc_id` | `legacy_post_id` (+ `legacy_doc_id`) | R | P (`legacy_id`, clave `opin:posts:…`) | |
| `text` | `content` | R | P | |
| `title` | `title` (omitido si vacío) | R | P | default destino `''` |
| `color` | `color` | R | P | |
| `status` | `status` **verbatim** si existe; omitido si no | R | P | ver `STATUS_MAPPING.md` |
| `type` | `type` (omitido si nulo) | R | P | default destino `crush` (**GAP** semántico: 244 filas) |
| `created_at` | `createdAt` | R | P | |
| `updated_at` | `updatedAt` | R | P | fallback `created_at` |
| `legacy_author_uid` | `legacy_author_uid` | R | P | |
| `author_display_name_snapshot` | `displayName` | R | P | |
| `author_snapshot_only` | `legacy_author_snapshot_only` | X | X | |
| `profile_clickable` | `legacy_profile_clickable` | X | X | |
| `link_to_supabase_user` | `legacy_identity_link_status` | X | X | |
| `author_type` | `legacy_author_type` | X | X | post canónico no trae el campo; queda ausente |
| `state` | `legacy_state` | X | X | **nunca** se emite como `state` (el runner lo leería como status) |
| `is_active` | `legacy_is_active` | X | X | |
| `is_stable` | `legacy_is_stable` | X | X | |
| `expires_at` | `legacy_expires_at` | X | X | **GAP**: el ejecutor debe tomarlo del adaptador |
| `contact_method` | `legacy_contact_method` | X | X | **GAP**: no llega al plan |
| `contact_value` | **(omitido)** | — | — | `null` en el 100 %; su clave dispara falso PII |
| `image_url` | `legacy_image_url` | X | X | |
| `avatar_snapshot` | `legacy_avatar_snapshot` | X | X | todos nulos |
| `pii_redactions` | `legacy_pii_redactions` | X | X | |
| `status` original | `legacy_status_raw` | X | X | auditabilidad |
| contadores / `reaction_counts` | — | X | X | no se migran en este gate |

---

## 3 · OPIN comments

| Canónico | Adaptador | Runner lee | Plan | Nota |
|---|---|:---:|:---:|---|
| `legacy_doc_id` | `legacy_comment_id` | R (3.ª prioridad) | P (`legacy_id`, clave `opin:comments:…`) | **nunca** se emite como `legacy_post_id` |
| `legacy_post_id` | `legacy_parent_post_id` | R | P (`legacy_parent_post_id`) | ID del padre, campo distinto |
| `comment` | `content` | R | P (`content` y `body`) | |
| `created_at` | `createdAt` | R | P | |
| `legacy_author_uid` | `legacy_author_uid` | R | P | |
| `author_display_name_snapshot` | `displayName` | R | P | |
| `author_snapshot_only` | `legacy_author_snapshot_only` | X | X | |
| `profile_clickable` | `legacy_profile_clickable` | X | X | |
| `link_to_supabase_user` | `legacy_identity_link_status` | X | X | ausente en el corpus |
| `pii_redactions` | `legacy_pii_redactions` | X | X | |

---

## 4 · Verificación de la matriz con el corpus real

| Comprobación | Resultado |
|---|---|
| IDs de comentario únicos | 427/427 |
| ID de comentario = ID de padre | 0 |
| Comentarios con padre resuelto | 427/427 |
| Respuestas usables enlazadas | 33/33 |
| Respuestas no usables enlazadas | 0 |
| Filas de chat con `room_id = principal` | 500/500 |
| Claves de idempotencia únicas | 1183/1183 |
| Filas con `contact_value` | 0 |
| Claves `contact_value`/`contact_method` en la salida | 0 |

---

## 5 · Gaps nombrados de la matriz

1. `author_type`, `tombstone*`, `avatar_snapshot`, `order_index`,
   `is_active`, `is_stable`, `expires_at`, `contact_method`, tipo/tamaño de
   media y `pii_redactions` **no aparecen en el plan** porque el runner
   reconstruye una fila fija. Están íntegros en el output del adaptador.
2. `type` ausente → default `crush` en destino (244 filas).
3. `status` ausente → default `buscando` en destino (107 filas).
4. `pausado` → cuarentena del runner (1 fila), aunque el esquema destino lo
   admita desde la migración 038.
