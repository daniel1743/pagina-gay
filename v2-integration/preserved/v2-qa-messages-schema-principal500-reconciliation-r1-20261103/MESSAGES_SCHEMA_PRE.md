# MESSAGES_SCHEMA_PRE

Snapshot **read-only** de `public.messages` en QA `lbabocnkvdxjuddbaarn`,
capturado el 2026-11-03 vía PostgREST (`service_role`), más los probes de
columna. No se ejecutó SQL ni se mutó nada.

## Columnas actuales (17)

```text
author_id
content
created_at
deleted_at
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

Columnas canónicas ausentes:

```text
client_id      -> HTTP 400, PostgreSQL 42703: column messages.client_id does not exist
edited_at      -> HTTP 400, PostgreSQL 42703: column messages.edited_at does not exist
is_historical  -> HTTP 400, PostgreSQL 42703: column messages.is_historical does not exist
```

## Conteos PRE

| Objeto | Conteo |
|---|---|
| `messages` (total) | 0 |
| `messages` (`room_id = 'principal'`) | 0 |
| `profiles` | 36 |
| `opin_posts` | 0 |
| `opin_comments` | 0 |
| `import_ledger` | 0 |

## Comparación con el contrato canónico

`public.messages` canónico V2.0 = 19 columnas (migración 002 + foundation +
reconciliación 040). QA tiene 17. La diferencia exacta es:

```text
- client_id
- edited_at
```

`is_historical` **no** forma parte del contrato canónico de `messages` (solo de
`opin_posts` / `opin_comments`); su presencia en el verifier R2 es el drift
independiente documentado en `IS_HISTORICAL_DECISION.md`.

## Evidencia

- OpenAPI de PostgREST: lista de 17 columnas.
- Probes `GET /rest/v1/messages?select=<column>&limit=1`: HTTP 400 para las tres.
- Conteos con `Prefer: count=exact`.
- Evidencia concordante de CIAN:
  `preserved/v2-principal500-qa-import-execution-r1-20261103/STATUS.json`.
