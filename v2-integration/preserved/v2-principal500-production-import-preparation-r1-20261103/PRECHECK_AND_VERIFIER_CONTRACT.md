# Precheck and verifier contract

Two read-only components. Neither assumes Production has zero messages. Neither
depends on a boolean `is_historical` column.

---

## 1. Read-only precheck

`PRINCIPAL500_PRODUCTION_PRECHECK_READONLY.mjs`

Local mode is the default: it validates target/batch/corpus/plan and makes
**zero** network calls. Remote mode requires `--allow-production-read`, the
target confirmation, and a service-role key in the environment.

### Collected state (remote)

- target ref;
- `public.messages` columns;
- room ids (must include `principal`);
- total messages, messages in this batch;
- existing rows for the 500 expected legacy ids;
- total ledger rows, ledger rows in this batch;
- profiles count;
- OPIN posts/comments in this batch and totals;
- read availability.

### Checks

| Check | Meaning |
|---|---|
| `TARGET_IS_PRODUCTION` | ref is exactly `uvggszuvxdrdbaaedqyr` |
| `TARGET_IS_NOT_QA` | ref is not the QA ref |
| `ROOM_PRINCIPAL_PRESENT` | `principal` room exists |
| `SCHEMA_COLUMNS_REQUIRED` | all 14 required columns present |
| `SCHEMA_CLIENT_ID_PRESENT` | `client_id` present |
| `SCHEMA_EDITED_AT_PRESENT` | `edited_at` present |
| `SCHEMA_IS_HISTORICAL_ABSENT` | obsolete boolean column absent |
| `MESSAGES_TABLE_READABLE` | message totals readable and consistent |
| `IMPORT_LEDGER_READABLE` | ledger total readable |
| `PROFILES_READABLE` | profiles count readable |
| `OPIN_READABLE` | OPIN counts readable |
| `OPIN_BATCH_ZERO` | 0 OPIN rows in this batch |
| `PRINCIPAL500_STATE_CLASSIFICATION` | first run or full rerun; not partial/collision/duplicate |
| `LEDGER_BATCH_CONSISTENT` | 0 ledger rows for a first run, 500 for a rerun |
| `ZERO_STATE_ASSUMED` | always `false` |
| `RLS_READ_AVAILABLE` | reads are possible |
| `RPC_WRITE_PATH_AVAILABLE` | not disabled |
| `WRITE_PROBE_SKIPPED` | no write probe is performed |

### Output

`verdict` (`PASS` / `FAIL`), `execution_mode`
(`FIRST_AUTHORIZED_RUN` / `AUTHORIZED_IDEMPOTENCY_RERUN` / `BLOCKED`),
`zero_state_assumed: false`, `production_already_has_messages`,
`unrelated_messages_present`, counts, `writes: 0`.

A precheck `FAIL` blocks RUN1/RUN2. It never mutates anything.

### Zero-state independence

`production_already_has_messages` is derived from the real total. A Production
with 100k unrelated messages still passes the precheck as a first run, provided
the 500 expected legacy ids are absent and the batch is uncollided. A batch id
that already owns all 500 rows is a legitimate rerun. Anything in between is
blocked.

---

## 2. Read-only verifier

`PRINCIPAL500_PRODUCTION_VERIFIER_READONLY.mjs` and
`PRODUCTION_VERIFIER_CHECKS.mjs`.

The transport exposes GET/HEAD only; any other method aborts
(`VERIFIER_WRITE_REJECTED`). There is no write method on the object.

### Inputs

- the certified RUN1 plan (validated with `validatePlan`);
- the batch id;
- the `pre` snapshot captured before RUN1 (`pre.batch_id` must match;
  `pre.zero_state_assumed` must be `false`);
- optional certified author map (non-null author IDs are allowed only if in it).

### The 31 checks

| # | Check | Expected |
|---|---|---|
| 1 | `BATCH_ROWS` | 500 |
| 2 | `PRINCIPAL_ROWS` | 500 |
| 3 | `ROOM_ALL_PRINCIPAL` | all batch rows in `principal` |
| 4 | `LEGACY_IDS_UNIQUE` | 500 distinct, no null |
| 5 | `DUPLICATES` | 0 |
| 6 | `LEGACY_SOURCE_MATCH` | all `firebase` |
| 7 | `IMPORTED_AT_NON_NULL` | all set |
| 8 | `CREATED_AT_NON_NULL` | all set |
| 9 | `TIMESTAMPS_PRESERVED` | equal to the frozen plan |
| 10 | `HISTORICAL_AUTHOR_PRESENT` | all present |
| 11 | `HISTORICAL_AUTHOR_LEGACY_UNOWNED` | all `LEGACY_UNOWNED` |
| 12 | `AUTHOR_IDS_AUTHORIZED` | non-null IDs only from the certified map |
| 13 | `FABRICATED_UUIDS` | 0 |
| 14 | `CLIENT_ID_NON_NULL` | 0 |
| 15 | `EDITED_AT_NON_NULL` | 0 |
| 16 | `REPLIES_RESOLVED` | 33 |
| 17 | `SELF_REPLIES` | 0 |
| 18 | `REPLIES_OUTSIDE_BATCH` | 0 |
| 19 | `UNRELATED_MESSAGES_CHANGED` | post excluding-batch count equals pre |
| 20 | `OTHER_ROOMS_CHANGED` | 0 |
| 21 | `PREEXISTING_PRINCIPAL_CHANGED` | 0 |
| 22 | `PROFILES_CHANGED` | post count equals pre |
| 23 | `PROFILE_IDS_CHANGED` | fingerprint equals pre |
| 24 | `OPIN_ROWS_IMPORTED` | 0 |
| 25 | `OPIN_TOTAL_CHANGED` | OPIN totals equal pre |
| 26 | `LEDGER_ROWS` | 500 |
| 27 | `LEDGER_IDS_UNIQUE` | 500 distinct |
| 28 | `LEDGER_HASHES_VALID` | 500 valid 64-hex hashes |
| 29 | `LEDGER_BATCH_MATCH` | all ledger rows in this batch |
| 30 | `PRE_SNAPSHOT_ZERO_STATE_ASSUMED` | `false` |
| 31 | `PRE_SNAPSHOT_BATCH_MATCH` | pre batch equals current batch |

`FINAL_VERDICT` is `PASS` only when all 31 pass. Any failure blocks RUN2.

### What it does not do

- It does not require `messages.is_historical`.
- It does not require `messages_total == 0`.
- It does not require all `author_id` to be null; it requires non-null IDs to be
  certified.
- It does not compare content bodies; timestamps and counts are enough for the
  historical contract, and content is covered by the plan hash.

---

## 3. Evidence

| Run | Result |
|---|---|
| Precheck zero state | `PASS`, `FIRST_AUTHORIZED_RUN` |
| Precheck with 1,234 unrelated messages | `PASS`, `FIRST_AUTHORIZED_RUN` |
| Precheck full rerun state | `PASS`, `AUTHORIZED_IDEMPOTENCY_RERUN` |
| Precheck missing `client_id` | `FAIL` |
| Precheck `is_historical` present | `FAIL` |
| Precheck QA target | `FAIL` |
| Precheck partial batch | `FAIL`, `BLOCKED` |
| Precheck foreign batch | `FAIL`, collision |
| Verifier first run | `PASS` 31/31 |
| Verifier with pre-existing messages | `PASS` |
| Verifier broken reply / profile change / other-room change / fake author / missing ledger | `FAIL` |
| Verifier QA target | `QA_TARGET_REJECTED` |

See `LOCAL_TEST_OUTPUT.json`, sections `E` and `F`.
