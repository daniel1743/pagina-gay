# CANONICAL_COLUMN_CONTRACT

Contrato canónico de `public.messages` para V2.0, derivado de fuentes reales del
repo. No se inventan columnas.

## Tabla de decisión (formato exigido)

| COLUMN | CANONICAL_SOURCE | CURRENT_APP_USAGE | MIGRATION_SOURCE | EXECUTOR_DEPENDENCY | VERIFIER_DEPENDENCY | REQUIRED_FOR_V2_0 | ACTION |
|---|---|---|---|---|---|---|---|
| `client_id` | Migración 002 (definición) + 040 (reconciliación legacy) + uso de la app | `src/services/supabaseChatService.js:186` inserta `client_id`; `:50-51` lo lee para correlación optimista; `:179` genera UUID si falta | `supabase/migrations/202608270002_chat_private_moderation.sql:12,30-32`; `202608270040_ch01_legacy_schema_reconciliation.sql:76-77,140-151,297-299` | **YES** — `principal500-qa-import-executor.mjs:396` envía `client_id` en cada fila, incluso `null` | NO | **YES** | **ADD COLUMN** `text` + **CHECK** de longitud + **PARTIAL UNIQUE INDEX** |
| `is_historical` | **No** es canónico para `messages`; sí para `opin_posts` y `opin_comments` | Ninguno en la app (`grep` = 0 coincidencias) | Ninguna migración lo añade a `messages`. Sí existe en `opin_posts`/`opin_comments` (APPLY líneas 234, 314, 326) | NO — el executor escribe `historical_author` (`:399`), no `is_historical` | **YES** — `QA_POST_IMPORT_VERIFIER.md:69` consulta `messages.is_historical` | **NO** (para `messages`) | **NO ADD**; reportar `R2_VERIFIER_CONTRACT_DRIFT` y que CIAN corrija su verifier |
| `edited_at` | Migración 002 + 040 + uso de la app | `src/services/supabaseChatService.js:418` actualiza `edited_at` al editar; `:71` lo lee | `202608270002_chat_private_moderation.sql:18`; `202608270040_ch01_legacy_schema_reconciliation.sql:79` | NO | NO | **YES** | **ADD COLUMN** `timestamptz` nullable |

## Contrato canónico completo de `messages` (19 columnas)

| # | Columna | Origen canónico |
|---|---|---|
| 1 | `id` | 002 |
| 2 | `room_id` | 002 |
| 3 | `author_id` | 002; hecho nullable por la foundation para snapshots históricos |
| 4 | `content` | 002 |
| 5 | `message_type` | 002 |
| 6 | `client_id` | 002 + 040 — **AUSENTE EN QA** |
| 7 | `media_path` | 002 |
| 8 | `media_bucket` | 002 |
| 9 | `media_mime` | 002 |
| 10 | `media_size` | 002 |
| 11 | `created_at` | 002 |
| 12 | `edited_at` | 002 + 040 — **AUSENTE EN QA** |
| 13 | `deleted_at` | 002 |
| 14 | `historical_author` | foundation APPLY |
| 15 | `legacy_source` | foundation APPLY |
| 16 | `legacy_message_id` | foundation APPLY |
| 17 | `reply_to_id` | foundation APPLY |
| 18 | `import_batch` | foundation APPLY |
| 19 | `imported_at` | foundation APPLY |

QA tiene 17 de 19. No falta ninguna otra columna canónica.

## Restricciones e índices canónicos asociados

| Objeto | Origen | Estado en QA |
|---|---|---|
| `messages_client_id_check` (`client_id is null or char_length between 8 and 160`) | 002 | ausente (columna ausente) |
| `messages_room_author_client_uidx` (unique parcial sobre `room_id, author_id, client_id where client_id is not null`) | 040 | ausente |
| `messages_room_client_id_idx` (nombre alternativo de 002) | 002 | ausente; 040 es la fuente vigente |

## Clasificación del caso

```text
POST_FOUNDATION_SCHEMA_DRIFT = YES  (client_id, edited_at)
R2_VERIFIER_CONTRACT_DRIFT   = YES  (messages.is_historical)
CANONICAL_SCHEMA_GAP         = NO   (el contrato canónico está definido; QA no lo refleja)
EXECUTOR_CONTRACT_GAP        = NO   (el executor sigue el contrato canónico)
```
