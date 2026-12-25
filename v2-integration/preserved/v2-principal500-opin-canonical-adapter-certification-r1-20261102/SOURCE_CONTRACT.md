# SOURCE_CONTRACT — exports canónicos congelados

Estado de este gate: **FROZEN / READ-ONLY / NO RE-EXTRACCIÓN**.

Los dos archivos viven **fuera de Git**, en
`C:\Users\Lenovo\Desktop\proyectos desplegados importante\chactivo_legacy_exports_R1\`.
No se escribió en ellos ni se generó una segunda extracción.

---

## 1 · Archivos y hashes

| Rol | Archivo | Bytes | SHA-256 |
|---|---|---:|---|
| Chat | `principal500_export.json` | 321 721 | `4e00e755b61e81ddef07037e719553f7586cff4edc9674e3d0478c6c52771853` |
| OPIN | `opin_historical_export_sanitized.json` | 462 535 | `2c3de2a80fcf74582852b1e5a8620c224440d72d9d51466131c72cf50270019a` |

Ambos hashes se recalcularon al inicio y al final de este gate: **MATCH**.
El adaptador se niega a procesar entradas cuyo SHA no coincida
(`CHAT_EXPORT_SHA_MISMATCH` / `OPIN_EXPORT_SHA_MISMATCH`).

---

## 2 · Estructura del export de chat

Raíz: `{ meta, stats, messages[] }`.

`messages` = **500** filas. Todas provienen de `rooms/principal/messages`
(la sala es implícita en el origen).

| Campo | Tipo | No nulos | Nota |
|---|---|---:|---|
| `legacy_message_id` | string | 500 | único (500/500) |
| `order_index` | number | 500 | 0..499, único |
| `timestamp` | string (ISO) | 500 | único |
| `content` | string | 500 | máx. 184 caracteres |
| `historical_display_name` | string | 500 | snapshot histórico |
| `legacy_author_uid` | string | 500 | procedencia, no identidad destino |
| `author_type` | string | 500 | `ANONYMOUS_OR_UNMAPPED` 316 / `REGISTERED_MAPPED` 184 |
| `author_snapshot_only` | boolean | 500 | |
| `profile_clickable` | boolean | 500 | |
| `link_to_supabase_user` | string \| null | 184 | **sentinel `PENDING_MAPPING`**, no UUID |
| `message_type` | string | 500 | |
| `reply` | object \| null | 33 | `{message_id, author_uid_present, display_name_snapshot, usable, parent_in_window}` |
| `media` | null | 0 | sin media en esta ventana |
| `tombstone` | boolean | 500 | todos `false` |
| `tombstone_reason` | null | 0 | |
| `avatar_snapshot` | string | 500 | 17 valores distintos |

`reply.usable = true` y `parent_in_window = true` en las 33; las 33 apuntan a
un `legacy_message_id` presente en el corpus.

---

## 3 · Estructura del export OPIN

Raíz: `{ meta, stats, posts[], comments[], quarantine[] }`.

### 3.1 `posts` — 256 filas

| Campo | Tipo | Distribución / no nulos |
|---|---|---|
| `legacy_doc_id` | string | 256, único |
| `legacy_author_uid` | string | 256 |
| `author_display_name_snapshot` | string | 256 |
| `author_snapshot_only` | boolean | 256 |
| `profile_clickable` | boolean | 256 |
| `link_to_supabase_user` | string | 256, **sentinel `PENDING_MAPPING`** |
| `title` | string | 5 con contenido; resto `""` |
| `text` | string | 256, máx. 280 |
| `type` | string \| null | 12 presentes (`crush` 6, `encuentro` 5, `amistad` 1); **244 nulos** |
| `status` | string \| null | `buscando` 141, `hablando` 6, `quiero_mas` 1, `pausado` 1, **107 nulos** |
| `state` | string | `EXPIRED` 241, `NO_EXPIRY` 3, `ACTIVE` 12 (ciclo de vida, **no** intención) |
| `color` | string | 256 |
| `avatar_snapshot` | null | 0 (todos nulos; `avatar_data_uri_dropped = true`) |
| `image_url` | null | 0 |
| `contact_method` | string \| null | 12 presentes |
| `contact_value` | **null** | **0 no nulos** (saneado) |
| `created_at` | string | 256 |
| `updated_at` | string \| null | 4 |
| `expires_at` | string \| null | 253 |
| `is_active` / `is_stable` | boolean | 256 / 256 |
| `pii_redactions` | number | suma = 25 marcas |
| `reaction_counts` | object | 256 |
| contadores | number | `like_count`, `comment_count`, `view_count`, `profile_click_count` |

Cruce `status × state`:

| status | EXPIRED | NO_EXPIRY | ACTIVE |
|---|---:|---:|---:|
| (nulo) | 104 | 3 | 0 |
| `buscando` | 130 | 0 | 11 |
| `hablando` | 5 | 0 | 1 |
| `quiero_mas` | 1 | 0 | 0 |
| `pausado` | 1 | 0 | 0 |

### 3.2 `comments` — 427 filas

| Campo | Tipo | Nota |
|---|---|---|
| `legacy_doc_id` | string | 427, único |
| `legacy_post_id` | string | 427; todos existen entre los 256 posts (0 huérfanos) |
| `legacy_author_uid` | string | 427 |
| `author_display_name_snapshot` | string | 427 |
| `author_snapshot_only` / `profile_clickable` | boolean | 427 / 427 |
| `link_to_supabase_user` | **ausente** | 0 |
| `comment` | string | 427, máx. 108 |
| `created_at` | string | 427 |
| `pii_redactions` | number | suma = 3 |

Ningún `legacy_doc_id` de comentario coincide con un `legacy_doc_id` de post.

---

## 4 · PII

- `contact_value` es `null` en las 256 filas: no hay valor que restaurar.
- El texto ya contiene marcadores `[REDACTED_PHONE]` (25 en posts + 3 en
  comentarios = 28 marcas, coincide con `stats.pii_redacted_items = 28`).
- Escaneo independiente de este gate sobre texto y nombres:
  **0 emails, 0 teléfonos residuales**.
- El adaptador **no** copia `contact_value`; omitir una clave vacía no
  restaura PII ni elimina marcadores.

---

## 5 · Identidad

- Ningún export trae un UUID de Supabase real: el valor es el sentinel
  `PENDING_MAPPING`.
- Por tanto el corpus no contiene un mapa autoritativo Firebase UID → UUID.
- Regla aplicada: **no inventar cuentas ni UUID**. Todo queda `LEGACY_UNOWNED`
  con snapshot y `profile_clickable = false` donde corresponde.
- La preparación del corpus no se bloquea por la falta de mapa.

---

## 6 · Inmutabilidad

```text
REEXTRACCION_PRINCIPAL500   = NO
REEXTRACCION_OPIN           = NO
SOBRESCRITURA_EXPORTS       = NO
MODIFICACION_CORPUS         = NO
FIREBASE_READS_EXECUTED     = NO
```
