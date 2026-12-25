# V2_PRINCIPAL500_QA_IMPORT_EXECUTION_R1

**Gate:** `V2_PRINCIPAL500_QA_IMPORT_EXECUTION_R1`
**Date:** 2026-11-03
**Target:** `lbabocnkvdxjuddbaarn` (QA only)
**Production:** `uvggszuvxdrdbaaedqyr` — not contacted
**Verdict:** `PARTIAL / NAMED_PRINCIPAL500_QA_IMPORT_FAILURES`
**Blocked by:** `QA_MESSAGES_SCHEMA_MISSING_CLIENT_ID`

The authorized import was **not executed**. The mandatory remote precheck
found that the QA `messages` table does not have the `client_id` column that
the frozen executor includes in every insert row. Executing RUN 1 would have
been rejected by PostgREST with `PGRST204` (unknown column) on the first batch
write. Per the gate instructions, the precheck failure is a hard STOP; no
on-the-fly repair was attempted.

```text
PRECHECK                = FAIL
RUN1_EXECUTED           = NO
RUN2_EXECUTED           = NO
QA_CHANGED_BY_CIAN      = NO
PRODUCTION_READ         = NO_REQUIRED
PRODUCTION_CHANGED      = NO
SQL_EXECUTED            = NO
IMPORT_EXECUTED         = NO
REMOTE_WRITES           = 0
HTTP_WRITE_METHODS      = 0
DEPLOY                  = NO
PUSH                    = NO
```

---

## 1 · What passed

```text
TARGET_IS_QA                     = PASS
PRODUCTION_REF_REJECTED          = PASS
FOUNDATION_CERTIFIED             = PASS  (REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN)
ADAPTER_HASH_MATCH               = PASS  (f536bf9c…918d)
CHAT_INPUT_HASH_MATCH            = PASS  (1ef47991…2368)
OPIN_INPUT_HASH_MATCH            = PASS  (37517e5f…b570, exactly []\n)
PLAN_HASH_MATCH                  = PASS  (8a8a3845…5aa2)
PLAN_ROWS                        = 500
PLAN_REPLIES                     = 33
PLAN_QUARANTINE                  = 0
PLAN_DUPLICATES                  = 0
PLAN_AUTHORS_NULL                = 500
PLAN_AUTHORS_MAPPED              = 0
BATCH_PREEXISTING_ROWS           = 0
LEGACY_ID_COLLISIONS             = 0
OPIN_BATCH_ROWS                  = 0
```

Dry run (local, no network) passed all guards:

```text
preflight.target_ref_valid       = PASS
preflight.production_ref_rejected= PASS
preflight.foundation_certified   = PASS
preflight.adapter_hash_match     = PASS
preflight.input_hash_match       = PASS
preflight.plan_hash_match        = PASS
transport_created                = 0
network_calls                    = 0
```

---

## 2 · What failed (named)

### F1 · `EXECUTOR_INSERT_COLUMN_MISSING: client_id`

QA `messages` columns, read from PostgREST's OpenAPI description (read-only):

```text
author_id, content, created_at, deleted_at, historical_author, id,
import_batch, imported_at, legacy_message_id, legacy_source,
media_bucket, media_mime, media_path, media_size, message_type,
reply_to_id, room_id
```

`client_id` is **absent**. A direct `HEAD /messages?select=client_id&limit=1`
returned HTTP 400.

The frozen executor builds every row with:

```js
client_id: op.client_id ?? null
```

(`principal500-qa-import-executor.mjs`, `buildBatch`), and `insertMessages()`
posts the row objects unchanged. PostgREST validates every JSON key against the
table schema and rejects an unknown column with `PGRST204`. The plan carries
`client_id = null` on all 500 rows, but the key itself is still sent and would
still be rejected.

### F2 · `R2_VERIFIER_COLUMN_MISSING: is_historical`

QA `messages` has no `is_historical` column either (HTTP 400 and absent from
OpenAPI). `QA_POST_IMPORT_VERIFIER.md` §1 reads:

```sql
count(*) filter (where is_historical is distinct from true) as not_historical
from public.messages
```

That verifier cannot run against the current QA schema as written. The frozen
executor does not write `is_historical`, and its own post-import verifier does
not check it, so this is a second, independent contract divergence.

### F3 · `QA_MESSAGES_SCHEMA_DRIFT`

The repository migration
`supabase/migrations/202608270002_chat_private_moderation.sql` defines
`messages.client_id` (and `edited_at`) for the application schema. The QA
`messages` table is missing `client_id`, `edited_at` and `is_historical`.
The QA foundation was certified for the legacy-import columns it was asked to
add (`legacy_source`, `legacy_message_id`, `historical_author`, `reply_to_id`,
`import_batch`, `imported_at`), but it was not reconciled with the full
application `messages` schema.

---

## 3 · Why RUN 1 was not attempted

The gate instruction is explicit: any precheck failure stops the run and there
is no on-the-fly repair. An attempt to execute RUN 1 would have produced a
remote write request that is already known to fail, and — depending on how the
batch was chunked — could have left a partially applied state. It was not
attempted.

```text
RUN1_EXECUTION_OUTPUT       = NOT_EXECUTED
RUN1_IMPORT_RESULT          = NOT_EXECUTED
RUN1_POST_IMPORT_VERIFIER   = NOT_EXECUTED
RUN2_EXECUTION_OUTPUT       = NOT_EXECUTED
RUN2_IDEMPOTENCY_RESULT     = NOT_EXECUTED
RUN2_POST_IMPORT_VERIFIER   = NOT_EXECUTED
PARTIAL_IMPORT_STATE        = NO
```

No rollback is needed: no message, ledger, profile, OPIN or auth row was
written by this gate.

---

## 4 · Evidence inventory

| File | Purpose |
|---|---|
| `README.md` | This document |
| `PRECHECK.md` | Remote precheck, full result mapping |
| `FOUNDATION_CERTIFICATE.json` | Certificate derived from MORADO's closure |
| `FOUNDATION_CERTIFICATE_DERIVATION.md` | Field-by-field derivation |
| `PRECHECK_REMOTE.mjs` | Read-only precheck tool (GET/HEAD only) |
| `PRECHECK_REMOTE_OUTPUT.json` | Precheck output |
| `PRECHECK_REMOTE_STDERR.txt` | Precheck stderr (empty) |
| `PRE_SNAPSHOT.json` | Read-only PRE snapshot |
| `DRY_RUN_OUTPUT.json` | Local dry run with real guards |
| `DRY_RUN_STDERR.txt` | Dry-run stderr (empty) |
| `RUN1_EXECUTION_OUTPUT.txt` | Not executed — reason |
| `RUN1_IMPORT_RESULT.md` | Not executed — reason |
| `RUN1_POST_IMPORT_VERIFIER.md` | Not executed — reason |
| `RUN2_EXECUTION_OUTPUT.txt` | Not executed — reason |
| `RUN2_IDEMPOTENCY_RESULT.md` | Not executed — reason |
| `RUN2_POST_IMPORT_VERIFIER.md` | Not executed — reason |
| `BATCH_ROW_AUDIT.md` | Plan/batch shape audit and F1 |
| `REPLY_FK_AUDIT.md` | 33 replies, plan-side only |
| `AUTHOR_POLICY_AUDIT.md` | 500 null authors, 0 mapped |
| `WRITE_BOUNDARY_AUDIT.md` | Read-only methods only |
| `UNRELATED_DATA_AUDIT.md` | PRE snapshot, no changes |
| `STATUS.json` | Machine-readable status |
| `SHA256SUMS.txt` | Checksums of this package |

---

## 5 · Required next action

The schema gap must be resolved by the Owner / MORADO, not by CIAN and not by
editing the frozen executor:

1. Decide whether QA `messages` should receive `client_id` (parity with
   `202608270002_chat_private_moderation.sql`). If yes, a separate MORADO
   foundation repair gate must add it and re-certify.
2. Decide the `is_historical` contract for `messages`: either add the column,
   or correct `QA_POST_IMPORT_VERIFIER.md` so it does not reference it.
3. Re-run `V2_PRINCIPAL500_QA_IMPORT_EXECUTION_R1` against the repaired,
   re-certified foundation.

The frozen executor, adapter, corpus, plan and R2 runbook were not modified.

**STOP. No Production promotion. Production remains `ABSOLUTELY_FORBIDDEN`.**
