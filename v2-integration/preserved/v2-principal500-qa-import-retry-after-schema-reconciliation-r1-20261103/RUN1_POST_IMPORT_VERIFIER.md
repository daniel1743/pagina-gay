# RUN1_POST_IMPORT_VERIFIER

**Gate:** `V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1`
**Run:** RUN 1 — real import
**Batch:** `principal500-qa-retry-r1-20261103-1210`
**Verifier:** `QA_POST_IMPORT_VERIFIER_R2_RECONCILED` (successor of R2)
**Evidence:** `RUN1_RECEIPT.json`, `RUN1_POST_IMPORT_VERIFIER.json`, `REMOTE_AUDIT.json`

---

## 1 · Executor result

```text
RUN1_EXECUTED   = YES
INSERTS         = 500
UPDATES         = 0
DUPLICATES      = 0
QUARANTINE      = 0
REPLIES         = 33/33
LEDGER_ROWS     = 500
AUTHORS_NULL    = 500
AUTHORS_MAPPED  = 0
POST_VERDICT    = PASS  (executor verifyPostImport)
NETWORK_CALLS   = 84
```

The executor's internal verifier additionally confirmed
`ORDER_PRESERVED = YES` and `TIMESTAMPS_PRESERVED = YES` against the RUN 1
plan.

## 2 · Reconciled verifier (25 checks)

Executed read-only against QA through PostgREST, implementing exactly the
checks of `QA_POST_IMPORT_VERIFIER_R2_RECONCILED.sql`:

| # | Check | Observed | Expected | Result |
|---:|---|---:|---:|---|
| 1 | `BATCH_ROWS` | 500 | 500 | PASS |
| 2 | `PRINCIPAL_ROWS` | 500 | 500 | PASS |
| 3 | `ROOM_ALL_PRINCIPAL` | 500 | 500 | PASS |
| 4 | `LEGACY_IDS_UNIQUE` | 500 | 500 | PASS |
| 5 | `DUPLICATES` | 0 | 0 | PASS |
| 6 | `LEGACY_SOURCE_MATCH` | 0 wrong | 0 | PASS |
| 7 | `IMPORTED_AT_NON_NULL` | 0 null | 0 | PASS |
| 8 | `CREATED_AT_NON_NULL` | 0 null | 0 | PASS |
| 9 | `HISTORICAL_AUTHOR_PRESENT` | 0 null | 0 | PASS |
| 10 | `HISTORICAL_AUTHOR_LEGACY_UNOWNED` | 0 deviations | 0 | PASS |
| 11 | `AUTHOR_IDS_NON_NULL` | 0 | 0 | PASS |
| 12 | `FABRICATED_UUIDS` | 0 | 0 | PASS |
| 13 | `CLIENT_ID_NON_NULL` | 0 | 0 | PASS |
| 14 | `EDITED_AT_NON_NULL` | 0 | 0 | PASS |
| 15 | `REPLIES_RESOLVED` | 33 | 33 | PASS |
| 16 | `SELF_REPLIES` | 0 | 0 | PASS |
| 17 | `REPLIES_OUTSIDE_BATCH` | 0 | 0 | PASS |
| 18 | `UNRELATED_MESSAGES_CHANGED` | 0 | 0 | PASS |
| 19 | `OTHER_ROOMS_CHANGED` | 0 | 0 | PASS |
| 20 | `PROFILES_CHANGED` | 36 | 36 | PASS |
| 21 | `OPIN_ROWS_IMPORTED` | 0 | 0 | PASS |
| 22 | `OPIN_TOTAL_CHANGED` | 0 / 0 | 0 / 0 | PASS |
| 23 | `LEDGER_ROWS` | 500 | 500 | PASS |
| 24 | `LEDGER_IDS_UNIQUE` | 500 | 500 | PASS |
| 25 | `LEDGER_HASHES_VALID` | 500 | 500 | PASS |

```text
RUN1_POST_IMPORT_VERIFIER = PASS
CHECKS_TOTAL              = 25
CHECKS_FAILED             = 0
VERIFIER_WRITES           = 0
HTTP GET / HEAD           = 3 / 5
CONTENT_PRINTED           = NO
```

## 3 · Gate fields

```text
BATCH_ROWS               = 500
PRINCIPAL_ROWS           = 500
REPLIES                  = 33/33
REPLIES_OUTSIDE_BATCH    = 0
DUPLICATES               = 0
UNRELATED_MESSAGES_CHANGED = 0
OTHER_ROOMS_CHANGED      = NO
PROFILES_CHANGED         = NO
OPIN_CHANGED             = NO
FAKE_USERS               = 0
FABRICATED_UUIDS         = 0
```

RUN 1 is certified to proceed to RUN 2 (idempotency).
