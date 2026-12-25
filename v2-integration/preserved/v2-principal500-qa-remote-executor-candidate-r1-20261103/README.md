# V2_PRINCIPAL500_QA_REMOTE_EXECUTOR_CANDIDATE_R1

**Gate:** `V2_PRINCIPAL500_QA_REMOTE_EXECUTOR_CANDIDATE_R1`
**Date:** 2026-11-03
**Mode:** LOCAL / OFFLINE / CANDIDATE ONLY
**Verdict:** `PRINCIPAL500_QA_EXECUTOR_CANDIDATE_READY`
**Blocked by:** `REMOTE_QA_FOUNDATION_NOT_CERTIFIED`
**Next exact action:** `WAIT_FOR_MORADO_FOUNDATION_CERTIFICATION`

This package contains a **candidate remote executor** for the Principal500
import. It is not an approval to import. No QA or Production system was
contacted, read or written by this gate.

```text
QA_CHANGED          = NO
PRODUCTION_CHANGED  = NO
SQL_EXECUTED        = NO
IMPORT_EXECUTED     = NO
DEPLOY              = NO
PUSH                = NO
NETWORK_DURING_TESTS = 0
REMOTE_WRITES       = 0
FAKE_USERS          = 0
FABRICATED_UUIDS    = 0
```

---

## 1 · Continuation basis

The previous session was interrupted by `API Error 422` after writing the
executor. The exact interrupted bytes are preserved as:

```text
principal500-qa-import-executor.INTERRUPTED_SNAPSHOT.mjs
bytes  = 41931
lines  = 1141
sha256 = e78740fe5ab7f8b581fa4c4d5f9bea37eeef9d2b9e425e22d7b6e2b94f9f98a8
```

The artifact was **not truncated** and was **not restarted**. Audit:
`INTERRUPTED_ARTIFACT_AUDIT.md`. Five logic defects found during the audit
(D01–D05) were corrected in the working candidate and are covered by tests.

Working candidate:

```text
principal500-qa-import-executor.mjs
bytes  = 44076
lines  = 1181
sha256 = 8c2773a6220d3349c88a75ea58359be7907d8d8e1a58fb702490a6dea6d8ec3f
```

Test suite:

```text
EXECUTOR_TESTS.mjs
bytes  = 29128
lines  = 839
sha256 = cabd4e42e41a8d429bbd1eea791956973341910dce909ec62930033429fdc51d
```

Exact final checksums are in `SHA256SUMS.txt`; if any file changes, that file
must be regenerated.

---

## 2 · Package contents

| File | Purpose |
|---|---|
| `README.md` | This document |
| `INTERRUPTED_ARTIFACT_AUDIT.md` | Mandatory audit of the interrupted artifact |
| `principal500-qa-import-executor.INTERRUPTED_SNAPSHOT.mjs` | Exact interrupted bytes (evidence only; never executed) |
| `principal500-qa-import-executor.mjs` | Candidate executor |
| `EXECUTOR_TESTS.mjs` | Offline test suite T01–T22 |
| `TARGET_GUARDS.md` | Target / Production rejection |
| `FOUNDATION_GUARD.md` | Exact foundation certificate requirement |
| `HASH_GUARDS.md` | Adapter / input / OPIN / plan hash guards |
| `BATCH_CONTRACT.md` | Plan, batch and author policy |
| `FK_RESOLUTION.md` | 33 legacy reply → UUID resolutions |
| `WRITE_BOUNDARY.md` | Allowed and forbidden writes |
| `DRY_RUN_EVIDENCE.md` | Reproducible dry-run and test evidence |
| `POST_IMPORT_INTEGRATION.md` | Future execute sequence and verifier |
| `STATIC_SAFETY_AUDIT.md` | Static scan of the executor |
| `STATUS.json` | Machine-readable gate status |
| `SHA256SUMS.txt` | Checksums of every packaged artifact |

---

## 3 · How to reproduce

```bash
cd preserved/v2-principal500-qa-remote-executor-candidate-r1-20261103
node --check principal500-qa-import-executor.mjs
node --check EXECUTOR_TESTS.mjs
node EXECUTOR_TESTS.mjs
sha256sum -c SHA256SUMS.txt
```

Expected:

```text
SUMMARY total=22 passed=22 failed=0
NETWORK_CALLS=0
REMOTE_WRITES=0
FAKE_USERS=0
FABRICATED_UUIDS=0
```

The suite is offline. It replaces `globalThis.fetch` with a throwing spy,
uses an in-memory fake transport, and writes fixtures only to a temporary
directory that is removed at the end.

---

## 4 · Trust boundaries

```text
Authoritative adapter (unchanged):
CANONICAL_TO_RUNNER_ADAPTER.mjs
sha256 = f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d

Authoritative transformed chat input:
runner-input.chat.principal500.json
sha256 = 1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368

Authoritative empty OPIN input (exactly 3 bytes, `[]\n`):
runner-input.opin.empty.json
sha256 = 37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570

Authoritative RUN 1 plan:
run1/migration-plan.json
sha256 = 8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2
```

R2 runbook was not reopened or modified:
`V2_PRINCIPAL500_QA_IMPORT_FINAL_RUNBOOK_R2` remains
`PRINCIPAL500_QA_IMPORT_RUNBOOK_READY`.

---

## 5 · Execution status

The CLI has two modes:

- `--dry-run`: runs target, environment, foundation, hash and plan guards;
  builds the batch; resolves the 33 replies; contacts nothing.
- `--execute`: additionally requires `--confirm-batch` equal to `--batch-id`
  and `SUPABASE_SERVICE_ROLE_KEY`. It is implemented but **must not be used**
  until the foundation is certified and the owner authorizes the import.

Current blocking evidence, reproduced by this gate:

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

`REMOTE_QA_FOUNDATION` is owned by MORADO. No report named
`REMOTE_QA_FOUNDATION_CERTIFIED_CLEAN` exists in the current workspace, so the
status remains `NOT_CERTIFIED`. A historical README claiming certification is
not evidence.

**Named boundary.** A legacy ID already bound to a *different* `import_batch`
aborts with `LEGACY_ID_BOUND_TO_OTHER_BATCH`; the candidate deliberately does
not update across batches. The R2 second-run path uses the same batch ID and is
fully supported (`0 inserts / 500 updates`). A cross-batch collision requires
operator resolution before import. This is a fail-closed boundary, not an
unimplemented guard.

---

## 6 · Non-actions

This gate did not:

- contact QA or Production;
- read Production;
- execute SQL or the import;
- modify the adapter, corpus, plan or R2 runbook;
- create users, profiles or UUIDs;
- deploy or push.

**STOP.** The only permitted next action is to wait for MORADO's foundation
certification, then re-run this candidate's dry run against the certified
remote state under a separate authorization gate.
