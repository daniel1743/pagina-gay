# PRECHECK — V2_PRINCIPAL500_QA_IMPORT_EXECUTION_R1

Read-only remote precheck against QA `lbabocnkvdxjuddbaarn`.
**Verdict: FAIL** — schema incompatibility, named in §4.

No POST, PATCH, PUT or DELETE was issued. Only GET and HEAD.

---

## 1 · Identity and target

```text
TARGET_REF                  = lbabocnkvdxjuddbaarn
SUPABASE_URL                = https://lbabocnkvdxjuddbaarn.supabase.co
SERVICE_ROLE_JWT_REF        = lbabocnkvdxjuddbaarn
SERVICE_ROLE_JWT_ROLE       = service_role
PRODUCTION_REF              = uvggszuvxdrdbaaedqyr  (not used)
PRODUCTION_CONTACTED        = NO
```

The environment source was the QA-only local file `.env.qa-temp.local`.
No credential value is printed or stored in this package.

---

## 2 · Frozen artifact hashes

```text
executor  8c2773a6220d3349c88a75ea58359be7907d8d8e1a58fb702490a6dea6d8ec3f  MATCH
adapter   f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d  MATCH
chat      1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368  MATCH
OPIN      37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570  MATCH (exactly `[]\n`)
plan      8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2  MATCH
```

The frozen executor package `SHA256SUMS.txt` was verified: 15/15 OK.
The MORADO closure package `SHA256SUMS.txt` was verified: 10/10 OK.

Foundation certificate derived from
`preserved/v2-qa-chat-opin-foundation-remote-repair-r1-20261103/STATUS.json`
(SHA-256 `7bf737c9a8b0be9271822e6c29e43c4bb7bc1671604ce982499e7ec42b234637`):

```text
status                  = REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN
project_ref             = lbabocnkvdxjuddbaarn
verifier_result         = PASS  (38 pass / 0 fail)
fixtures_remaining      = 0
ledger_receipts_remaining = 0
certified_at            = 2026-11-03T14:18:35Z
```

---

## 3 · Plan and remote state

Plan (local, frozen):

```text
operations        = 500
quarantine        = 0
duplicates        = 0
replies           = 33
authors_null      = 500
authors_mapped    = 0
OPIN posts        = 0
OPIN comments     = 0
```

Remote state before import:

```text
rooms                         = 7 (principal + 6 QA rooms)
messages_total                = 0
messages in principal         = 0
batch rows existing           = 0
legacy ids already present    = 0
legacy ids bound other batch  = 0
legacy ids in other room      = 0
duplicate remote legacy rows  = 0
profiles                      = 36
import_ledger total           = 0
import_ledger batch           = 0
OPIN posts (batch/total)      = 0 / 0
OPIN comments (batch/total)   = 0 / 0
```

Collision guard: clean. The expected RUN 1 state is an empty `messages`
table, so the import would have produced 500 fresh inserts if the schema
allowed it.

---

## 4 · Schema probe — the failure

`HEAD /messages?select=<column>&limit=1` (read-only) and the PostgREST
OpenAPI description agree.

| Column | Probe | Result |
|---|---|---|
| `author_id` | PRESENT | ok |
| `content` | PRESENT | ok |
| `created_at` | PRESENT | ok |
| `historical_author` | PRESENT | ok |
| `import_batch` | PRESENT | ok |
| `imported_at` | PRESENT | ok |
| `legacy_message_id` | PRESENT | ok |
| `legacy_source` | PRESENT | ok |
| `message_type` | PRESENT | ok |
| `reply_to_id` | PRESENT | ok |
| `room_id` | PRESENT | ok |
| **`client_id`** | **HTTP_400** | **ABSENT** |
| **`is_historical`** | **HTTP_400** | **ABSENT** |

Full `messages` column list from OpenAPI:

```text
author_id, content, created_at, deleted_at, historical_author, id,
import_batch, imported_at, legacy_message_id, legacy_source,
media_bucket, media_mime, media_path, media_size, message_type,
reply_to_id, room_id
```

---

## 5 · Checks

```json
{
  "TARGET_IS_QA": true,
  "PRODUCTION_REF_REJECTED": true,
  "PLAN_ROWS_500": true,
  "PLAN_REPLIES_33": true,
  "BATCH_PREEXISTING_ROWS_ZERO": true,
  "LEGACY_IDS_PREEXISTING_ZERO": true,
  "LEGACY_ID_SAME_BATCH_ZERO": true,
  "LEGACY_ID_OTHER_BATCH_ZERO": true,
  "LEGACY_ID_OTHER_ROOM_ZERO": true,
  "REMOTE_DUPLICATE_LEGACY_ZERO": true,
  "OPIN_BATCH_ZERO": true,
  "REQUIRED_COLUMNS_PRESENT": false,
  "ZERO_WRITE_METHODS": true,
  "NO_NON_READ_METHODS": true
}
```

```text
HTTP GET calls   = 24
HTTP HEAD probes = 11
HTTP writes      = 0
```

Machine-readable detail: `PRECHECK_REMOTE_OUTPUT.json`,
`PRE_SNAPSHOT.json`.

---

## 6 · Decision

```text
PRECHECK_VERDICT   = FAIL
STOP_BEFORE_NETWORK= YES  (before any write)
RUN1_EXECUTED      = NO
QA_CHANGED_BY_CIAN = NO
```

No repair was attempted. The executor, adapter, corpus, plan and R2 runbook
remain frozen.
