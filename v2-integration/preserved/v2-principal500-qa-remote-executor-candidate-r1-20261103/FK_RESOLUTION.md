# FK_RESOLUTION

**Status:** `FK_RESOLUTION_READY`
**Expected:** `33/33` replies resolved inside the same batch.

---

## 1 · Problem

The RUN 1 plan preserves `legacy_reply_to_id` and
`reply_resolution = resolved`, but it does not contain the remote UUID FK.
The executor must translate:

```text
legacy_message_id -> messages.id (UUID)
```

only after the 500 rows exist remotely. The plan never contains a fabricated
UUID.

---

## 2 · Validation before any network

`validatePlan()` builds the set of all 500 legacy IDs and requires, for every
operation with `legacy_reply_to_id`:

```text
reply_resolution      = resolved
legacy_reply_to_id    ∈ {500 legacy ids in this batch}
legacy_reply_to_id   != legacy_id          (no self-reply)
```

It then requires exactly 33 such operations.

Abort codes:

| Condition | Code |
|---|---|
| unresolved reply | `FK_RESOLUTION_FAILURE` |
| parent outside the corpus | `FK_RESOLUTION_FAILURE` |
| self-reply | `FK_RESOLUTION_FAILURE` |
| resolved count ≠ 33 | `REPLY_COUNT_MISMATCH` |
| plan declares unresolved replies | `FK_RESOLUTION_FAILURE` |

These checks happen before `createPostgrestTransport()`.

---

## 3 · Resolution after insert

`applyBatch()` performs:

1. insert the missing rows;
2. re-select the 500 rows by legacy ID;
3. require exactly 500 unique remote UUIDs;
4. build `legacy_id -> remote UUID`;
5. for each of the 33 replies:
   - parent UUID must exist → else `FK_RESOLUTION_FAILURE`;
   - child UUID must exist → else `FK_RESOLUTION_FAILURE`;
   - parent UUID must differ from child UUID → else `FK_RESOLUTION_FAILURE`;
6. `PATCH /messages?id=eq.<child UUID>` with `reply_to_id = <parent UUID>`.

Only a single row is patched per call, selected by a validated UUID.

---

## 4 · Identifier-space separation (audit fix D01)

`reply_to_id` is a **remote UUID**. `legacy_message_id` is a legacy string.
They are different identifier spaces.

The interrupted verifier compared `reply_to_id` against the legacy-ID set,
which would have marked all 33 correct replies as "outside the batch". The
candidate keeps two sets:

```text
legacyIds     -> legacy_message_id uniqueness and duplicates
remoteIdSet   -> rows[].id, used only for reply_to_id membership
```

Post-import check: `REPLIES_OUTSIDE_BATCH = 0`.

---

## 5 · Post-import verification

`verifyPostImport()` requires:

```text
REPLIES_RESOLVED          = 33
SELF_REPLIES              = 0
REPLIES_OUTSIDE_BATCH     = 0
```

Any failure makes the post-import verdict `FAIL` and points the operator to
`ROLLBACK_CLEANUP_PLAN.md`.

---

## 6 · Test coverage

| Test | Assertion |
|---|---|
| T14 | All 33 replies resolve; each child points to its parent's remote UUID |
| T15 | A missing parent aborts with `FK_RESOLUTION_FAILURE` |
| T17 | Preexisting rows outside the batch/room are never patched |
