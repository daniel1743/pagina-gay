# BATCH_ROW_AUDIT

**Batch:** `principal500-qa-retry-r1-20261103-1210`
**Source:** `REMOTE_AUDIT.json` (read-only), `RUN1_RECEIPT.json`, RUN 1 plan
**Target:** `lbabocnkvdxjuddbaarn` (QA)

---

## 1 · Row shape after RUN 2

```text
BATCH_ROWS               = 500
DISTINCT_LEGACY_IDS      = 500
DUPLICATES               = 0
ROOMS                    = [principal]
LEGACY_SOURCE_VALUES     = [firebase]
AUTHOR_NON_NULL          = 0
CLIENT_ID_NON_NULL       = 0
EDITED_AT_NON_NULL       = 0
DISTINCT_CREATED_AT      = 500
```

## 2 · Timestamps

| Field | Plan RUN 1 | QA after import | Match |
|---|---|---|---|
| `min_created_at` | `2026-10-15T13:14:42.548Z` | `2026-10-15T13:14:42.548+00:00` | YES |
| `max_created_at` | `2026-11-02T18:01:19.220Z` | `2026-11-02T18:01:19.22+00:00` | YES |
| distinct values | 500 strictly increasing | 500 | YES |

The executor's receipt records `TIMESTAMPS_PRESERVED = true` and
`ORDER_PRESERVED = true` (exact comparison by ID against the RUN 1 plan).

## 3 · Identity and author policy

```text
author_id                 = NULL on all 500 rows
historical_author         = present on all 500 rows
identity_status           = LEGACY_UNOWNED on all 500 rows
profiles created          = 0
auth users created        = 0
fabricated UUIDs          = 0
```

No profile, auth user or UUID was created by this gate.

## 4 · Ledger

```text
LEDGER_ROWS               = 500
LEDGER_DISTINCT_LEGACY    = 500
LEDGER_VALID_HASHES       = 500
LEDGER_TOTAL_QA           = 500
```

The ledger contains only this batch; `import_ledger` was 0 before RUN 1.

## 5 · Row-count history

| State | messages total | batch rows | principal rows |
|---|---:|---:|---:|
| PRE | 0 | 0 | 0 |
| After RUN 1 | 500 | 500 | 500 |
| After RUN 2 | 500 | 500 | 500 |

```text
BATCH_ROW_AUDIT = PASS
```
