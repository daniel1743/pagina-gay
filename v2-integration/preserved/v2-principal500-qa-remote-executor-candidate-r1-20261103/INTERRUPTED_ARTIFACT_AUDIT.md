# INTERRUPTED_ARTIFACT_AUDIT

**Gate:** `V2_PRINCIPAL500_QA_REMOTE_EXECUTOR_CANDIDATE_R1`
**Date:** 2026-11-03
**Mode:** LOCAL / OFFLINE / CANDIDATE ONLY
**Cause of interruption:** `API Error 422` during the previous session, after the
executor file was written.

---

## 1 · Required audit fields

```text
EXECUTOR_FOUND =
YES
preserved/v2-principal500-qa-remote-executor-candidate-r1-20261103/principal500-qa-import-executor.mjs

EXECUTOR_BYTES =
41931

EXECUTOR_SHA256 =
e78740fe5ab7f8b581fa4c4d5f9bea37eeef9d2b9e425e22d7b6e2b94f9f98a8

SYNTAX_VALID =
YES  (node --check, exit 0)

TRUNCATED =
NO

INCOMPLETE_SECTIONS =
- EXECUTOR_TESTS.mjs ..................... MISSING
- README.md .............................. MISSING
- TARGET_GUARDS.md ....................... MISSING
- FOUNDATION_GUARD.md .................... MISSING
- HASH_GUARDS.md ......................... MISSING
- BATCH_CONTRACT.md ...................... MISSING
- FK_RESOLUTION.md ....................... MISSING
- WRITE_BOUNDARY.md ...................... MISSING
- DRY_RUN_EVIDENCE.md .................... MISSING
- POST_IMPORT_INTEGRATION.md ............. MISSING
- STATUS.json ............................ MISSING
- SHA256SUMS.txt ......................... MISSING
- Executor body .......................... COMPLETE (1141 lines, top-level
  entrypoint closes correctly, no TODO/FIXME/merge-conflict markers)

SAFE_TO_CONTINUE =
YES
```

The executor body is **not truncated and not corrupt**. The interruption left
the package without its test suite, documentation, status and checksums. Work
resumes from this exact file; the file was not deleted or restarted.

---

## 2 · Preservation

The exact interrupted bytes were copied before any edit:

```text
principal500-qa-import-executor.INTERRUPTED_SNAPSHOT.mjs
bytes  = 41931
lines  = 1141
sha256 = e78740fe5ab7f8b581fa4c4d5f9bea37eeef9d2b9e425e22d7b6e2b94f9f98a8
```

The working candidate (`principal500-qa-import-executor.mjs`) continues from
that snapshot. The snapshot is evidence only and is never executed.

---

## 3 · Section-by-section review of the 1141 lines

| Lines | Section | State at interruption |
|---:|---|---|
| 1–23 | Header / hard rules | COMPLETE |
| 25–51 | Imports and frozen `CONTRACT` | COMPLETE |
| 53–105 | Helpers (`safeRef`, `sha256File`, `readJsonFile`) | COMPLETE |
| 107–158 | Target, environment and foundation guards | COMPLETE |
| 160–182 | File-hash guards (adapter, chat, OPIN, plan) | COMPLETE |
| 184–327 | Plan validation (rows, room, OPIN, replies, PII) | COMPLETE |
| 329–415 | Author map and batch construction | COMPLETE but see D02 |
| 417–462 | Dry run | COMPLETE but see D04 |
| 464–485 | Preflight orchestration | COMPLETE |
| 487–690 | PostgREST transport | COMPLETE |
| 692–707 | Room fingerprinting | COMPLETE |
| 709–809 | Apply batch / idempotency / FK resolution | COMPLETE but see D03 |
| 811–919 | Post-import verification | COMPLETE but see D01 |
| 921–1012 | CLI argument parser | COMPLETE |
| 1014–1141 | CLI main and abort serialization | COMPLETE |

No section was cut mid-statement. `node --check` passes; the final line closes
the top-level entrypoint.

---

## 4 · Defects found during the audit (corrected in the candidate)

These are logic defects, not interruption damage. Each is corrected in the
working candidate and covered by a test.

### D01 · `REPLIES_OUTSIDE_BATCH` compared the wrong identifier space

`verifyPostImport()` compared `reply_to_id` (a remote UUID) against a set of
`legacy_message_id` values. All 33 resolved replies would therefore have been
counted as "outside the batch", making a correct import fail verification.

**Correction:** build a separate set of remote row `id` values and compare
`reply_to_id` against it. Legacy-ID uniqueness continues to use the legacy-ID
set.

### D02 · Plan `author_id` was trusted without an authoritative map

`buildBatch()` accepted `op.author_id` directly when no authoritative map
entry existed. The R2 author policy requires `author_id = NULL` unless an
authoritative map supplies the UUID. Trusting an unprovenanced plan UUID is a
fabricated-UUID path.

**Correction:** a non-null `op.author_id` without an authoritative map entry
now aborts with `AUTHOR_ID_WITHOUT_AUTHORITATIVE_MAP`. Only the map declared
`authoritative: true` may supply a UUID.

### D03 · Preexisting-row update did not re-check the room

`applyBatch()` verified that an existing row belonged to the same
`import_batch`, but did not verify its `room_id` before patching it. A row
carrying the same legacy ID in another room would have been mutated.

**Correction:** before any update, the existing row must have
`room_id = principal`; otherwise `WRITE_BOUNDARY_ROOM_REJECTED`. The same check
is repeated on the post-write read.

### D04 · Dry-run reported guards as PASS without evidence

`runDryRun()` emitted hardcoded `PASS` values for target, foundation and hash
guards even when called directly without preflight. The CLI did run the guards,
but the function's output was not evidence-bound.

**Correction:** `runDryRun()` now runs `validatePlan()` itself and reports
preflight evidence as `NOT_PROVIDED` unless the CLI passes the actual preflight
result. It never asserts a guard passed without evidence.

### D05 · Second-run PRE snapshot counted the batch against itself

`preSnapshot()` captured `room_counts` for the whole room, including any rows
already written by this batch. On RUN 2, `verifyPostImport()` compared that
count with the POST count excluding the batch, so a correct idempotent rerun
would report `PREEXISTING_PRINCIPAL_CHANGED = true` and verdict `FAIL`.

**Correction:** the PRE snapshot now also records
`excluding_batch_room_counts`, and the verifier compares preexisting rows with
preexisting rows. T18 now runs the full first-run and second-run
`preSnapshot → applyBatch → verifyPostImport` sequence and requires verdict
`PASS` on both.

---

## 5 · What was NOT changed

- The certified adapter was not modified.
  `CANONICAL_TO_RUNNER_ADAPTER.mjs` SHA-256 verified as
  `f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d`.
- The R2 runbook package was not modified
  (`V2_PRINCIPAL500_QA_IMPORT_FINAL_RUNBOOK_R2`, verdict
  `PRINCIPAL500_QA_IMPORT_RUNBOOK_READY`).
- No corpus file, plan file, SQL file, credential or environment file was read,
  written or executed by this audit.
- `QA_NETWORK_WRITE = NO`, `QA_MUTATION = NO`, `PRODUCTION_READ = NO`,
  `PRODUCTION_WRITE = NO`, `SQL_EXECUTION = NO`, `IMPORT_EXECUTION = NO`,
  `FIREBASE = NO`, `DEPLOY = NO`, `PUSH = NO`.

---

## 6 · Conclusion

```text
INTERRUPTED_ARTIFACT_VALID = YES
CONTINUATION_BASIS         = principal500-qa-import-executor.INTERRUPTED_SNAPSHOT.mjs
EXECUTOR_REPAIRED_IN_PLACE = YES (D01–D05, same file)
PACKAGE_COMPLETED          = YES
```
