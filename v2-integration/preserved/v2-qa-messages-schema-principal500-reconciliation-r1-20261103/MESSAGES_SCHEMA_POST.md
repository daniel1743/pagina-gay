# MESSAGES_SCHEMA_POST

Snapshot **post-reparación** de `public.messages` en QA
`lbabocnkvdxjuddbaarn`, capturado el 2026-11-03 con:

1. La salida real de `QA_SCHEMA_REPAIR_VERIFIER.sql` ejecutada por el Owner.
2. Corroboración read-only del agente vía PostgREST (OpenAPI, probes y conteos).

```text
STATE = MEASURED
SCHEMA_REPAIR_EXECUTED = YES
```

## Columnas post (19)

```text
author_id
client_id            <-- NUEVA (text, nullable)
content
created_at
deleted_at
edited_at            <-- NUEVA (timestamp with time zone, nullable)
historical_author
id
import_batch
imported_at
legacy_message_id
legacy_source
media_bucket
media_mime
media_path
media_size
message_type
reply_to_id
room_id
```

`is_historical` **sigue ausente**, como exige el contrato canónico.

## Objetos verificados

| Objeto | Resultado | Detalle |
|---|---|---|
| `messages.client_id` | PASS | `text`, nullable=YES |
| `messages.edited_at` | PASS | `timestamp with time zone`, nullable=YES |
| `messages.is_historical` | PASS | `absent_as_required` |
| `messages_client_id_check` | PASS | constraint validada |
| `messages_room_author_client_uidx` | PASS | índice único parcial presente |
| Foundation `messages` | PASS | 4/4 columnas legacy |
| Foundation `opin_posts` | PASS | 4/4 columnas opin |
| QA marker | PASS | `onboarding_completions` presente |
| Production marker | PASS | `auth_identity_links` ausente |

## Conteos post

| Objeto | PRE | POST | Cambio |
|---|---|---|---|
| `messages` | 0 | 0 | 0 |
| `messages` (`principal`) | 0 | 0 | 0 |
| `profiles` | 36 | 36 | 0 |
| `opin_posts` | 0 | 0 | 0 |
| `opin_comments` | 0 | 0 | 0 |
| `import_ledger` | 0 | 0 | 0 |
| `client_id` no nulos | — | 0 | 0 |
| `edited_at` no nulos | — | 0 | 0 |

```text
DUPLICATE_CLIENT_KEYS = 0
DATA_ROWS_CHANGED = 0
```

## Corroboración PostgREST

```text
OpenAPI messages columns = 19
GET messages?select=client_id      -> HTTP 200
GET messages?select=edited_at      -> HTTP 200
GET messages?select=is_historical  -> HTTP 400 (42703, absent)

counts: messages 0 / principal 0 / profiles 36 / opin_posts 0 / opin_comments 0
```

## Comparación con el contrato canónico

`public.messages` canónico V2.0 = **19 columnas**. QA post-reparación = **19
columnas**. No quedan diferencias de schema respecto de las migraciones
`202608270002_chat_private_moderation.sql` y
`202608270040_ch01_legacy_schema_reconciliation.sql`.

El único desajuste restante **no es de schema QA**:
`messages.is_historical` no existe ni debe existir; el verifier R2 que la
consulta es el drift documentado en `IS_HISTORICAL_DECISION.md` y pertenece a
CIAN.
