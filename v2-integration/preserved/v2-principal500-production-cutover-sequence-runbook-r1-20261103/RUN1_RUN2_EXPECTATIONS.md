# RUN1 AND RUN2 EXPECTATIONS

**Gate:** `V2_PRINCIPAL500_PRODUCTION_CUTOVER_SEQUENCE_RUNBOOK_R1`
**Source of truth:** existing `PRODUCTION_CONTRACT.mjs`,
`PRINCIPAL500_PRODUCTION_EXECUTOR_CANDIDATE.mjs`, and
`PRODUCTION_VERIFIER_CHECKS.mjs`. These are the Production contract, not
assumptions copied from QA.

## 1. Shared inputs

| Item | Exact value |
|---|---|
| Target ref | `uvggszuvxdrdbaaedqyr` |
| Target environment | `PRODUCTION` |
| Source dataset | `principal500` |
| Room | `principal` |
| Legacy source | `firebase` |
| Source project | `chactivo-legacy` |
| Rows | 500 |
| Importable | 500 |
| Replies | 33 |
| Duplicates | 0 |
| Quarantine | 0 |
| Batch pattern | `^principal500-prod-r1-\d{8}-\d{4}$` |
| Allowed write tables | `messages`, `import_ledger` |
| Allowed verbs | `POST`, `PATCH` |
| Third run | forbidden |

Frozen hashes:

```text
adapter_sha256      f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d
chat_sha256         1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368
opin_sha256         37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570
runner_plan_sha256  8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2
```

The precheck computes these and the executor writes them into the receipt. A
receipt hash mismatch is `PRIOR_RECEIPT_HASH_MISMATCH`.

## 2. RUN1: first authorized run

### 2.1 RUN1 entry conditions

| Condition | Exact requirement | Abort if not met |
|---|---|---|
| Remote state | Exactly `FIRST_AUTHORIZED_RUN` | `RUN_KIND_STATE_MISMATCH` |
| Existing batch rows | 0 | `PARTIAL_PRIOR_BATCH_STATE` |
| Existing foreign legacy ids | None | `REMOTE_STATE_LEGACY_ID_UNEXPECTED` |
| Prior receipt | Must be absent | `PRIOR_RECEIPT_NOT_ALLOWED` |
| Run kind | `RUN1` | `RUN_KIND_INVALID` |
| Authorization | `OWNER_EXPLICIT_IMPORT_AUTHORIZATION`, scope `PRINCIPAL500_CHAT_MESSAGES_ONLY`, matching target and batch | `PRODUCTION_AUTHORIZATION_*` |
| Dependencies | All five certificates `CERTIFIED`, matching target, not expired | `PRODUCTION_DEPENDENCY_*` |
| Precheck | All checks PASS, `writes: 0` | `PRECHECK_ABORT` |

### 2.2 RUN1 write expectations

| Measure | Expected |
|---|---|
| `applied.run_kind` | `RUN1` |
| `applied.execution_mode` | `FIRST_AUTHORIZED_RUN` |
| `applied.rows_total` | 500 |
| `applied.inserts` | **500** |
| `applied.updates` | **0** |
| `applied.replies_resolved` | **33** |
| `applied.ledger_rows` | **500** |
| `applied.authors_null + authors_mapped` | 500 |
| Deletes | 0 |
| DDL | 0 |
| RPC | 0 |
| OPIN writes | 0 |
| Profile writes | 0 |
| Room writes | 0 |

**Accounting note:** `applied.updates = 0` counts updates to the 500 batch
message rows, because RUN1 inserts them. RUN1 still issues exactly **33 PATCH
requests** to resolve `reply_to_id` after the inserts, and they are reported as
`replies_resolved = 33`. Do not read `updates: 0` as “no PATCH at all”.

### 2.3 RUN1 verifier expectation

The post-import verifier must return `FINAL_VERDICT = PASS` with 31/31 checks.
The exact checks are in section 4.

### 2.4 RUN1 receipt expectation

The executor writes one receipt with `flag: "wx"` (it refuses to overwrite an
existing file). Required values:

```text
run_kind                    = RUN1
execution_mode              = FIRST_AUTHORIZED_RUN
source_dataset              = principal500
import_batch_id             = the one authorized batch
target_ref                  = uvggszuvxdrdbaaedqyr
target_environment          = PRODUCTION
qa_contacted                = false
production_contacted        = true
result                      = PASS
applied.inserts             = 500
applied.updates             = 0
applied.replies_resolved    = 33
applied.ledger_rows         = 500
post_verdict                = PASS
write_tables                = messages, import_ledger
```

The receipt also contains `source_hashes`, `dependency_file_sha256`,
`authorization_file_sha256`, `prior_receipt_sha256` (null), timestamps,
`pre_snapshot`, `post_checks`, `network_calls`, and `writes`.

A RUN1 receipt with `result != PASS` is not a valid precursor for RUN2
(`PRIOR_RECEIPT_NOT_PASS`).

## 3. RUN2: one authorized idempotency rerun

### 3.1 RUN2 entry conditions

| Condition | Exact requirement | Abort if not met |
|---|---|---|
| Remote state | Exactly `AUTHORIZED_IDEMPOTENCY_RERUN` | `RUN_KIND_STATE_MISMATCH` |
| Existing rows | All 500 expected legacy ids present | `PARTIAL_PRIOR_BATCH_STATE` |
| Existing rows | Same batch, same room, unique | `LEGACY_ID_BOUND_TO_OTHER_BATCH`, `REMOTE_DUPLICATE_LEGACY_ID` |
| Unexpected ids | None | `REMOTE_STATE_LEGACY_ID_UNEXPECTED` |
| Prior receipt | Required | `RUN2_REQUIRES_PRIOR_RECEIPT` / `PRIOR_RECEIPT_REQUIRED` |
| Prior receipt kind | `RUN1` | `PRIOR_RECEIPT_INVALID` |
| Prior receipt result | `PASS` | `PRIOR_RECEIPT_NOT_PASS` |
| Prior receipt target | `uvggszuvxdrdbaaedqyr` | `PRIOR_RECEIPT_TARGET_MISMATCH` |
| Prior receipt batch | Same batch | `PRIOR_RECEIPT_BATCH_MISMATCH` |
| Prior receipt inserts | 500 | `PRIOR_RECEIPT_APPLIED_MISMATCH` |
| Prior receipt updates | 0 | `PRIOR_RECEIPT_APPLIED_MISMATCH` |
| Prior receipt hashes | Four frozen hashes match | `PRIOR_RECEIPT_HASH_MISMATCH` |
| Prior receipt kind RUN2 | Forbidden | `THIRD_RUN_FORBIDDEN` |

### 3.2 RUN2 write expectations

| Measure | Expected |
|---|---|
| `applied.run_kind` | `RUN2` |
| `applied.execution_mode` | `AUTHORIZED_IDEMPOTENCY_RERUN` |
| `applied.rows_total` | 500 |
| `applied.inserts` | **0** |
| `applied.updates` | **500** |
| `applied.replies_resolved` | **33** |
| `applied.ledger_rows` | **500** |
| Ledger result | Same 500 rows updated, not 1,000 |
| Deletes | 0 |
| DDL | 0 |
| RPC | 0 |
| Third run | 0 |

RUN2 issues 500 batch-row PATCHes plus 33 reply PATCHes; the 33 are counted in
`replies_resolved`, not added again to `updates`.

### 3.3 RUN2 verifier expectation

The post-import verifier must return `FINAL_VERDICT = PASS` with 31/31 checks.
The final state must be identical in counts to RUN1, with the same 500 ids,
same 33 reply edges, and the same 500 ledger rows.

### 3.4 RUN2 receipt expectation

```text
run_kind                    = RUN2
execution_mode              = AUTHORIZED_IDEMPOTENCY_RERUN
prior_receipt_sha256        = SHA-256 of the RUN1 receipt
result                      = PASS
applied.inserts             = 0
applied.updates             = 500
applied.replies_resolved    = 33
applied.ledger_rows         = 500
post_verdict                = PASS
```

### 3.5 Stop after RUN2

```text
THIRD_RUN_FORBIDDEN
```

No third run, no alternate batch id, no “repair run”. A RUN2 failure is a hard
stop for manual review. It is not a reason to run again.

## 4. The 31 verifier checks

| # | Check | Expected |
|---:|---|---|
| 1 | `BATCH_ROWS` | 500 |
| 2 | `PRINCIPAL_ROWS` | 500 |
| 3 | `ROOM_ALL_PRINCIPAL` | rows = principal rows |
| 4 | `LEGACY_IDS_UNIQUE` | 500 distinct, 0 null |
| 5 | `DUPLICATES` | 0 |
| 6 | `LEGACY_SOURCE_MATCH` | 0 wrong |
| 7 | `IMPORTED_AT_NON_NULL` | 0 null |
| 8 | `CREATED_AT_NON_NULL` | 0 null |
| 9 | `TIMESTAMPS_PRESERVED` | 0 changed |
| 10 | `HISTORICAL_AUTHOR_PRESENT` | 0 null |
| 11 | `HISTORICAL_AUTHOR_LEGACY_UNOWNED` | 0 not unowned |
| 12 | `AUTHOR_IDS_AUTHORIZED` | 0 unauthorized |
| 13 | `FABRICATED_UUIDS` | 0 |
| 14 | `CLIENT_ID_NON_NULL` | 0 |
| 15 | `EDITED_AT_NON_NULL` | 0 |
| 16 | `REPLIES_RESOLVED` | 33 |
| 17 | `SELF_REPLIES` | 0 |
| 18 | `REPLIES_OUTSIDE_BATCH` | 0 |
| 19 | `UNRELATED_MESSAGES_CHANGED` | post count = pre count; `MISSING_PRE` fails |
| 20 | `OTHER_ROOMS_CHANGED` | 0 |
| 21 | `PREEXISTING_PRINCIPAL_CHANGED` | 0 |
| 22 | `PROFILES_CHANGED` | post = pre; `MISSING_PRE` fails |
| 23 | `PROFILE_IDS_CHANGED` | 0; `MISSING_FINGERPRINT` fails |
| 24 | `OPIN_ROWS_IMPORTED` | 0 |
| 25 | `OPIN_TOTAL_CHANGED` | post = pre; `MISSING_PRE` fails |
| 26 | `LEDGER_ROWS` | 500 |
| 27 | `LEDGER_IDS_UNIQUE` | distinct = rows |
| 28 | `LEDGER_HASHES_VALID` | valid = rows |
| 29 | `LEDGER_BATCH_MATCH` | 0 mismatch |
| 30 | `PRE_SNAPSHOT_ZERO_STATE_ASSUMED` | `false` |
| 31 | `PRE_SNAPSHOT_BATCH_MATCH` | pre batch = authorized batch |

`FINAL_VERDICT` is `PASS` only when `failed.length === 0`.

## 5. Exact expectation summary

```text
RUN1 = 500 inserts / 0 batch-row updates / 33 reply PATCHes / 500 ledger rows / verifier 31/31
RUN2 = 0 inserts / 500 batch-row updates / 33 reply PATCHes / 500 ledger rows / verifier 31/31
FINAL STATE = 500 message rows, 33 resolved replies, 500 ledger rows, 0 duplicates
THIRD RUN = FORBIDDEN
```
