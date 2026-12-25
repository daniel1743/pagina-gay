# Failure and rollback matrix

**Rule:** fail closed, stop, preserve evidence. No automatic retry loop. No
generic mass `DELETE`. No silent repair.

A rollback is a separate authorized operation, never an automatic reaction. In
this preparation gate no rollback is executed and no Production write exists.

---

## 1. Failure modes

### `NO_WRITE_FAILURE`

**When:** any abort before the first write — target guard, environment, batch id,
dependency certificate, Owner authorization, corpus hash, plan validation, state
classification, collision, partial prior batch, duplicate remote id, transport
construction, read-only precheck failure.

**SAFE_ACTION:** stop. Emit the abort code and phase
(`ABORT_BEFORE_NETWORK`). Do not write. Do not retry automatically. Do not
construct a write transport if the failure occurred earlier.

**MANUAL_REVIEW_REQUIRED:** no for a single expected guard failure; yes if the
same guard fails repeatedly or the cause is unexplained.

**ROLLBACK:** `ROLLBACK_NOT_ALLOWED` (nothing was written).

---

### `PARTIAL_BATCH_FAILURE`

**When:** a write request fails after some inserts or updates succeeded, or the
process aborts during `EXECUTE_WRITE` / reply resolution / ledger upsert.

**SAFE_ACTION:**

1. stop immediately; no further writes;
2. write a failure receipt (if the receipt path is still writable) recording
   phase, batch, applied counts, and abort code;
3. do **not** run RUN2;
4. do **not** delete anything;
5. capture, read-only, the exact rows currently bound to the batch
   (`import_batch`, `room_id`, `legacy_source`, `legacy_message_id`);
6. hand the evidence to manual review.

**MANUAL_REVIEW_REQUIRED:** yes.

**ROLLBACK:** `ROLLBACK_NOT_ALLOWED_AUTOMATICALLY`. A batch-scoped reversal may
be *proposed* only after review and a separate Owner authorization. It must use
exact batch predicates, never a generic mass delete. See §2.

---

### `FULL_BATCH_VERIFIER_FAILURE`

**When:** all 500 rows were applied but the post-import verifier returns `FAIL`.

**SAFE_ACTION:**

1. stop; do not run RUN2;
2. preserve the verifier output and the pre snapshot;
3. do not delete or "repair" failing rows;
4. classify the failed checks (writes outside batch, profile change, OPIN change,
   broken reply, ledger gap, fake author, timestamp drift);
5. manual review decides whether a batch-scoped reversal is justified.

**MANUAL_REVIEW_REQUIRED:** yes.

**ROLLBACK:** `ROLLBACK_NOT_ALLOWED_AUTOMATICALLY`; a reviewed batch-scoped
reversal requires separate authorization.

---

### `IDEMPOTENCY_FAILURE`

**When:** RUN2 does not match the RUN2 contract — e.g. unexpected inserts,
updates ≠ 500, a third run attempt, a prior receipt that is not a valid RUN1
`PASS`, or a hash mismatch in the prior receipt.

**SAFE_ACTION:**

1. stop; never run a third time (`THIRD_RUN_FORBIDDEN`);
2. do not "fix" counts, do not re-run with a different batch id;
3. preserve the prior receipt, the new attempt, and the exact remote state;
4. manual review.

**MANUAL_REVIEW_REQUIRED:** yes.

**ROLLBACK:** `ROLLBACK_NOT_ALLOWED` for the idempotency defect itself. Any data
reversal is a separate reviewed decision.

---

### `COLLISION_FAILURE`

**When:** `LEGACY_ID_BOUND_TO_OTHER_BATCH`, `REMOTE_DUPLICATE_LEGACY_ID`,
`REMOTE_STATE_LEGACY_ID_UNEXPECTED`, or `WRITE_BOUNDARY_ROOM_REJECTED`.

**SAFE_ACTION:**

```
STOP. No reasignar. No reparar manualmente.
```

Do not reassign a legacy id, merge rows, rewrite `import_batch`, or move a row
between rooms. Capture the colliding keys (hashed/safe) and hand them to manual
review. The correct response is an ownership decision, not an automatic repair.

**MANUAL_REVIEW_REQUIRED:** yes.

**ROLLBACK:** `ROLLBACK_NOT_ALLOWED` (this failure occurs before a write).

---

## 2. Rollback policy (prepared, not executed)

If a future authorized window ever requires reversal of the batch:

- it is a **separate gate with separate Owner authorization**;
- it targets only rows where
  `legacy_source = 'firebase' AND import_batch = '<authorized batch>' AND room_id = 'principal'`
  and the exact 500 `legacy_message_id` values;
- it previews the count and the exact ids before any delete;
- it does not touch unrelated messages, other rooms, profiles, auth, OPIN, Photo,
  Storage, or reports;
- it handles the corresponding 500 `import_ledger` rows explicitly;
- it records a reversal receipt and a post-reversal verification;
- it never uses `DELETE FROM messages` without the batch predicate, and never
  uses a generic "delete all historical" or "delete all principal" rule.

This package prepares the policy only. It contains no delete method, no delete
CLI flag, and no reversal script.

## 3. Receipt and evidence rules

- Execute receipts are created with `flag: "wx"`; an existing receipt is never
  overwritten (`OUTPUT_EXISTS` / receipt collision abort).
- Failure receipts record the phase and code, not row bodies.
- Remote response bodies are not surfaced; only status and a sanitized remote
  code are recorded.
- No credential, token, or PII is written to any receipt.

## 4. Current state

| Item | Value |
|---|---|
| Rollback executed | **NO** |
| Mass delete prepared | **NO** |
| Production write | **NO** |
| Failure matrix tested offline | **YES** (collision, partial, duplicate, third run, verifier fail) |
