# BATCH_CONTRACT

**Status:** `BATCH_TRACKING_READY`
**Source:** certified RUN 1 plan only.

---

## 1 · Accepted plan

The executor accepts only the RUN 1 plan whose SHA-256 is
`8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2`.

Hard requirements:

```text
operations.length        = 500
operation                = insert
dataset                  = chat
target_table             = messages
room_id                  = principal
duplicate                = false
errors                   = []
pii_findings             = []
message_type             = text
legacy_id                unique and safe
idempotency_key          = chat:messages:<legacy_id>
created_at               parseable
historical_author_snapshot present
legacy_reply_to_id       33 total, all resolved inside the batch
```

A RUN 2 plan (`0 inserts / 500 updates`) is **not** accepted as the input plan.
RUN 2 behaviour is produced by re-running the executor with the same RUN 1 plan
against a remote state that already contains the batch.

---

## 2 · Batch row shape

For every operation, `buildBatch()` produces:

```js
{
  room_id: 'principal',
  content: op.content,
  message_type: 'text',
  client_id: op.client_id ?? null,
  created_at: op.created_at,
  author_id: <UUID from authoritative map> | null,
  historical_author: op.historical_author_snapshot,
  legacy_source: 'firebase',
  legacy_message_id: op.legacy_id,
  import_batch: batchId,
  imported_at: nowIso,
  reply_to_id: null,
}
```

`reply_to_id` is filled **after** the rows exist remotely and their UUIDs are
known (see `FK_RESOLUTION.md`).

`batchId` must match `^principal500-[A-Za-z0-9._:-]{6,52}$`.

---

## 3 · Author policy

```text
authoritative map entry exists
  -> author_id = mapped UUID (validated)
  -> if the plan carries a different non-null author_id: AUTHOR_MAP_CONFLICT

no authoritative map entry and plan author_id is null
  -> author_id = null
  -> historical_author snapshot
  -> non-clickable historical identity

no authoritative map entry and plan author_id is non-null
  -> AUTHOR_ID_WITHOUT_AUTHORITATIVE_MAP (abort)
```

No user, profile, auth record or UUID is ever created. The R2 corpus has
`AUTHOR_MAP_REQUIRED = NO` and 500 `LEGACY_UNOWNED` rows, so the expected
outcome is **500 null authors, 0 mapped**.

---

## 4 · Idempotency

Identity is `(legacy_source, legacy_message_id)` and the plan key
`chat:messages:<legacy_id>`.

`applyBatch()`:

1. reads the existing rows for the 500 legacy IDs;
2. rejects a row bound to another `import_batch`
   (`LEGACY_ID_BOUND_TO_OTHER_BATCH`);
3. rejects a row in another room (`WRITE_BOUNDARY_ROOM_REJECTED`);
4. inserts only the missing rows;
5. updates only rows already bound to this batch;
6. re-reads and requires exactly 500 resolved IDs;
7. resolves replies;
8. writes 500 ledger rows.

Expected second run with the same plan and batch:

```text
RUN2_INSERTS = 0
RUN2_UPDATES = 500
DUPLICATE_INSERTS = 0
```

The second run is also verified end-to-end. The PRE snapshot records
`excluding_batch_room_counts`, so `PREEXISTING_PRINCIPAL_CHANGED` compares
preexisting rows with preexisting rows and stays `false` on a correct rerun
(audit fix D05). T18 asserts `PASS` on both RUN 1 and RUN 2.

---

## 5 · Ledger

One `import_ledger` row per imported message:

```text
source_system   = firebase
source_project  = chactivo-legacy
entity_type     = message
legacy_id       = legacy_message_id
target_table    = messages
target_id       = remote UUID
payload_hash    = sha256(content)   // never printed
import_batch    = batchId
status          = imported
imported_at     = row.imported_at
```

Upsert conflict target:
`source_system,entity_type,legacy_id`.

---

## 6 · Test coverage

| Test | Assertion |
|---|---|
| T08 | Row count ≠ 500 aborts |
| T09 | 500 rows / 33 replies accepted |
| T12 | Unmapped authors remain null; a scoped authoritative map is used exactly |
| T13 | A plan UUID without an authoritative map aborts; invalid maps abort |
| T18 | Second run = 0 inserts / 500 updates |
| T19 | Duplicate inserts = 0 over two runs |
