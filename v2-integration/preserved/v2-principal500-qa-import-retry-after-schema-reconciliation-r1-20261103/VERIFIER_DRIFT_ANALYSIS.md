# VERIFIER_DRIFT_ANALYSIS

**Gate:** `V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1`
**Drift:** `R2_VERIFIER_CONTRACT_DRIFT`
**Owner of the correction:** CIAN / AGENTE 1
**Scope:** this document and the successor verifier only. The R2 runbook package
was not modified.

---

## 1 · What was wrong

`V2_PRINCIPAL500_QA_IMPORT_FINAL_RUNBOOK_R2` §1 (`QA_POST_IMPORT_VERIFIER.md:69`)
contained:

```sql
count(*) filter (where is_historical is distinct from true) as not_historical
from public.messages
```

`messages.is_historical` is **not** part of the canonical `messages` contract.
MORADO classified this as `R2_VERIFIER_CONTRACT_DRIFT` and proved:

| Claim | Evidence |
|---|---|
| Not in any `messages` migration | `supabase/migrations/*.sql` |
| Not written by the frozen executor | `buildBatch()` writes `historical_author`, `legacy_source`, `legacy_message_id` |
| Not used by the application | `grep is_historical` in `src/` = 0 |
| Not in the QA foundation | only `opin_posts` / `opin_comments` use it |
| Correctly absent from QA | PostgREST `select=is_historical` → HTTP 400 / 42703 |

The correct action is to correct the verifier, **not** to add the column.

---

## 2 · What was changed

New successor artifact:

`QA_POST_IMPORT_VERIFIER_R2_RECONCILED.sql`

Changes:

1. Removed the `is_historical` predicate. The reconciled verifier contains
   **zero** occurrences of the token (checked by `verifier_fixture_tests.mjs`,
   `static_checks.no_is_historical_reference = true`).
2. Historicity is derived from the certified import contract already written by
   the executor:

   ```text
   legacy_source      = 'firebase'
   legacy_message_id  is not null
   import_batch       = <batch>
   historical_author  is not null
   ```

   This is not a new mechanism: these are exactly the columns and values the
   frozen executor writes and the R2 runbook already validates.
3. The remaining R2 checks were preserved and expressed against real columns:
   `legacy_source`, `legacy_message_id`, `historical_author`, `reply_to_id`,
   `import_batch`, `imported_at`, `client_id`, `edited_at`.

Nothing else was touched:

```text
EXECUTOR_CHANGED       = NO
ADAPTER_CHANGED        = NO
CORPUS_CHANGED         = NO
RUN1_PLAN_CHANGED      = NO
REPLY_LOGIC_CHANGED    = NO
AUTHOR_POLICY_CHANGED  = NO
COLLISION_GUARDS       = UNCHANGED
WRITE_BOUNDARY         = UNCHANGED
R2_RUNBOOK_MODIFIED    = NO
```

---

## 3 · Checks carried over (no guarantee was lowered)

| # | Check | Expected |
|---:|---|---|
| 1 | `BATCH_ROWS` | 500 |
| 2 | `PRINCIPAL_ROWS` | 500 |
| 3 | `ROOM_ALL_PRINCIPAL` | all batch rows in `principal` |
| 4 | `LEGACY_IDS_UNIQUE` | 500 distinct, 0 null |
| 5 | `DUPLICATES` | 0 |
| 6 | `LEGACY_SOURCE_MATCH` | `firebase` |
| 7 | `IMPORTED_AT_NON_NULL` | 0 null |
| 8 | `CREATED_AT_NON_NULL` | 0 null |
| 9 | `HISTORICAL_AUTHOR_PRESENT` | 0 null |
| 10 | `HISTORICAL_AUTHOR_LEGACY_UNOWNED` | 0 deviations |
| 11 | `AUTHOR_IDS_NON_NULL` | 0 |
| 12 | `FABRICATED_UUIDS` | 0 |
| 13 | `CLIENT_ID_NON_NULL` | 0 (plan carries null; any value is drift) |
| 14 | `EDITED_AT_NON_NULL` | 0 |
| 15 | `REPLIES_RESOLVED` | 33 |
| 16 | `SELF_REPLIES` | 0 |
| 17 | `REPLIES_OUTSIDE_BATCH` | 0 |
| 18 | `UNRELATED_MESSAGES_CHANGED` | 0 vs PRE |
| 19 | `OTHER_ROOMS_CHANGED` | 0 vs PRE |
| 20 | `PROFILES_CHANGED` | 0 vs PRE |
| 21 | `OPIN_ROWS_IMPORTED` | 0 |
| 22 | `OPIN_TOTAL_CHANGED` | 0 vs PRE |
| 23 | `LEDGER_ROWS` | 500 |
| 24 | `LEDGER_IDS_UNIQUE` | no duplicates |
| 25 | `LEDGER_HASHES_VALID` | 500 valid 64-hex |

The executor's own `verifyPostImport()` additionally compares exact
`created_at` values and order against the RUN 1 plan. That check is unchanged
and still runs during `--execute`; the SQL verifier is the independent
database-side audit.

---

## 4 · Historicity derivation

The reconciled verifier does not infer historic status from a boolean. A row
belongs to the historical import when **all** of these hold:

```sql
m.import_batch = :batch          -- batch metadata
m.legacy_source = 'firebase'     -- source metadata
m.legacy_message_id is not null  -- legacy identity
m.historical_author is not null  -- legacy author snapshot
```

This matches the executor's `buildBatch()` row shape exactly and the author
policy `author_id = NULL / identity_status = LEGACY_UNOWNED`.
