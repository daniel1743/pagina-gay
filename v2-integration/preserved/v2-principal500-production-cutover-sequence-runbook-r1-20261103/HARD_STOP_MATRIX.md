# HARD STOP MATRIX

**Gate:** `V2_PRINCIPAL500_PRODUCTION_CUTOVER_SEQUENCE_RUNBOOK_R1`
**Rule:** any triggered hard stop aborts the sequence. No retry, repair write,
alternate batch, deletion, or rollback is automatic.

Codes are quoted from the existing artifacts where an exact code exists. Where
an existing artifact has no single code, the stop is marked `RUNBOOK_STOP` and
the nearest existing evidence is named. `RUNBOOK_STOP` names are documentation
labels, not new executor behaviour.

## 1. Stop classification

| Class | Meaning |
|---|---|
| `BLOCKER_IMPORT` | RUN1 must not start, or must not continue. |
| `BLOCKER_APP` | Import data may be valid, but application smoke/deploy must not run. |
| `NON_BLOCKER_RELEASE` | Relevant only to public release; never authorizes release. |
| `EVIDENCE` | Recording inconsistency that must be resolved before the affected step is certified. |

## 2. Required hard stops

| # | Hard stop | Exact / nearest code | Detected at | Class | Required action |
|---|---|---|---|---|---|
| HS-01 | Unexpected Production catalog | `PRODUCTION_CATALOG_CAPTURED` not met; `DEPENDENCY_WRONG_STATUS_REJECTED`; `RUNBOOK_STOP: UNEXPECTED_CATALOG` | PRECONDITIONS / SCHEMA | `BLOCKER_IMPORT` | Reconcile catalog. Do not apply guessed DDL. |
| HS-02 | Unexpected active room set | `RUNBOOK_STOP: UNEXPECTED_ACTIVE_ROOM_SET` | PRINCIPAL ROOM | `BLOCKER_IMPORT` | Stop; re-run read-only room reconciliation. |
| HS-03 | `messages` schema mismatch | `SCHEMA_COLUMNS_REQUIRED`; `SCHEMA_CLIENT_ID_PRESENT`; `SCHEMA_EDITED_AT_PRESENT`; `SCHEMA_IS_HISTORICAL_ABSENT`; `SCHEMA_PROBE_FAILED` | SCHEMA / PRECHECK | `BLOCKER_IMPORT` | Stop. Missing columns are the current S-03/S-04 gaps. |
| HS-04 | Principal room missing | `ROOM_PRINCIPAL_PRESENT` | PRINCIPAL ROOM / PRECHECK | `BLOCKER_IMPORT` | Stop. |
| HS-05 | Principal room wrong visibility | `RUNBOOK_STOP: PRINCIPAL_ROOM_WRONG_VISIBILITY`; depends on `M01_VERIFIER` and `PRINCIPAL_PRODUCTION_OPERATIONAL_CERTIFIED` | PRINCIPAL ROOM | `BLOCKER_IMPORT` | Stop; M01 not applied or verifier failed. |
| HS-06 | Principal500 corpus not exactly 500 | `ROW_COUNT_MISMATCH`; `PLAN_499_REJECTED`; `PLAN_501_REJECTED`; `CORPUS_TAMPER_DETECTED` | PRECONDITIONS / plan | `BLOCKER_IMPORT` | Stop before network. |
| HS-07 | Reply graph not exactly 33 | `REPLY_COUNT_MISMATCH`; `PLAN_BROKEN_REPLY_REJECTED`; `SELF_REPLIES`; `REPLIES_OUTSIDE_BATCH`; `FK_RESOLUTION_FAILURE` | PRECONDITIONS / plan / verifier | `BLOCKER_IMPORT` | Stop. Broken replies are not repaired by inventing parents. |
| HS-08 | Source hash mismatch | `ADAPTER_HASH_MISMATCH`; `INPUT_HASH_MISMATCH`; `OPIN_INPUT_MISMATCH`; `PLAN_INPUT_MISMATCH`; `RUNNER_PLAN_HASH_MISMATCH`; `CORPUS_HASH_MATCH` not PASS | PRECONDITIONS | `BLOCKER_IMPORT` | Stop. No import with changed corpus. |
| HS-09 | Production target mismatch | `TARGET_IS_PRODUCTION`; `TARGET_IS_NOT_QA`; `TARGET_REF_MISSING`; `TARGET_REF_INVALID`; `TARGET_CONFIRMATION_MISMATCH`; `SUPABASE_PROJECT_REF_MISMATCH`; `SUPABASE_URL_MISMATCH`; `TARGET_ENV_MISMATCH`; `UNKNOWN_TARGET_REJECTED` | PRECONDITIONS / precheck | `BLOCKER_IMPORT` | Stop before any request. |
| HS-10 | Preexisting foreign import batch | `FOREIGN_BATCH_COLLISION_REJECTED`; `PRECHECK_FOREIGN_BATCH_FAIL`; `LEGACY_ID_BOUND_TO_OTHER_BATCH` | IMPORT PRECHECK | `BLOCKER_IMPORT` | Stop; manual review. Never merge batches. |
| HS-11 | Unexpected existing legacy ids | `REMOTE_STATE_LEGACY_ID_UNEXPECTED`; `DUPLICATE_LEGACY_ID`; `REMOTE_DUPLICATE_LEGACY_ID`; `UNSAFE_LEGACY_ID`; `PRECHECK_STATE_MISSING` | IMPORT PRECHECK | `BLOCKER_IMPORT` | Stop; manual review. |
| HS-12 | RLS mismatch | `PRODUCTION_RLS_GRANTS_CERTIFIED` not `CERTIFIED`; `RUNBOOK_STOP: RLS_MISMATCH` | SECURITY | `BLOCKER_IMPORT` | Stop. Service-role transport does not waive the certificate. |
| HS-13 | Realtime mismatch | `RUNBOOK_STOP: REALTIME_MISMATCH`; publication/verifier failure | REALTIME | `BLOCKER_APP` | Import may proceed; app deploy/smoke must not. |
| HS-14 | Authorization missing | `PRODUCTION_AUTHORIZATION_MISSING`; `MISSING_AUTHORIZATION_REJECTED`; `PRODUCTION_AUTHORIZATION_NOT_GRANTED`; `PRODUCTION_AUTHORIZATION_FLAG_MISSING`; `CLI_AUTHORIZATION_FLAG_MISSING_REJECTED` | PRECONDITIONS / CLI | `BLOCKER_IMPORT` | Stop before network. |
| HS-15 | Dependency missing or wrong | `PRODUCTION_DEPENDENCY_MISSING`; `MISSING_DEPENDENCY_REJECTED`; `PRODUCTION_DEPENDENCY_NOT_CERTIFIED`; `PRODUCTION_DEPENDENCIES_TARGET_MISMATCH`; `PRODUCTION_DEPENDENCY_TARGET_MISMATCH`; `PRODUCTION_DEPENDENCIES_MISSING` | PRECONDITIONS | `BLOCKER_IMPORT` | Stop. |
| HS-16 | Dependency expired | `PRODUCTION_DEPENDENCY_EXPIRED`; `DEPENDENCY_EXPIRED_REJECTED`; `PRODUCTION_DEPENDENCY_INVALID_DATE` | PRECONDITIONS | `BLOCKER_IMPORT` | Stop; obtain a fresh certificate. |
| HS-17 | Authorization scope / batch / target mismatch | `PRODUCTION_AUTHORIZATION_SCOPE_INVALID`; `PRODUCTION_AUTHORIZATION_BATCH_MISMATCH`; `PRODUCTION_AUTHORIZATION_TARGET_MISMATCH`; `AUTHORIZATION_TARGET_MISMATCH_REJECTED`; `AUTHORIZATION_BATCH_MISMATCH_REJECTED`; `AUTHORIZATION_RUN_KIND_REJECTED`; `PRODUCTION_AUTHORIZATION_RUN_KIND_NOT_ALLOWED`; `PRODUCTION_AUTHORIZATION_BY_MISSING` | PRECONDITIONS | `BLOCKER_IMPORT` | Stop. |
| HS-18 | Authorization or dependency contains secret material | `PRODUCTION_AUTHORIZATION_SECRET_FIELD_REJECTED`; `PRODUCTION_AUTHORIZATION_MUST_NOT_CONTAIN_SECRET`; `AUTHORIZATION_SECRET_FIELD_REJECTED`; `AUTHORIZATION_CREDENTIAL_MATERIAL_REJECTED` | PRECONDITIONS | `BLOCKER_IMPORT` | Stop; handle outside the package. |
| HS-19 | Batch id invalid / unconfirmed | `BATCH_ID_INVALID`; `BATCH_ID_FORMAT_REJECTED`; `BATCH_DATE_INVALID`; `BATCH_CONFIRMATION_MISMATCH`; `TARGET_CONFIRMATION_MISMATCH`; `CLI_TARGET_CONFIRMATION_MISMATCH_REJECTED` | PRECONDITIONS / CLI | `BLOCKER_IMPORT` | Stop. |
| HS-20 | QA target or QA ref in environment | `QA_TARGET_REJECTED`; `CLI_QA_TARGET_REJECTED`; `QA_REF_IN_ENVIRONMENT`; `QA_ENV_REF_REJECTED`; `PRECHECK_QA_TARGET_FAIL`; `VERIFIER_QA_TARGET_REJECTED` | PRECONDITIONS / precheck / verifier | `BLOCKER_IMPORT` | Stop. |
| HS-21 | Partial prior batch | `PARTIAL_PRIOR_BATCH_REJECTED`; `PARTIAL_PRIOR_BATCH_STATE`; `PRECHECK_PARTIAL_BATCH_FAIL` | IMPORT PRECHECK | `BLOCKER_IMPORT` | Stop; manual review. Never complete a partial batch silently. |
| HS-22 | Foreign table / room / source / endpoint attempted | `WRITE_BOUNDARY_TABLE_REJECTED`; `WRITE_BOUNDARY_FOREIGN_ROOM_REJECTED`; `WRITE_BOUNDARY_ROOM_REJECTED`; `WRITE_BOUNDARY_SOURCE_REJECTED`; `WRITE_BOUNDARY_ENDPOINT_REJECTED`; `WRITE_BOUNDARY_PATCH_KEY_REJECTED`; `READ_BOUNDARY_TABLE_REJECTED`; `RPC_WRITE_PATH_AVAILABLE`; `NO_DELETE_METHOD_EXPOSED` not PASS; `HTTP_METHOD_REJECTED` | PRECHECK / RUN1 / RUN2 | `BLOCKER_IMPORT` | Stop before the request; do not broaden the boundary. |
| HS-23 | `public.import_ledger` absent | `IMPORT_LEDGER_READABLE` not PASS; `VERIFIER_MISSING_LEDGER_FAIL` | SCHEMA / PRECHECK | `BLOCKER_IMPORT` | Current named gap; no existing Production artifact creates it. |
| HS-24 | RUN1 state is not first run | `FIRST_AUTHORIZED_RUN` not met; `RUN1_REPEAT_REJECTED`; `PRIOR_RECEIPT_NOT_ALLOWED`; `RUN_KIND_STATE_MISMATCH` | RUN1 | `BLOCKER_IMPORT` | Do not re-run RUN1. |
| HS-25 | RUN1 / RUN2 row-count mismatch | `FIRST_RUN_INSERTS_500`; `RUN2_UPDATES_500_NO_INSERTS`; `INSERT_VERIFY_FAILURE`; `ROW_COUNT_MISMATCH`; `BATCH_ROWS`; `PRINCIPAL_ROWS`; `LEDGER_ROWS` | RUN1 / RUN2 / verifier | `BLOCKER_IMPORT` | Stop; manual review. |
| HS-26 | Duplicate idempotency key or duplicate ledger | `DUPLICATE_IDEMPOTENCY_KEY`; `IDEMPOTENCY_KEY_MISMATCH`; `LEDGER_IDS_UNIQUE`; `LEGACY_IDS_UNIQUE` | RUN1 / RUN2 / verifier | `BLOCKER_IMPORT` | Stop. |
| HS-27 | RUN2 without valid prior receipt | `RUN2_REQUIRES_PRIOR_RECEIPT`; `PRIOR_RECEIPT_REQUIRED`; `PRIOR_RECEIPT_NOT_PASS`; `PRIOR_RECEIPT_BATCH_MISMATCH`; `PRIOR_RECEIPT_HASH_MISMATCH`; `PRIOR_RECEIPT_TARGET_MISMATCH`; `PRIOR_RECEIPT_INVALID` | RUN2 | `BLOCKER_IMPORT` | Stop. |
| HS-28 | Third run | `THIRD_RUN_FORBIDDEN` | RUN2 / post-run | `BLOCKER_IMPORT` | Never run a third time under the same or a new batch id without a separate gate. |
| HS-29 | Unrelated change or fake author | `UNRELATED_MESSAGES_CHANGED`; `OTHER_ROOMS_CHANGED`; `PROFILES_CHANGED`; `PROFILE_IDS_CHANGED`; `OPIN_TOTAL_CHANGED`; `OPIN_ROWS_IMPORTED`; `FABRICATED_UUIDS`; `AUTHOR_ID_INVALID`; `AUTHOR_ID_WITHOUT_AUTHORITATIVE_MAP`; `PLAN_FAKE_AUTHOR_UUID_REJECTED` | RUN1 / RUN2 / verifier | `BLOCKER_IMPORT` | Stop; no repair write. |
| HS-30 | Pre-snapshot mismatch or assumed zero state | `PRE_SNAPSHOT_BATCH_MISMATCH`; `PRE_SNAPSHOT_INVALID`; `PRE_SNAPSHOT_ZERO_STATE_ASSUMED`; `PRECHECK_STATE_MISSING`; `ZERO_STATE_ASSUMED` | PRECHECK / verifier | `BLOCKER_IMPORT` | Stop; unrelated messages are allowed, zero state is never assumed. |
| HS-31 | Verifier not 31/31 | `VERIFIER_ABORT`; `VERIFIER_ERROR`; `VERIFIER_BROKEN_REPLY_FAIL`; `VERIFIER_FAKE_AUTHOR_FAIL`; `VERIFIER_MISSING_LEDGER_FAIL`; `VERIFIER_OTHER_ROOM_CHANGE_FAIL`; `VERIFIER_PROFILE_CHANGE_FAIL`; `VERIFIER_WRITE_REJECTED` | VERIFIER / FINAL VERIFIER | `BLOCKER_IMPORT` | Stop. Do not run RUN2 after a failed first verifier. |
| HS-32 | Application consumption not certified | `RUNBOOK_STOP: APPLICATION_CONSUMPTION_NOT_CERTIFIED` | APPLICATION SMOKE | `BLOCKER_APP` | Data import may be valid; smoke must not run. |
| HS-33 | Production Realtime filtered contract not verified | `RUNBOOK_STOP: REALTIME_PRODUCTION_CONTRACT_NOT_VERIFIED` | APPLICATION SMOKE | `BLOCKER_APP` | Apply/verify the Production candidate first. |
| HS-34 | G0 not freeze-ready / public switch treated as authorized | `RUNBOOK_STOP: PUBLIC_SWITCH_NOT_AUTHORIZED`; G0 blockers `STILL_OPEN` | Release boundary | `NON_BLOCKER_RELEASE` | Import never authorizes deploy, DNS, or public traffic. |
| HS-35 | Evidence hash mismatch used by a gate | `RUNBOOK_STOP: EVIDENCE_HASH_MISMATCH` (example observed during this gate: realtime repair package, three files; since reconciled) | Any step | `EVIDENCE` | Do not certify the affected step from that copy. |

## 3. Classification summary

```text
BLOCKER_IMPORT:
  HS-01, HS-02, HS-03, HS-04, HS-05, HS-06, HS-07, HS-08, HS-09,
  HS-10, HS-11, HS-12, HS-14..HS-28, HS-29 (verifier), HS-30, HS-31

BLOCKER_APP:
  HS-13, HS-32, HS-33

NON_BLOCKER_RELEASE:
  HS-34

EVIDENCE:
  HS-35
```

## 4. Non-blockers that are sometimes mistaken for blockers

| Item | Import effect | Correct classification |
|---|---|---|
| QA Realtime evidence conflict | None on writes | Resolved; package reconciled and certified |
| Application consumption 4/4 FAIL | None on writes | `BLOCKER_APP` |
| G0 `STILL_OPEN` | None on writes | `NON_BLOCKER_RELEASE` |
| Public switch not authorized | None on writes | `NON_BLOCKER_RELEASE` |
| Existing unrelated Production messages | Allowed | Not a stop; verifier checks they are unchanged |
| `rooms.is_public` absent | Blocks **operational room certification**, therefore the import under the strict sequence | `BLOCKER_IMPORT` via `PRINCIPAL_PRODUCTION_OPERATIONAL_CERTIFIED` |
| Realtime publication not executed | None on writes | `BLOCKER_APP` |

## 5. Stop rule

A triggered stop ends the run. The operator records the code, the step, the
observed value, and the artifact used. The operator does not:

- retry with a different batch id to bypass a collision;
- delete or patch rows to make a verifier pass;
- apply a guessed schema or policy;
- reuse RUN1 as if it were RUN2;
- treat a QA pass as Production authorization.
