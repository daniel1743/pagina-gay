# FOUNDATION_OBJECT_MATRIX

Todos los nombres corresponden a objetos reales creados por el APPLY certificado
(`QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql`). No se inventan objetos.

## Sustrato de migración

| Sustrato | Objeto real | Estado | Evidencia |
|---|---|---|---|
| messages migration substrate | `public.messages` + columnas `legacy_source`, `legacy_message_id`, `historical_author`, `reply_to_id`, `import_batch`, `imported_at` | READY | Columnas confirmadas por PostgREST read-only (2026-11-03); VERIFIER 38/38 |
| opin_posts migration substrate | `public.opin_posts` + columnas `legacy_source`, `legacy_post_id`, `historical_author`, `expires_at`, `is_historical`, `import_batch`, `imported_at` | READY | Columnas confirmadas por PostgREST read-only; VERIFIER 38/38 |
| opin_comments | `public.opin_comments` (`post_id`, `author_id`, `historical_author`, `legacy_source`, `legacy_comment_id`, `is_historical`, `import_batch`, `imported_at`) | READY | Confirmada por PostgREST read-only; VERIFIER 38/38 |
| import_ledger | `public.import_ledger` (`source_system`, `source_project`, `entity_type`, `legacy_id`, `target_table`, `target_id`, `payload_hash`, `import_batch`, `status`, `imported_at`) | READY | Confirmada por PostgREST read-only; VERIFIER 38/38 |
| legacy identifiers / provenance | `legacy_source` + `legacy_message_id` / `legacy_post_id` / `legacy_comment_id` | READY | VERIFIER + PROOFS 19/19 |
| reply support | `messages.reply_to_id`, FK `messages_reply_to_id_fkey`, índice `messages_reply_to_idx`, trigger `r1_messages_reply_same_room` / función `public.r1_messages_reply_same_room()` | READY | PROOFS P04a; VERIFIER `messages_reply_fk`, `messages_reply_same_room_trigger` |
| OPIN parent relationships | `opin_comments.post_id` → `public.opin_posts(id)` `on delete cascade` | READY | VERIFIER `opin_comments_client_contract` |
| required constraints | Ver lista de constraints abajo | READY | VERIFIER `*_ck_validated`, `*_legacy_identity_unique` |
| required indexes | Ver lista de índices abajo | READY | VERIFIER `*_legacy_identity_unique` |
| principal room active | `public.rooms` id `principal` (`is_active = true`, `is_public = true`) | READY | PostgREST read-only; VERIFIER `principal_is_the_only_active_room` |
| other rooms preserved | 6 salas no-principal, todas `is_active = false` | READY | PostgREST read-only; VERIFIER `other_rooms_preserved` |
| RLS policies | 8 políticas esperadas | READY | VERIFIER `found 8/8`; no re-consultadas por SQL (sin canal) |

## Constraints reales

### `public.messages`

- `messages_author_or_snapshot_ck`
- `messages_snapshot_shape_ck`
- `messages_legacy_pair_ck`
- `messages_snapshot_requires_legacy_ck`
- `messages_reply_to_id_fkey` (`reply_to_id` → `public.messages(id)`, `on delete set null`)

### `public.opin_posts`

- `opin_posts_author_or_snapshot_ck`
- `opin_posts_snapshot_shape_ck`
- `opin_posts_legacy_pair_ck`
- `opin_posts_historical_requires_legacy_ck`
- `opin_posts_historical_snapshot_ck`

### `public.opin_comments`

- `opin_comments_author_or_snapshot_ck`
- `opin_comments_snapshot_shape_ck`
- `opin_comments_legacy_pair_ck`
- `opin_comments_historical_requires_legacy_ck`
- FK de `post_id` → `public.opin_posts(id)` `on delete cascade`
- FK de `author_id` → `public.profiles(id)` `on delete set null`

### `public.import_ledger`

- `import_ledger_identity_uk` — unique (`source_system`, `entity_type`, `legacy_id`)
- `import_ledger_status_ck` — `status in ('imported','skipped','quarantined','failed')`
- `import_ledger_hash_ck` — `payload_hash ~ '^[0-9a-f]{64}$'`

## Índices reales

- `messages_legacy_identity_uidx` (unique)
- `messages_reply_to_idx`
- `opin_posts_legacy_identity_uidx` (unique)
- `opin_posts_archive_idx`
- `opin_comments_legacy_identity_uidx` (unique)
- `opin_comments_post_created_idx`

## Políticas RLS reales (8/8)

- `messages_select_public`
- `messages_insert_author`
- `opin_posts_select_active`
- `opin_posts_insert_author`
- `opin_posts_update_author`
- `opin_comments_select_visible`
- `opin_comments_insert_author`
- `opin_comments_update_author`

## Tablas de backup de la foundation

- `public.qa_r1_room_state` — estado previo de salas
- `public.qa_r1_policy_backup` — backup de políticas

## Conclusión

```text
FOUNDATION_OBJECTS_READY = YES
FOUNDATION_PRESERVED_AFTER_CLEANUP = YES
```
