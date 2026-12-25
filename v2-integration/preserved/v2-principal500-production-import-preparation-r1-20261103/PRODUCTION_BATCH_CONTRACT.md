# Production batch contract

**Batch pattern:** `^principal500-prod-r1-\d{8}-\d{4}$`
**Example shape:** `principal500-prod-r1-YYYYMMDD-HHMM`

The pattern is fixed. The **real** date/time is not fixed in this package and
must be generated from UTC only in the future authorized window. The package
uses the synthetic test value `principal500-prod-r1-20991231-2359` for offline
evidence; it is not an authorized batch.

---

## 1. Batch identity

- `assertBatchId` rejects anything that does not match the pattern
  (`BATCH_ID_INVALID`), including QA-style ids and malformed dates.
- `generateProductionBatchId(date)` formats a UTC `Date` as
  `principal500-prod-r1-YYYYMMDD-HHMM`.
- The batch id is bound to:
  - every `messages.import_batch`,
  - every `import_ledger.import_batch`,
  - the Owner authorization file (`batch_id` must equal `--batch-id`),
  - the executor `--confirm-batch`,
  - the receipt and the pre snapshot.

## 2. Row shape (public.messages)

Exactly the plan, one row per operation:

```json
{
  "room_id": "principal",
  "content": "<frozen content>",
  "message_type": "text",
  "client_id": null,
  "created_at": "<frozen created_at>",
  "author_id": null,
  "historical_author": { "identity_status": "LEGACY_UNOWNED", "...": "..." },
  "legacy_source": "firebase",
  "legacy_message_id": "<frozen legacy id>",
  "import_batch": "principal500-prod-r1-YYYYMMDD-HHMM",
  "imported_at": "<execution UTC timestamp>",
  "reply_to_id": null,
  "edited_at": null
}
```

Rules:

- `room_id` is always `principal`; anything else aborts
  (`WRITE_BOUNDARY_ROOM_REJECTED`).
- `legacy_source` is always `firebase`.
- `legacy_message_id` is the frozen legacy id; it is the idempotency key.
- `content`, `message_type`, and `created_at` come unchanged from the frozen
  plan. No reformatting, regeneration, or truncation. Timestamps are preserved.
- `client_id` is `null` (or the certified value from the plan, 8–160 chars).
- `edited_at` starts `null`.
- `historical_author` is the frozen legacy snapshot; `identity_status` must be
  `LEGACY_UNOWNED`.
- `reply_to_id` starts `null`. It is resolved only after insert by mapping the
  frozen reply graph to the new remote `messages.id` values.

## 3. Counts

| Quantity | Expected |
|---|---|
| Source rows | 500 |
| Importable | 500 |
| Inserts in RUN1 | 500 |
| Replies | 33 |
| OPIN rows | 0 |
| Quarantine | 0 |
| Duplicates | 0 |

Any other shape aborts before a write: `ROW_COUNT_MISMATCH`,
`DUPLICATE_LEGACY_ID`, `FK_RESOLUTION_FAILURE`, `OPIN_OPERATION_REJECTED`,
`WRITE_BOUNDARY_ROOM_REJECTED`, `BATCH_ROW_*`.

## 4. Reply resolution

The frozen plan contains 33 `legacy_reply_to_id` edges. They are resolved
**inside the same batch**:

1. after insert (RUN1) or after re-select (RUN2), build a map
   `legacy_message_id → remote messages.id`;
2. for each reply, PATCH the reply row with
   `reply_to_id = <remote id of target>`;
3. the PATCH filter is bound to `id`, `import_batch`, `room_id`,
   `legacy_source`, and `legacy_message_id`;
4. no reply may point to itself or outside the batch.

The verifier checks 33 resolved replies, 0 self-replies, 0 replies outside the
batch.

## 5. Import ledger

One ledger row per imported message:

```json
{
  "source_system": "firebase",
  "source_project": "chactivo-legacy",
  "entity_type": "message",
  "legacy_id": "<legacy id>",
  "target_table": "messages",
  "target_id": "<remote messages.id>",
  "payload_hash": "<sha256 of content>",
  "import_batch": "principal500-prod-r1-YYYYMMDD-HHMM",
  "status": "imported",
  "imported_at": "<same as message imported_at>"
}
```

Ledger upsert key: `(source_system, entity_type, legacy_id)`. RUN2 updates the
same 500 ledger rows; it does not create a second set.

## 6. `is_historical`

There is **no** boolean `is_historical` column in this contract. Historicity is
derived from `legacy_source`, `legacy_message_id`, `import_batch`, and
`historical_author`. The precheck requires `is_historical` to be absent
(`SCHEMA_IS_HISTORICAL_ABSENT`). No verifier check depends on it.

## 7. Execution mode

The batch is applied as:

- `FIRST_AUTHORIZED_RUN` — no expected legacy ids present; 500 inserts;
- `AUTHORIZED_IDEMPOTENCY_RERUN` — all 500 expected legacy ids present in the
  same batch; 500 updates, 0 inserts.

See `COLLISION_AND_IDEMPOTENCY_CONTRACT.md`.
