# Collision and idempotency contract

**Batch:** a single authorized `principal500-prod-r1-YYYYMMDD-HHMM`
**Safety basis:** `legacy_source`, `legacy_message_id`, `import_batch`, `room_id`
**Never:** `messages_total == 0`

Production may already contain messages. Zero state is **not** assumed. Safety
comes from the batch keys, not from an empty table.

---

## 1. Pre-write classification

`classifyRemoteState` reads only the 500 expected legacy ids
(`legacy_source=firebase`, any batch) and classifies:

| Observed state | Mode / abort |
|---|---|
| 0 expected ids present | `FIRST_AUTHORIZED_RUN` |
| all 500 present, same batch, same room, unique ids | `AUTHORIZED_IDEMPOTENCY_RERUN` |
| 1–499 present | `PARTIAL_PRIOR_BATCH_STATE` → abort |
| any duplicate legacy id | `REMOTE_DUPLICATE_LEGACY_ID` → abort |
| any id bound to another batch | `LEGACY_ID_BOUND_TO_OTHER_BATCH` → abort |
| any id in another room | `WRITE_BOUNDARY_ROOM_REJECTED` → abort |
| any unexpected/invalid legacy id or id | `REMOTE_STATE_*` → abort |

## 2. Collision rule

```
COLLISION GUARD: LEGACY_ID_BOUND_TO_OTHER_BATCH → STOP.
No reasignar. No reparar manualmente.
```

No automatic reassignment, no merge, no "fix-up" write. The run stops before any
write and requires manual review. The same applies to duplicate remote legacy
ids and to partial prior batches.

## 3. RUN1

`planExecution({runKind:'RUN1'})` requires:

- classification `FIRST_AUTHORIZED_RUN`;
- no prior receipt (`PRIOR_RECEIPT_NOT_ALLOWED` otherwise).

Expected: 500 inserts, 0 updates, 33 replies resolved, 500 ledger rows.

If the same batch was already legitimately imported, RUN1 is the wrong call; the
executor aborts with `RUN_KIND_STATE_MISMATCH`. Use RUN2 only when the state is
`AUTHORIZED_IDEMPOTENCY_RERUN`.

## 4. RUN2

`planExecution({runKind:'RUN2'})` requires:

- classification `AUTHORIZED_IDEMPOTENCY_RERUN` (all 500 present, same batch);
- a valid RUN1 receipt (`PRIOR_RECEIPT_REQUIRED` otherwise).

The RUN1 receipt must have:

- `run_kind: "RUN1"`;
- `result: "PASS"`;
- `target_ref: "uvggszuvxdrdbaaedqyr"`;
- `import_batch_id` equal to the current batch;
- `applied.inserts: 500`, `applied.updates: 0`;
- the four frozen source hashes matching the contract.

RUN2 performs 500 updates by
`(id, import_batch, room_id, legacy_source, legacy_message_id)` and 0 inserts.
It never deletes. It never widens the batch.

## 5. No third run

`validatePriorReceipt` aborts with `THIRD_RUN_FORBIDDEN` when the prior receipt
has `run_kind: "RUN2"`. There is no RUN3, no automatic retry loop, and no
"just one more" execution.

## 6. Receipts

Each execute writes a new receipt with `flag: "wx"` (never overwrite). A receipt
records the run kind, mode, target, batch, source hashes, applied counts,
verifier result, and timestamps. Receipts are evidence, not authorization.

## 7. Offline evidence

| Attack | Result |
|---|---|
| RUN1 with 250 prior rows | `PARTIAL_PRIOR_BATCH_STATE` |
| RUN1 with a legacy id in another batch | `LEGACY_ID_BOUND_TO_OTHER_BATCH` |
| RUN1 with duplicate remote legacy ids | `REMOTE_DUPLICATE_LEGACY_ID` |
| RUN1 repeated after success | `RUN_KIND_STATE_MISMATCH` |
| RUN2 without a receipt | `PRIOR_RECEIPT_REQUIRED` |
| RUN2 after RUN1 | 500 updates, 0 inserts |
| RUN2 after RUN2 | `THIRD_RUN_FORBIDDEN` |
| Existing unrelated Production messages | first run still `PASS`; unrelated rows unchanged |

See `LOCAL_TEST_OUTPUT.json`, section `D`.
