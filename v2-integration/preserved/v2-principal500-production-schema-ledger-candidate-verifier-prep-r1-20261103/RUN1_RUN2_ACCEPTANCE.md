# RUN1 / RUN2 ACCEPTANCE

**Source of truth:** frozen
`v2-principal500-production-import-preparation-r1-20261103/` and
`v2-principal500-production-cutover-sequence-runbook-r1-20261103/`.
No expectation is restated from memory beyond those artifacts.

---

## 1. Shared contract

```text
target_ref     = uvggszuvxdrdbaaedqyr
room           = principal
legacy_source  = firebase
source_project = chactivo-legacy
rows           = 500
importable     = 500
replies        = 33
duplicates     = 0
quarantine     = 0
batch          = ^principal500-prod-r1-\d{8}-\d{4}$
write tables   = messages, import_ledger
verbs          = POST, PATCH
third run      = forbidden
```

Frozen source hashes (from `RUN1_RUN2_EXPECTATIONS.md`):

```text
adapter_sha256      f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d
chat_sha256         1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368
opin_sha256         37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570
runner_plan_sha256  8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2
```

A prior receipt with a different hash is `PRIOR_RECEIPT_HASH_MISMATCH`.

## 2. RUN1

Entry:

| Condition | Required |
|---|---|
| classification | `FIRST_AUTHORIZED_RUN` |
| prior receipt | absent (`PRIOR_RECEIPT_NOT_ALLOWED`) |
| dependencies | all five certified, same target, not expired |
| Owner authorization | scope `PRINCIPAL500_CHAT_MESSAGES_ONLY`, matching batch |
| precheck | PASS, `writes: 0` |

Writes:

| Measure | Expected |
|---|---:|
| inserts | **500** |
| batch-row updates | **0** |
| reply PATCH requests | **33** |
| replies resolved | **33** |
| ledger rows | **500** |
| deletes / DDL / RPC | 0 |
| OPIN writes | 0 |
| profile writes | 0 |
| room writes | 0 |

`updates: 0` counts updates to the 500 batch message rows. RUN1 still issues
exactly 33 reply PATCHes; they are reported as `replies_resolved: 33`.

Receipt: `run_kind=RUN1`, `execution_mode=FIRST_AUTHORIZED_RUN`,
`result=PASS`, `post_verdict=PASS`, `prior_receipt_sha256=null`.

## 3. RUN2

Entry:

| Condition | Required |
|---|---|
| classification | `AUTHORIZED_IDEMPOTENCY_RERUN` |
| prior receipt | present, `RUN1`, `PASS`, same target and batch |
| prior applied | inserts 500, updates 0 |
| prior hashes | four frozen hashes match |
| prior kind | never `RUN2` (`THIRD_RUN_FORBIDDEN`) |

Writes:

| Measure | Expected |
|---|---:|
| inserts | **0** |
| batch-row updates | **500** |
| reply PATCH requests | **33** |
| replies resolved | **33** |
| ledger rows | **500** (same rows updated, not 1,000) |
| deletes / DDL / RPC | 0 |
| third run | forbidden |

Receipt: `run_kind=RUN2`, `execution_mode=AUTHORIZED_IDEMPOTENCY_RERUN`,
`result=PASS`, `post_verdict=PASS`, `prior_receipt_sha256` = RUN1 receipt hash.

## 4. Verifier expectation

Both runs: `FINAL_VERDICT = PASS` only with **31/31** checks. The frozen
checks are:

| Group | Checks |
|---|---|
| rows / identity | 1 `BATCH_ROWS`, 2 `PRINCIPAL_ROWS`, 3 `ROOM_ALL_PRINCIPAL`, 4 `LEGACY_IDS_UNIQUE`, 5 `DUPLICATES` |
| provenance | 6 `LEGACY_SOURCE_MATCH`, 7 `IMPORTED_AT_NON_NULL`, 8 `CREATED_AT_NON_NULL`, 9 `TIMESTAMPS_PRESERVED`, 10 `HISTORICAL_AUTHOR_PRESENT`, 11 `HISTORICAL_AUTHOR_LEGACY_UNOWNED` |
| authors | 12 `AUTHOR_IDS_AUTHORIZED`, 13 `FABRICATED_UUIDS` |
| defaults | 14 `CLIENT_ID_NON_NULL`, 15 `EDITED_AT_NON_NULL` |
| replies | 16 `REPLIES_RESOLVED`, 17 `SELF_REPLIES`, 18 `REPLIES_OUTSIDE_BATCH` |
| isolation | 19 `UNRELATED_MESSAGES_CHANGED`, 20 `OTHER_ROOMS_CHANGED`, 21 `PREEXISTING_PRINCIPAL_CHANGED` |
| users | 22 `PROFILES_CHANGED`, 23 `PROFILE_IDS_CHANGED` |
| OPIN | 24 `OPIN_ROWS_IMPORTED`, 25 `OPIN_TOTAL_CHANGED` |
| ledger | 26 `LEDGER_ROWS`, 27 `LEDGER_IDS_UNIQUE`, 28 `LEDGER_HASHES_VALID`, 29 `LEDGER_BATCH_MATCH` |
| snapshot | 30 `PRE_SNAPSHOT_ZERO_STATE_ASSUMED`, 31 `PRE_SNAPSHOT_BATCH_MATCH` |

## 5. Acceptance summary

```text
RUN1 = 500 inserts / 0 batch-row updates / 33 reply PATCHes / 500 ledger rows / 31/31
RUN2 = 0 inserts / 500 batch-row updates / 33 reply PATCHes / 500 ledger rows / 31/31
FINAL = 500 messages, 33 resolved replies, 500 ledger rows, 0 duplicates
FAKE_USERS = 0
PRINCIPAL_ISOLATION = PRESERVED
OPIN = UNCHANGED
THIRD_RUN = FORBIDDEN
```

## 6. Relation to this verifier

The static/catalog verifier in this package checks the **pre-import substrate**
(columns, types, nullability, ledger, keys, grants, exposure). It does not run
RUN1/RUN2. Runtime acceptance belongs to the frozen executor and verifier above.
A schema/ledger PASS is necessary but never an authorization to import.
