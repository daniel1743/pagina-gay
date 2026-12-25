# BATCH_ROW_AUDIT

**Status:** plan and payload audited; remote execution stopped by schema gap.

---

## 1 · Plan contract

```text
plan operations   = 500
operation type    = insert (chat:insert)
dataset           = chat
target table      = messages
room_id           = principal (500/500)
quarantine        = 0
duplicates        = 0
PII findings      = 0
message_type      = text (500/500)
legacy ids unique = 500/500
created_at        = parseable, strictly increasing
authors null      = 500
authors mapped    = 0
replies           = 33, all resolved inside the corpus
client_id         = null on 500/500
```

## 2 · Payload shape produced by `buildBatch()`

```js
{
  room_id,
  content,
  message_type,
  client_id: op.client_id ?? null,
  created_at,
  author_id: null,
  historical_author: op.historical_author_snapshot,
  legacy_source: 'firebase',
  legacy_message_id: op.legacy_id,
  import_batch: batchId,
  imported_at: nowIso,
  reply_to_id: null
}
```

## 3 · Column compatibility with QA `messages`

| Payload key | QA column | Result |
|---|---|---|
| `room_id` | present | ok |
| `content` | present | ok |
| `message_type` | present | ok |
| **`client_id`** | **absent** | **FAIL — PGRST204** |
| `created_at` | present | ok |
| `author_id` | present | ok |
| `historical_author` | present | ok |
| `legacy_source` | present | ok |
| `legacy_message_id` | present | ok |
| `import_batch` | present | ok |
| `imported_at` | present | ok |
| `reply_to_id` | present | ok |

The value of `client_id` is null on every row, but PostgREST rejects the key
itself. The insert cannot succeed against the current QA schema.

## 4 · Ledger rows

The executor would write 500 `import_ledger` rows with:

```text
source_system = firebase
source_project = chactivo-legacy
entity_type = message
legacy_id = legacy_message_id
target_table = messages
target_id = remote UUID
payload_hash = sha256(content)  (not printed)
import_batch = batch
status = imported
imported_at = row.imported_at
```

`import_ledger` has all required columns in QA (probe: table present, count 0),
so the ledger is not the blocker. No ledger row was written.

## 5 · Consequence

```text
BATCH_ROWS_WRITTEN = 0
BATCH_ROWS_PLANNED = 500
BLOCKER            = QA_MESSAGES_SCHEMA_MISSING_CLIENT_ID
```
