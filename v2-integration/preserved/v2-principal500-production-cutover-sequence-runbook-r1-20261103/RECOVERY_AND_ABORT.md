# RECOVERY AND ABORT

**Gate:** `V2_PRINCIPAL500_PRODUCTION_CUTOVER_SEQUENCE_RUNBOOK_R1`
**Policy source:** existing `FAILURE_AND_ROLLBACK_MATRIX.md`,
`COLLISION_AND_IDEMPOTENCY_CONTRACT.md`, and the executor's abort output.
No recovery action in this document is authorized by this runbook.

## 1. Abort rule

```text
FAIL CLOSED.
STOP THE SEQUENCE.
PRESERVE EVIDENCE.
NO AUTOMATIC RETRY.
NO AUTOMATIC REPAIR.
NO DELETE.
NO ALTERNATE BATCH.
NO THIRD RUN.
```

A rollback is a separate authorized operation. It is never an automatic
reaction to a failed check.

## 2. Abort phases

The existing executor uses five phases:

```text
PREFLIGHT
EXECUTE_READ
EXECUTE_WRITE
POST_VERIFY
RECEIPT
```

Its abort output distinguishes:

| Phase | Reported status | Production write attempted? | Meaning |
|---|---|---|---|
| `PREFLIGHT`, `DRY_RUN` | `ABORT_BEFORE_NETWORK` | No | Nothing was written |
| `EXECUTE_READ` | `ABORT_DURING_EXECUTION` | No (read-only phase) | Remote read occurred; no write by this phase |
| `EXECUTE_WRITE` | `ABORT_DURING_EXECUTION` | Yes / possibly | Some writes may have succeeded |
| `POST_VERIFY` | `ABORT_DURING_EXECUTION` | Yes | Full batch may be applied |
| `RECEIPT` | `ABORT_DURING_EXECUTION` | Yes | Writes done; receipt step failed |

For write phases the existing output sets:

```text
production_changed = POSSIBLY_CHANGED_REQUIRES_MANUAL_REVIEW
manual_review_required = true
```

## 3. Evidence capture on abort

The executor writes a receipt only at the end of a completed run. On abort it
emits a structured abort object to stderr and exits `78`; it does **not** write
a failure receipt automatically.

Required operator action:

1. preserve stdout and stderr verbatim;
2. preserve the phase, abort code, and detail;
3. preserve the batch id, target ref, run kind, and prior receipt hash;
4. capture the exact batch-bound rows read-only;
5. do not write a “corrected” receipt;
6. hand the evidence to manual review.

The existing matrix asks for a failure receipt; the current executor does not
emit one. Treat the abort JSON plus the preserved console log as the failure
record, and record any additional incident note outside the executor.

## 4. Failure modes and recovery

### 4.1 Abort before any write — `NO_WRITE_FAILURE`

Examples: target guard, environment, batch id, dependency certificate, Owner
authorization, corpus hash, plan validation, state classification, collision,
partial prior batch, duplicate remote id, transport construction, precheck
failure.

```text
SAFE_ACTION = STOP
ROLLBACK = ROLLBACK_NOT_ALLOWED (nothing written)
RETRY = only after the cause is corrected and a new authorized run is approved
```

Do not construct a write transport if the failure occurred earlier.

### 4.2 Abort during `EXECUTE_WRITE` — `PARTIAL_BATCH_FAILURE`

Some inserts, reply PATCHes, or ledger upserts may have succeeded.

```text
SAFE_ACTION:
  1. stop immediately; no further writes
  2. do not run RUN2
  3. do not delete or patch anything
  4. read-only capture the rows bound to:
       import_batch = authorized batch
       room_id = principal
       legacy_source = firebase
       legacy_message_id in the expected 500
  5. capture the ledger rows for the same batch
  6. manual review
ROLLBACK = NOT_ALLOWED_AUTOMATICALLY
```

A partial batch is not completed by a second run. `PARTIAL_PRIOR_BATCH_STATE`
blocks RUN1 and RUN2 until review resolves the state.

### 4.3 Full batch applied, verifier `FAIL` — `FULL_BATCH_VERIFIER_FAILURE`

```text
SAFE_ACTION:
  1. stop; do not run RUN2
  2. preserve verifier output and pre snapshot
  3. do not delete or “repair” failing rows
  4. classify the failed checks
  5. manual review
ROLLBACK = NOT_ALLOWED_AUTOMATICALLY
```

A verifier failure after RUN1 is not a reason to run RUN2. RUN2 is only for a
first-run PASS.

### 4.4 RUN2 idempotency failure — `IDEMPOTENCY_FAILURE`

Examples: unexpected inserts, updates ≠ 500, third run attempt, invalid prior
receipt, prior hash mismatch.

```text
SAFE_ACTION:
  1. stop
  2. never run a third time (THIRD_RUN_FORBIDDEN)
  3. do not “fix” counts
  4. do not use a different batch id to bypass the state
  5. preserve the prior receipt, the attempt, and remote state
  6. manual review
ROLLBACK = ROLLBACK_NOT_ALLOWED for the idempotency defect itself
```

### 4.5 Collision failure — `COLLISION_FAILURE`

Examples: `LEGACY_ID_BOUND_TO_OTHER_BATCH`,
`REMOTE_DUPLICATE_LEGACY_ID`, `REMOTE_STATE_LEGACY_ID_UNEXPECTED`,
`WRITE_BOUNDARY_ROOM_REJECTED`.

```text
STOP. No reasignar. No reparar manualmente.
```

Do not reassign a legacy id, merge rows, rewrite `import_batch`, or move a row
between rooms. Capture safe/hashed keys and hand them to manual review. The
correct response is an ownership decision.

### 4.6 Schema or security step failure

| Step | Failure | Recovery path |
|---|---|---|
| M01 `rooms.is_public` | Verifier fails | Use existing `M01_ROLLBACK.sql` only under separate authorization; if rollback would drop populated state, stop for manual review |
| M02 `messages` compatibility | Verifier fails | Use existing `M02_ROLLBACK.sql` only under separate authorization; rollback is blocked if new columns contain values |
| RLS/grants | Verifier fails or unexpected policy | Use existing `PRODUCTION_RLS_GRANTS_ROLLBACK.sql` only under separate authorization; grants may require manual review |
| Realtime publication | Verifier fails or `FOR ALL TABLES` | Use existing `PRODUCTION_REALTIME_PUBLICATION_ROLLBACK.sql` only under separate authorization; manual review required |
| Catalog capture | Incomplete or unexpected | Re-run read-only capture; do not apply guessed DDL |

No schema or security rollback is executed by this runbook.

### 4.7 Application smoke failure

Smoke is not runnable until the application dependency and Realtime contract are
certified. If smoke is later authorized and fails:

```text
STOP. Roll back the synthetic smoke rows by exact id only.
Do not touch the 500 imported rows.
Do not authorize public traffic.
```

## 5. Batch-scoped reversal policy (prepared, not executed)

If a future authorized window requires reversal:

- it is a separate gate with separate Owner authorization;
- it targets only rows where:

```text
legacy_source = 'firebase'
import_batch = '<authorized batch>'
room_id = 'principal'
legacy_message_id IN (<the exact 500>)
```

- it previews the exact count and ids before any delete;
- it handles the corresponding 500 `import_ledger` rows explicitly;
- it does not touch unrelated messages, other rooms, profiles, auth, OPIN,
  Photo, Storage, or reports;
- it records a reversal receipt and a post-reversal verifier;
- it never uses `DELETE FROM messages` without the batch predicate;
- it never uses “delete all historical” or “delete all principal”.

This package contains no delete method, no delete flag, and no reversal script.

## 6. Recovery does not include

| Action | Allowed? |
|---|---|
| Automatic retry | No |
| Re-running RUN1 with the same batch | No |
| Running RUN2 after a failed RUN1 verifier | No |
| Third run | No |
| Alternate batch to bypass collision | No |
| Mass delete | No |
| Manual row edit to satisfy verifier | No |
| Reassigning legacy ids | No |
| Guessing a schema migration | No |
| Widening the write boundary | No |
| Treating a rollback as authorization to deploy | No |

## 7. Current state

```text
WRITES_ATTEMPTED        = 0
ROLLBACK_EXECUTED       = NO
MASS_DELETE_PREPARED    = NO
FAILURE_RECEIPT_AUTO    = NO (executor emits abort JSON; operator preserves it)
RECOVERY_PATHS          = DOCUMENTED_ONLY
PUBLIC_SWITCH           = NOT_AUTHORIZED
```
