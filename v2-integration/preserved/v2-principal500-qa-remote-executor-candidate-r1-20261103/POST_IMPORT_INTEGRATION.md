# POST_IMPORT_INTEGRATION

**Status:** described, **not executed**.
**IMPORT_EXECUTED = NO**
**QA_CHANGED = NO**

This document describes what the candidate will do only after a separate
authorization gate. It is not an execution instruction today.

---

## 1 · Preconditions before `--execute` is allowed

All must be true:

```text
[ ] MORADO report REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN exists
[ ] certificate status/project/verifier/fixtures/ledger/timestamp all pass
[ ] owner explicitly authorizes the Principal500 import
[ ] executor candidate approved in a separate execution gate
[ ] adapter SHA        = f536bf9c…918d
[ ] chat input SHA     = 1ef47991…2368
[ ] OPIN input SHA     = 37517e5f…b570 and content exactly []\n
[ ] RUN 1 plan SHA     = 8a8a3845…5aa2
[ ] batch id defined and unique
[ ] PRE snapshot window and rollback owner assigned
```

Today the first item is false, so `--execute` must not be invoked.

---

## 2 · Execute sequence (future)

```text
1. parse args; require --execute and --confirm-batch == --batch-id
2. assert environment and target QA ref
3. assert foundation certificate
4. verify adapter / chat / OPIN / plan hashes
5. validate the RUN 1 plan
6. load optional authoritative author map
7. create PostgREST transport (only now)
8. capture PRE snapshot:
     - messages count per room
     - per-room fingerprints excluding this batch
     - profiles count
     - import_ledger count
     - OPIN counts (batch and totals)
9. build the 500-row batch
10. apply:
     - select existing rows by legacy id
     - insert missing rows
     - update rows already bound to this batch
     - re-select and require 500 UUIDs
     - resolve 33 replies inside the batch
     - upsert 500 ledger rows
11. capture POST snapshot and verify
12. write the local receipt
13. exit 0 only if post-import verdict is PASS
```

Exit code `3` means the post-import verdict failed; the operator must follow
`ROLLBACK_CLEANUP_PLAN.md` from R2.

---

## 3 · Post-import verification

`verifyPostImport()` returns:

```json
{ "checks": { ... }, "verdict": "PASS" | "FAIL" }
```

Required checks:

| Check | Required |
|---|---|
| `PRINCIPAL_IMPORTED_ROWS` | 500 |
| `LEGACY_IDS_UNIQUE` | true |
| `DUPLICATES` | 0 |
| `ORDER_PRESERVED` | true |
| `TIMESTAMPS_PRESERVED` | true |
| `REPLIES_RESOLVED` | 33 |
| `ROOM` | `principal` |
| `FAKE_ACCOUNTS_CREATED` | 0 |
| `FABRICATED_UUIDS` | 0 |
| `OTHER_ROOMS_CHANGED` | false |
| `OPIN_IMPORTED` | 0 |
| `LEDGER_ROWS` | 500 |
| `LEDGER_IDS_UNIQUE` | true |
| `LEDGER_HASHES_VALID` | true |
| `PREEXISTING_PRINCIPAL_CHANGED` | false |
| `SELF_REPLIES` | 0 |
| `REPLIES_OUTSIDE_BATCH` | 0 |

`REPLIES_OUTSIDE_BATCH` compares `reply_to_id` (remote UUID) with the set of
remote row `id` values. It does not compare against legacy IDs (audit fix D01).

`PREEXISTING_PRINCIPAL_CHANGED` uses `excluding_batch_room_counts` from the PRE
snapshot, so a second run compares preexisting rows with preexisting rows
instead of counting the existing batch against itself (audit fix D05). Without
that field the candidate would fail a correct idempotent RUN 2.

`FAKE_ACCOUNTS_CREATED` also checks that the `profiles` count did not change
from the PRE snapshot. The executor never writes `profiles`.

---

## 4 · Receipt

The receipt is local and contains only metadata and hashes:

```text
executor version
source_dataset = principal500
import_batch_id
target_ref
source hashes (adapter, chat, OPIN, plan, author map)
started_at / finished_at
result verdict
applied counters (rows, inserts, updates, replies, ledger)
post_checks
network_calls
```

It does not contain message content, display names or credentials.

---

## 5 · Rollback posture

If any check fails:

```text
STOP
do not re-run blindly
follow preserved/v2-principal500-qa-import-final-runbook-r2-20261103/ROLLBACK_CLEANUP_PLAN.md
scope: only import_batch = <batch>
```

No rollback is executed by this gate.

---

## 6 · Current conclusion

```text
POST_IMPORT_INTEGRATION_READY = YES (described)
IMPORT_EXECUTED               = NO
QA_CHANGED                    = NO
PRODUCTION_CHANGED            = NO
NEXT_EXACT_ACTION             = WAIT_FOR_MORADO_FOUNDATION_CERTIFICATION
```
