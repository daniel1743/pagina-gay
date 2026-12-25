# Write boundary

**Allowed write tables:** `public.messages`, `public.import_ledger` — nothing else.
**Allowed rows:** only rows of the authorized `principal500-prod-r1-YYYYMMDD-HHMM`
batch, room `principal`.
**Allowed verbs:** `POST` (insert / ledger upsert) and `PATCH` (reply resolution /
RUN2 update). **No `DELETE`. No DDL. No RPC.**

---

## 1. Tables

`PRODUCTION_CONTRACT.allowedWriteTables = ["messages", "import_ledger"]`.

The transport rejects any `POST`/`PATCH` whose `writeTable` is not in that list
or whose path is not exactly `/<writeTable>`
(`WRITE_BOUNDARY_ENDPOINT_REJECTED`).

Explicitly out of bounds:

- `profiles`, `auth.users`, auth triggers
- `rooms` schema and room rows
- `opin_posts`, `opin_comments`
- `photo_*`, Storage buckets/objects
- `reports`, `blocks`, `norms`, moderation tables
- any migration, DDL, grant, RLS policy, Realtime publication
- any RPC that mutates

If the import ever appears to need another object, the correct action is to name
it as a gap and **STOP**. The boundary is not widened by convenience.

## 2. Writable columns

`WRITABLE_COLUMNS`:

```
room_id, content, message_type, client_id, created_at, author_id,
historical_author, legacy_source, legacy_message_id, import_batch,
imported_at, reply_to_id, edited_at
```

Any other PATCH key aborts (`UPDATE_PATCH_KEY_REJECTED`). `id` is never patched.

## 3. Insert validation

`insertMessages` validates every row before the request:

| Check | Abort |
|---|---|
| row is an object | `BATCH_ROW_INVALID` |
| `import_batch === batchId` | `BATCH_ROW_BATCH_MISMATCH` |
| `room_id === "principal"` | `WRITE_BOUNDARY_ROOM_REJECTED` |
| `legacy_source === "firebase"` | `WRITE_BOUNDARY_SOURCE_REJECTED` |
| safe legacy id | `UNSAFE_LEGACY_ID` |
| `message_type === "text"` | `MEDIA_OPERATION_UNSUPPORTED` |
| `content` is a string | `CONTENT_INVALID` |
| `author_id` null or UUID | `AUTHOR_ID_INVALID` |
| `reply_to_id === null` at insert | `BATCH_ROW_REPLY_INVALID` |
| `edited_at === null` at insert | `BATCH_ROW_EDITED_AT_INVALID` |

Rows are sent in chunks of 80 with `Prefer: return=minimal`.

## 4. Update validation

`updateBatchMessage` requires a valid UUID `id`, a valid batch id, a safe legacy
id, and an object patch. The filter is always:

```
id=eq.<uuid>
import_batch=eq.<batch>
room_id=eq.principal
legacy_source=eq.firebase
legacy_message_id=eq.<legacy>
```

The filter binds the row to the authorized batch. A missing row is an abort
(`REMOTE_ROW_NOT_FOUND`), never a create.

Patch guards:

- `import_batch` must match the batch;
- `room_id` must be `principal`;
- `legacy_message_id` must match the target;
- `legacy_source` must be `firebase`.

## 5. Ledger validation

Every ledger row must have:

- `source_system: "firebase"`;
- `entity_type: "message"`;
- `target_table: "messages"`;
- a safe legacy id;
- a UUID `target_id`;
- a 64-hex `payload_hash`;
- a parseable `imported_at`;
- `import_batch === batchId`.

The upsert uses `on_conflict=source_system,entity_type,legacy_id`, so RUN2
updates the same 500 ledger rows instead of duplicating them.

## 6. Deletes

The transport has **no delete method**. The CLI has no delete flag. The
failure/rollback matrix forbids a generic mass `DELETE`.
See `FAILURE_AND_ROLLBACK_MATRIX.md`.

## 7. Offline evidence

| Attack | Result |
|---|---|
| Insert a row in `other-room` | `WRITE_BOUNDARY_ROOM_REJECTED` |
| PATCH an unknown column | `UPDATE_PATCH_KEY_REJECTED` |
| Ledger row with another batch | `LEDGER_ROW_BATCH_MISMATCH` |
| Attempt to find a delete method | absent |

See `LOCAL_TEST_OUTPUT.json`, section `G`.
