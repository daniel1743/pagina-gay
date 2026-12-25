# VERIFIER_RECONCILIATION_TESTS

**Gate:** `V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1`
**Mode:** local scratch PostgreSQL 17.11 at `127.0.0.1:55432/cian_verifier_local`
**Remote connections:** 0 — QA and Production were not contacted by this test.
**Harness:** `verifier_fixture_tests.mjs` (Node built-ins + local `psql`)
**Full output:** `VERIFIER_LOCAL_TESTS_OUTPUT.json`

---

## 1 · Static checks

| Check | Result |
|---|---|
| `no_is_historical_reference` (zero occurrences in the SQL) | PASS |
| `required_columns_referenced` (8 real columns) | PASS |
| `read_only_statement` (query starts with `WITH`) | PASS |
| `no_dml` (no INSERT/UPDATE/DELETE/DDL) | PASS |

Syntax was proven by PostgreSQL itself: every scenario executes the verifier
with `psql -v ON_ERROR_STOP=1`; any syntax error would abort the run.

---

## 2 · Fixture shape

Base fixture, committed once:

```text
messages (batch)        = 500
room                    = principal
replies (reply_to_id)   = 33, all targets inside the same batch
author_id               = null (500)
client_id / edited_at   = null (500)
historical_author       = { identity_status: LEGACY_UNOWNED, profile_available: false }
legacy_source           = firebase
import_ledger           = 500 valid receipts
profiles                = 36
opin_posts/comments     = 0
```

Every scenario runs as `begin; <mutation>; <verifier>; rollback;` so mutations
never leak between scenarios and the base fixture remains intact.

---

## 3 · Scenarios

| # | Scenario | Mutation | Expected | Observed | Result |
|---:|---|---|---|---|---|
| S1 | correct batch | none | PASS | PASS, 0 failing checks | **PASS** |
| S2 | 499 rows | delete row 500 + ledger | FAIL | `BATCH_ROWS` fails | **PASS** |
| S3 | 501 rows | insert one extra batch row | FAIL | `BATCH_ROWS` fails | **PASS** |
| S4 | broken reply | `reply_to_id` → UUID outside batch | FAIL | `REPLIES_OUTSIDE_BATCH` fails | **PASS** |
| S5 | duplicate legacy id | row 500 reuses `legacy-0001` | FAIL | `DUPLICATES` fails | **PASS** |
| S6 | foreign room | row 500 → `other-room` | FAIL | `ROOM_ALL_PRINCIPAL`, `PRINCIPAL_ROWS` fail | **PASS** |
| S7 | foreign batch | row 500 → `other-batch` | FAIL | `BATCH_ROWS`, `UNRELATED_MESSAGES_CHANGED` fail | **PASS** |
| S8 | accidental OPIN | one `opin_posts` row in batch | FAIL | `OPIN_ROWS_IMPORTED` fails | **PASS** |

```text
SCENARIOS_TOTAL  = 8
SCENARIOS_PASSED = 8
FINAL_VERDICT    = PASS
```

No test was modified to make it pass: the harness asserts the expected
verdict **and** that the specific check responsible actually failed.

---

## 4 · Reproduce

```bash
export PATH="/c/Users/Lenovo/PostgreSQL/17/bin:$PATH"
initdb -D "$SCRATCH/pgdata" -U postgres --auth=trust --encoding=UTF8 --locale=C
pg_ctl -D "$SCRATCH/pgdata" -o "-p 55432 -c listen_addresses=127.0.0.1" -l "$SCRATCH/pg.log" start
createdb -h 127.0.0.1 -p 55432 -U postgres cian_verifier_local
node verifier_fixture_tests.mjs
```

The harness refuses nothing by design; the safety comes from the fixed local
DSN (`127.0.0.1:55432`) and from the fact that it never reads environment
credentials.
