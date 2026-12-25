# DRY_RUN_EVIDENCE

**Status:** `DRY_RUN_READY`
**Date:** 2026-11-03
**Node:** v24.21.0
**Mode:** local, offline, no QA/Production contact.

---

## 1 · Test suite — RUN 1

Command:

```bash
node EXECUTOR_TESTS.mjs
```

Output:

```text
T01 PASS wrong target aborts before network
T02 PASS Production ref aborts before network
T03 PASS foundation pending aborts
T04 PASS foundation unknown aborts
T05 PASS adapter SHA mismatch aborts
T06 PASS input SHA mismatch aborts
T07 PASS plan SHA mismatch aborts
T08 PASS row count != 500 aborts
T09 PASS 500 rows accepted
T10 PASS OPIN operation rejected
T11 PASS [] OPIN accepted as empty
T12 PASS unmapped author remains null
T13 PASS no fabricated UUID
T14 PASS 33 replies resolve
T15 PASS missing reply target aborts
T16 PASS unrelated room write rejected
T17 PASS preexisting row mutation rejected
T18 PASS RUN2 = 0 inserts / 500 updates
T19 PASS duplicate inserts = 0
T20 PASS dry-run network calls = 0
T21 PASS no content / PII printed
T22 PASS Production credentials/target cannot be selected
SUMMARY total=22 passed=22 failed=0
NETWORK_CALLS=0
REMOTE_WRITES=0
FAKE_USERS=0
FABRICATED_UUIDS=0
```

Exit code `0`.

T18 additionally exercises the full `preSnapshot → applyBatch →
verifyPostImport` sequence for RUN 1 and RUN 2 against an in-memory transport
with two unrelated preexisting rows. Both verify verdicts are `PASS`, with
`REPLIES_OUTSIDE_BATCH = 0`, `PREEXISTING_PRINCIPAL_CHANGED = false`,
`OTHER_ROOMS_CHANGED = false` and `LEDGER_ROWS = 500`.

---

## 2 · Test suite — RUN 2

Command:

```bash
node EXECUTOR_TESTS.mjs
```

Output is byte-identical to RUN 1:

```text
RUN1_OUTPUT_SHA256 = 063a237131b3261e4d9ba4ca5b8f9aedf417f1cc64ace6417733634ade802c7e
RUN2_OUTPUT_SHA256 = 063a237131b3261e4d9ba4ca5b8f9aedf417f1cc64ace6417733634ade802c7e
OUTPUT_DETERMINISTIC = YES
TESTS_RUN1 = PASS
TESTS_RUN2 = PASS
```

---

## 3 · Real RUN 1 plan, read-only validation

Local authoritative files were read (no network, no writes):

```text
adapter  f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d  MATCH
chat     1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368  MATCH
OPIN     37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570  MATCH
plan     8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2  MATCH
```

`validatePlan()` on the real plan:

```json
{
  "rows": 500,
  "replies": 33,
  "authors_null": 500,
  "authors_mapped": 0
}
```

No message content or display name was printed.

---

## 4 · CLI dry run with the recorded foundation status

The CLI was invoked with the real inputs and a local negative-test
certificate carrying the status actually recorded by R2
(`LOCAL_REPAIRED_CLEAN`). It aborted before reading any hash or opening a
socket:

```json
{
  "status": "ABORT_BEFORE_NETWORK",
  "code": "FOUNDATION_NOT_CERTIFIED",
  "detail": "LOCAL_REPAIRED_CLEAN",
  "remote_execution": false,
  "qa_changed": false,
  "production_changed": false
}
```

```text
CLI_EXIT = 78
NETWORK_CALLS = 0
```

This is the correct behaviour while `REMOTE_QA_FOUNDATION` is not certified.
No `REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN` certificate was created.

---

## 5 · Dry-run core against the real plan

`runDryRun()` was called directly with the real RUN 1 plan. It validates the
plan, builds the batch and resolves the reply plan without creating a
transport. The global `fetch` was replaced by a counting spy.

```json
{
  "mode": "dry-run",
  "target_ref": "lbabocnkvdxjuddbaarn",
  "batch_id": "principal500-evidence-20261103a",
  "preflight": "NOT_PROVIDED",
  "rows": 500,
  "inserts_planned": 500,
  "replies": 33,
  "authors_null": 500,
  "authors_mapped": 0,
  "rooms": ["principal"],
  "guards": {
    "row_count": 500,
    "replies_resolved": 33,
    "opinions_rows": 0,
    "authors_null": 500,
    "authors_mapped": 0
  },
  "remote_execution": false,
  "network_calls": 0,
  "network_attempts": 0
}
```

`preflight` is reported as `NOT_PROVIDED` because the foundation guard cannot
pass today. The function does not claim a guard passed without evidence.

---

## 6 · Dry-run contract

`--dry-run`:

- runs target, environment, foundation, hash and plan guards in the CLI;
- validates the plan again inside `runDryRun()`;
- builds 500 rows and 33 reply mappings;
- never constructs a transport (`transportFactory` is trap-wired and its call
  count is reported as `transport_created`);
- makes zero network calls;
- prints aggregates only, never content or display names.

---

## 7 · Reproducibility

```text
RUN1_TESTS = PASS
RUN2_TESTS = PASS
TESTS_TOTAL = 22
TESTS_FAILED = 0
OUTPUT_DETERMINISTIC = YES
NETWORK_DURING_TESTS = 0
REMOTE_WRITES = 0
```
