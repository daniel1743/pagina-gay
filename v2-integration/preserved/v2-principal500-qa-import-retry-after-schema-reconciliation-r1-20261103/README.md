# V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1

**Gate:** `V2_PRINCIPAL500_QA_IMPORT_RETRY_AFTER_SCHEMA_RECONCILIATION_R1`
**Date:** 2026-11-03
**Agent:** CIAN / AGENTE 1
**Target:** `lbabocnkvdxjuddbaarn` (QA)
**Production:** `uvggszuvxdrdbaaedqyr` — **ABSOLUTELY FORBIDDEN**, never contacted
**Final verdict:** `PRINCIPAL500_QA_IMPORT_CERTIFIED`

---

## 1 · Result

```text
VERIFIER_DRIFT           = R2_VERIFIER_CONTRACT_DRIFT
VERIFIER_RECONCILED      = QA_POST_IMPORT_VERIFIER_R2_RECONCILED.sql
VERIFIER_LOCAL_TESTS     = PASS (8/8 scenarios)

FOUNDATION_CERTIFIED     = YES
MESSAGES_SCHEMA_RECONCILED = YES
PRECHECK                 = PASS

RUN1_EXECUTED            = YES
RUN1_INSERTS             = 500
RUN1_UPDATES             = 0
RUN1_DUPLICATES          = 0
RUN1_QUARANTINE          = 0
RUN1_REPLIES             = 33/33
RUN1_VERIFIER            = PASS (25/25)

RUN2_EXECUTED            = YES
RUN2_NEW_INSERTS         = 0
RUN2_UPDATES             = 500
RUN2_DUPLICATES          = 0
RUN2_REPLIES             = 33/33
RUN2_VERIFIER            = PASS (25/25)

FINAL_PRINCIPAL500_ROWS  = 500
FINAL_DUPLICATES         = 0
FINAL_REPLIES            = 33
REPLIES_OUTSIDE_BATCH    = 0

FAKE_USERS               = 0
FABRICATED_UUIDS         = 0

UNRELATED_MESSAGES_CHANGED = 0
OTHER_ROOMS_CHANGED      = NO
PROFILES_CHANGED         = NO
OPIN_CHANGED             = NO

PRINCIPAL500_IMPORTED    = YES
QA_CHANGED               = YES (authorized batch only)
PRODUCTION_CHANGED       = NO
DEPLOY                   = NO
PUSH                     = NO

BLOCKED_BY               = NONE
NEXT_EXACT_ACTION        = OWNER_REVIEW_OF_CERTIFIED_QA_IMPORT; NO_AUTOMATIC_PRODUCTION_PROMOTION
FINAL_VERDICT            = PRINCIPAL500_QA_IMPORT_CERTIFIED
```

---

## 2 · Phase A — verifier reconciliation

MORADO closed `QA_MESSAGES_SCHEMA_RECONCILED_FOR_PRINCIPAL500` with
`client_id` and `edited_at` present and `is_historical` correctly absent.
The remaining drift was `R2_VERIFIER_CONTRACT_DRIFT`: the R2 verifier queried a
column that does not exist and must not be added.

`QA_POST_IMPORT_VERIFIER_R2_RECONCILED.sql` is the successor artifact. It:

- contains **zero** references to the obsolete boolean column;
- derives historicity from the certified import contract
  (`legacy_source = 'firebase'`, `legacy_message_id`, `import_batch`,
  `historical_author`);
- preserves all legitimate R2 checks (25 database-side checks);
- is read-only (`WITH … SELECT`, no DML/DDL).

The R2 runbook package was **not modified**. No executor, adapter, corpus,
plan, reply logic, author policy, collision guard or write boundary was
modified.

### Local validation

`verifier_fixture_tests.mjs` ran the SQL against a local scratch PostgreSQL
17.11 (`127.0.0.1:55432`):

| Scenario | Expected | Observed |
|---|---|---|
| correct 500 / 33 replies | PASS | PASS |
| 499 rows | FAIL | FAIL (`BATCH_ROWS`) |
| 501 rows | FAIL | FAIL (`BATCH_ROWS`) |
| broken reply | FAIL | FAIL (`REPLIES_OUTSIDE_BATCH`) |
| duplicate legacy id | FAIL | FAIL (`DUPLICATES`) |
| foreign room | FAIL | FAIL (`ROOM_ALL_PRINCIPAL`) |
| foreign batch | FAIL | FAIL (`BATCH_ROWS`, `UNRELATED_MESSAGES_CHANGED`) |
| accidental OPIN | FAIL | FAIL (`OPIN_ROWS_IMPORTED`) |

```text
SCENARIOS = 8/8 PASS
STATIC    = no residual is_historical / required columns present / read-only
```

---

## 3 · Remote precheck

```text
TARGET_IS_PRODUCTION   = NO
messages_total         = 0
principal_messages     = 0
profiles               = 36
opin_posts/comments    = 0 / 0
import_ledger          = 0
client_id              = PRESENT
edited_at              = PRESENT
is_historical           = ABSENT_AS_REQUIRED
executor / adapter / corpus / plan hashes = MATCH
```

No writes during precheck (`GET 24 / HEAD 11`, `writes = 0`).

---

## 4 · RUN 1 and RUN 2

| Run | Inserts | Updates | Replies | Ledger | Verifier |
|---|---:|---:|---:|---:|---|
| RUN 1 | 500 | 0 | 33/33 | 500 | PASS 25/25 |
| RUN 2 | 0 | 500 | 33/33 | 500 | PASS 25/25 |

The reconciled verifier was evaluated read-only after each run. CIAN has no QA
SQL channel (no DB password is used), so the 25 SQL checks were executed through
the read-only PostgREST implementation in `remote_verifier_postgrest.mjs`,
which mirrors `QA_POST_IMPORT_VERIFIER_R2_RECONCILED.sql` check-for-check. The
SQL artifact itself was syntax-checked and fixture-tested locally.

Final state: 500 batch rows in `principal`, 500 unique legacy IDs, 33 replies
inside the batch, 500 ledger receipts, 0 rows outside the batch, 36 profiles,
0 OPIN rows.

---

## 5 · Evidence inventory

| File | Purpose |
|---|---|
| `README.md` | This document |
| `VERIFIER_DRIFT_ANALYSIS.md` | Why the R2 check was wrong and what replaced it |
| `QA_POST_IMPORT_VERIFIER_R2_RECONCILED.sql` | Successor read-only verifier (25 checks) |
| `VERIFIER_RECONCILIATION_TESTS.md` | Local fixture results |
| `verifier_fixture_tests.mjs` | Fixture harness (local only) |
| `local_fixtures_base.sql` | Local fixture schema/data |
| `VERIFIER_LOCAL_TESTS_OUTPUT.json` | Harness output |
| `PRECHECK.md` | Remote precheck mapping |
| `PRECHECK_REMOTE_OUTPUT.json` | Precheck output |
| `PRE_SNAPSHOT.json` | PRE snapshot |
| `COLUMN_PROBES.json` | `client_id` / `edited_at` / `is_historical` probes |
| `DRY_RUN_OUTPUT.json` | Local dry run (0 network calls) |
| `RUN1_EXECUTION_OUTPUT.txt` | RUN 1 stdout |
| `RUN1_RECEIPT.json` | RUN 1 executor receipt |
| `RUN1_POST_IMPORT_VERIFIER.md` | RUN 1 verifier report |
| `RUN1_POST_IMPORT_VERIFIER.json` | RUN 1 verifier output |
| `RUN2_EXECUTION_OUTPUT.txt` | RUN 2 stdout |
| `RUN2_RECEIPT.json` | RUN 2 executor receipt |
| `RUN2_POST_IMPORT_VERIFIER.md` | RUN 2 verifier report |
| `RUN2_POST_IMPORT_VERIFIER.json` | RUN 2 verifier output |
| `remote_verifier_postgrest.mjs` | Read-only execution channel for the reconciled contract |
| `remote_audit.mjs` | Read-only structural audit |
| `REMOTE_AUDIT.json` | Final structural audit output |
| `BATCH_ROW_AUDIT.md` | Row, timestamp, identity and ledger audit |
| `REPLY_FK_AUDIT.md` | 33 replies / identifier-space audit |
| `WRITE_BOUNDARY_AUDIT.md` | Allowed vs observed writes |
| `UNRELATED_DATA_AUDIT.md` | PRE vs POST unchanged-data audit |
| `STATUS.json` | Machine-readable status |
| `SHA256SUMS.txt` | Checksums of this package |

---

## 6 · Safety

```text
PRODUCTION_READ      = NO
PRODUCTION_WRITE     = NO
PROFILES_CREATED     = 0
AUTH_USERS_CREATED   = 0
OPIN_IMPORTED        = NO
NORMS / PHOTO / STORAGE / REPORTS / BLOCKS = UNTOUCHED
CONTENT_PRINTED      = NO
PII_PRINTED          = NO
SERVICE_ROLE_EXPOSED = NO
DEPLOY               = NO
PUSH                 = NO
```

The only remote writes were the 500 authorized `messages` rows, 33 reply
patches, and 500 `import_ledger` receipts for this batch (RUN 1), plus the
idempotent re-application of the same 500 rows (RUN 2).

---

## 7 · Certification boundary

```text
PRINCIPAL500_QA_IMPORT_CERTIFIED
```

This certification covers **QA only**. It does **not** authorize Production
promotion. No automatic promotion follows from this gate.

**STOP.**
