# WRITE_BOUNDARY

**Status:** `WRITE_BOUNDARY_READY`
**Rule:** the future executor may write only the Principal500 batch.

---

## 1 · Allowed writes

| Table | Operation | Scope |
|---|---|---|
| `messages` | INSERT | `room_id = principal`, `import_batch = <batch>`, 500 legacy IDs |
| `messages` | PATCH by `id=eq.<UUID>` | only rows bound to this batch; used for idempotent refresh and the 33 FK updates |
| `import_ledger` | UPSERT on `source_system,entity_type,legacy_id` | 500 rows for this batch |

No other table is written.

---

## 2 · Forbidden writes

```text
profiles                    NO
auth.users                  NO
rooms (create/update/delete) NO
messages in other rooms     NO
preexisting messages from other batches NO
opin_posts                  NO
opin_comments               NO
photos / storage            NO
reports                     NO
product_rules               NO
onboarding / eligibility    NO
```

The executor contains no `DELETE`, `TRUNCATE` or `DROP`. The only mutating
HTTP methods constructed are:

```text
POST   /messages                 (insert)
PATCH  /messages?id=eq.<UUID>    (single row, UUID validated)
POST   /import_ledger?on_conflict=...
```

There is no broad `PATCH /messages?room_id=...` and no unscoped update.

---

## 3 · Pre-write checks in `applyBatch()`

For every preexisting row returned for the 500 legacy IDs:

```text
row.import_batch == batchId        else LEGACY_ID_BOUND_TO_OTHER_BATCH
row.room_id      == principal      else WRITE_BOUNDARY_ROOM_REJECTED
```

The same checks are repeated on the post-write read. An existing row that
belongs to another batch or another room is never patched. A duplicate legacy
ID inside the remote read aborts with `REMOTE_DUPLICATE_LEGACY_ID`.

---

## 4 · Plan-level boundary

`validatePlan()` rejects before any network:

| Condition | Code |
|---|---|
| `dataset` starts with `opin` | `OPIN_OPERATION_REJECTED` |
| `target_table` is `opin_posts` / `opin_comments` | `OPIN_OPERATION_REJECTED` |
| `target_table` ≠ `messages` | `WRITE_BOUNDARY_TABLE_REJECTED` |
| `dataset` ≠ `chat` | `WRITE_BOUNDARY_DATASET_REJECTED` |
| `room_id` ≠ `principal` | `WRITE_BOUNDARY_ROOM_REJECTED` |
| `message_type` ≠ `text` | `MEDIA_OPERATION_UNSUPPORTED` |
| media fields present | `MEDIA_OPERATION_UNSUPPORTED` |
| `operation` ≠ `insert` | `PLAN_OPERATION_UNSUPPORTED` |
| duplicate / errors / PII findings | respective abort |

---

## 5 · Local filesystem

The executor writes exactly one local file, and only in `--execute` mode:

```text
<--receipt path or principal500-import-receipt-<batch>.json>
```

It does not read `.env`, does not write logs, and does not touch any other
path. `--dry-run` writes nothing.

---

## 6 · Test coverage

| Test | Assertion |
|---|---|
| T10 | OPIN dataset, tables and counts are rejected |
| T16 | A non-principal room aborts |
| T17 | Preexisting rows bound to another batch or another room abort with zero inserts and zero updates |
| T19 | No duplicate inserts |
