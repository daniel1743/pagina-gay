# Local offline tests

**Command:**

```bash
node PRODUCTION_EXECUTOR_TESTS.mjs
```

**Result:** `64/64 PASS`, `NETWORK_CALLS 0`, `PRODUCTION_CONTACTED NO`, exit `0`.

The harness replaces `globalThis.fetch` with a rejecting counter for the whole
run. Any accidental network call fails the test and increments the counter. The
harness uses a mock transport for every apply/verify path and synthetic
certificates for every guard.

No Production or QA request is made. No secret is read. No real batch id is
authorized.

---

## A · Contract and corpus (6/6)

| Test | Result |
|---|---|
| `CONTRACT_TARGET_IS_PRODUCTION` | PASS |
| `GENERATED_BATCH_ID_FORMAT` | PASS |
| `CORPUS_HASH_MATCH` | PASS |
| `CORPUS_TAMPER_DETECTED` | PASS |
| `REAL_PLAN_VALID` | PASS |
| `REAL_BATCH_BUILD` | PASS |

## B · Target, dependencies, authorization (18/18)

| Test | Result |
|---|---|
| `QA_TARGET_REJECTED` | PASS |
| `UNKNOWN_TARGET_REJECTED` | PASS |
| `MISSING_TARGET_REJECTED` | PASS |
| `QA_ENV_REF_REJECTED` | PASS |
| `MISSING_DEPENDENCY_REJECTED` | PASS |
| `DEPENDENCY_WRONG_STATUS_REJECTED` | PASS |
| `DEPENDENCY_EXPIRED_REJECTED` | PASS |
| `MISSING_AUTHORIZATION_REJECTED` | PASS |
| `AUTHORIZATION_TARGET_MISMATCH_REJECTED` | PASS |
| `AUTHORIZATION_BATCH_MISMATCH_REJECTED` | PASS |
| `AUTHORIZATION_RUN_KIND_REJECTED` | PASS |
| `AUTHORIZATION_SECRET_FIELD_REJECTED` | PASS |
| `AUTHORIZATION_CREDENTIAL_MATERIAL_REJECTED` | PASS |
| `BATCH_ID_FORMAT_REJECTED` | PASS |
| `CLI_MODE_REQUIRED` | PASS |
| `CLI_AUTHORIZATION_FLAG_MISSING_REJECTED` | PASS |
| `CLI_QA_TARGET_REJECTED` | PASS |
| `CLI_TARGET_CONFIRMATION_MISMATCH_REJECTED` | PASS |

## C · Plan attacks and author policy (10/10)

| Test | Result |
|---|---|
| `PLAN_499_REJECTED` | PASS |
| `PLAN_501_REJECTED` | PASS |
| `PLAN_DUPLICATE_LEGACY_ID_REJECTED` | PASS |
| `PLAN_BROKEN_REPLY_REJECTED` | PASS |
| `PLAN_FOREIGN_ROOM_REJECTED` | PASS |
| `PLAN_OPIN_ACCIDENTAL_REJECTED` | PASS |
| `PLAN_FAKE_AUTHOR_UUID_REJECTED` | PASS |
| `AUTHOR_MAP_NOT_PRODUCTION_CERTIFIED_REJECTED` | PASS |
| `AUTHOR_MAP_SECRET_FIELD_REJECTED` | PASS |
| `VALID_AUTHOR_MAP_APPLIED` | PASS |

## D · Apply, collision, idempotency (8/8)

| Test | Result |
|---|---|
| `FIRST_RUN_INSERTS_500` | PASS |
| `RUN1_REPEAT_REJECTED` | PASS |
| `RUN2_REQUIRES_PRIOR_RECEIPT` | PASS |
| `RUN2_UPDATES_500_NO_INSERTS` | PASS |
| `THIRD_RUN_FORBIDDEN` | PASS |
| `FOREIGN_BATCH_COLLISION_REJECTED` | PASS |
| `PARTIAL_PRIOR_BATCH_REJECTED` | PASS |
| `REMOTE_DUPLICATE_LEGACY_ID_REJECTED` | PASS |

## E · Precheck (8/8)

| Test | Result |
|---|---|
| `PRECHECK_ZERO_STATE_PASS` | PASS |
| `PRECHECK_EXISTING_UNRELATED_MESSAGES_PASS` | PASS |
| `PRECHECK_RERUN_STATE_PASS` | PASS |
| `PRECHECK_MISSING_CLIENT_ID_FAIL` | PASS |
| `PRECHECK_IS_HISTORICAL_PRESENT_FAIL` | PASS |
| `PRECHECK_QA_TARGET_FAIL` | PASS |
| `PRECHECK_PARTIAL_BATCH_FAIL` | PASS |
| `PRECHECK_FOREIGN_BATCH_FAIL` | PASS |

## F · Verifier (9/9)

| Test | Result |
|---|---|
| `VERIFIER_PASS_FIRST_RUN` | PASS |
| `VERIFIER_PASS_PREEXISTING_MESSAGES` | PASS |
| `VERIFIER_BROKEN_REPLY_FAIL` | PASS |
| `VERIFIER_PROFILE_CHANGE_FAIL` | PASS |
| `VERIFIER_OTHER_ROOM_CHANGE_FAIL` | PASS |
| `VERIFIER_FAKE_AUTHOR_FAIL` | PASS |
| `VERIFIER_MISSING_LEDGER_FAIL` | PASS |
| `VERIFIER_QA_TARGET_REJECTED` | PASS |
| `VERIFIER_VALID_AUTHOR_MAP_PASS` | PASS |

## G · Write boundary and dry run (5/5)

| Test | Result |
|---|---|
| `WRITE_BOUNDARY_FOREIGN_ROOM_REJECTED` | PASS |
| `WRITE_BOUNDARY_PATCH_KEY_REJECTED` | PASS |
| `WRITE_BOUNDARY_LEDGER_BATCH_MISMATCH_REJECTED` | PASS |
| `NO_DELETE_METHOD_EXPOSED` | PASS |
| `DRY_RUN_NO_NETWORK` | PASS |

---

## Outputs

- `LOCAL_TEST_OUTPUT.json` — full results, sections, per-test status, network
  count, `production_contacted:false`.
- `LOCAL_DRY_RUN_OUTPUT.json` — real corpus dry run: 500 rows, 33 replies,
  500 null authors, `network_calls:0`, `transport_created:0`.
- `CORPUS_HASH_VERIFICATION.json` — all four hashes match.

## Scope

These are offline unit/contract tests, not a Production rehearsal. They prove
the guards, the shape of the batch, the collision/idempotency logic, the
precheck/verifier semantics, and the write boundary. They do not prove the
Production schema, RLS, or grants; those remain MORADO-owned blockers.
