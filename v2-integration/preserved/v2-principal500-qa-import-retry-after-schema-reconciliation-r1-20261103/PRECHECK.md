# PRECHECK

**Gate:** `V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1`
**Mode:** read-only remote precheck (GET/HEAD only)
**Captured at:** 2026-11-03T15:08:21Z
**Evidence:** `PRECHECK_REMOTE_OUTPUT.json`, `PRE_SNAPSHOT.json`, `COLUMN_PROBES.json`

---

## 1 · Gate table

```text
TARGET_REF                  = lbabocnkvdxjuddbaarn
TARGET_IS_PRODUCTION        = NO
FOUNDATION_CERTIFIED        = YES  (REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN)
MESSAGES_SCHEMA_RECONCILED  = YES

client_id                   = PRESENT
edited_at                   = PRESENT
is_historical               = ABSENT_AS_REQUIRED  (HTTP 400 / 42703)

messages_total              = 0
principal_messages          = 0
profiles                    = 36
opin_posts                  = 0
opin_comments               = 0
import_ledger               = 0

executor hash               = MATCH  8c2773a6220d3349c88a75ea58359be7907d8d8e1a58fb702490a6dea6d8ec3f
adapter hash                = MATCH  f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d
corpus hash                 = MATCH  1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368
plan hash                   = MATCH  8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2
OPIN empty input hash       = MATCH  37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570

SOURCE_ROWS                 = 500
OPIN_ROWS                   = 0
REPLIES                     = 33
```

## 2 · Precheck checks

| Check | Result |
|---|---|
| `TARGET_IS_QA` | PASS |
| `PRODUCTION_REF_REJECTED` | PASS |
| `PLAN_ROWS_500` | PASS |
| `PLAN_REPLIES_33` | PASS |
| `BATCH_PREEXISTING_ROWS_ZERO` | PASS |
| `LEGACY_IDS_PREEXISTING_ZERO` | PASS |
| `LEGACY_ID_SAME_BATCH_ZERO` | PASS |
| `LEGACY_ID_OTHER_BATCH_ZERO` | PASS |
| `LEGACY_ID_OTHER_ROOM_ZERO` | PASS |
| `REMOTE_DUPLICATE_LEGACY_ZERO` | PASS |
| `OPIN_BATCH_ZERO` | PASS |
| `REQUIRED_COLUMNS_PRESENT` | PASS |
| `ZERO_WRITE_METHODS` | PASS |
| `NO_NON_READ_METHODS` | PASS |

```text
HTTP GET  = 24
HTTP HEAD = 11
writes    = 0
verdict   = PASS
```

## 3 · Column probes

| Column | Probe | Classification |
|---|---|---|
| `client_id` | HTTP 200 | PRESENT |
| `edited_at` | HTTP 200 | PRESENT |
| `is_historical` | HTTP 400 | ABSENT_AS_REQUIRED |

`is_historical` is absent by design. The reconciled verifier does not use it.

## 4 · PRE snapshot values used by the verifier

```text
messages_total                = 0
excluding_batch_room_counts   = {}
profiles                      = 36
opin_posts / opin_comments    = 0 / 0
import_ledger                 = 0
```

These values are embedded in `QA_POST_IMPORT_VERIFIER_R2_RECONCILED.sql` and in
`remote_verifier_postgrest.mjs` via `PRE_SNAPSHOT.json`.

```text
PRECHECK = PASS
```
