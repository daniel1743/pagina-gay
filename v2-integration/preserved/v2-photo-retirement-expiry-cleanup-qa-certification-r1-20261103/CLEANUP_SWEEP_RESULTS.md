# CLEANUP_SWEEP_RESULTS — Case 6

**Result: PASS.**

The real worker was used in both modes. Every run was **profile-scoped to
OWNER_A** and used `--older-than-minutes 0` (authorised only for synthetic QA
fixtures). No global purge was run and the queue was never drained.

## Baseline

Before any sweep, four synthetic objects existed:

| Object | Status |
|---|---|
| V1 original `profile-original/<A>/1e105296…/original.jpg` | 200, 458 386 bytes |
| V1 blurred `profile-blurred/<A>/1e105296…/blurred.webp` | 200, 1 974 bytes |
| V2 original `profile-original/<A>/f03fe7cc…/original.jpg` | 200, 458 386 bytes |
| V2 blurred `profile-blurred/<A>/f03fe7cc…/blurred.webp` | 200, 1 974 bytes |

DB: V1 `retired`, V2 `ready`.

## Run 1 — default sweep (no flags beyond `--sweep --apply --profile A --older-than-minutes 0`)

```json
{
  "versions": 69, "objects": 14, "complete": true,
  "candidateCounts": {
    "db_row_without_object": 32, "object_without_db_row": 1,
    "original_without_derivative": 1, "derivative_without_live_version": 1,
    "stale_processing": 0, "failed_with_residual_objects": 0,
    "retired_with_objects": 9, "inconsistent_path": 64
  },
  "findings": 108,
  "plan": { "actions": 0, "skipped": 107, "actionsDetail": [] }
}
```

- **0 actions.** `retired_with_objects` findings exist (9 across QA, including
  our V1), but for a retired version the planner records
  `retired sin regla de purga` (`maintenance.ts:171`) unless the operator opts
  in; findings belonging to other profiles are recorded as
  `hallazgo de otro perfil` and never planned.
- DB rows and all four objects unchanged (rows hash and objects hash identical
  before/after).
- This is the **product default**: retirement does not delete anything.

## Run 2 — explicit operator opt-in `--purge-retired`

```json
{
  "actions": 1,
  "actionsDetail": [{
    "kind": "delete_object",
    "bucket": "profile-original",
    "path": "8e18f79e-…/1e105296-e1b3-48fb-a501-b95f1b370425/original.jpg",
    "profileId": "8e18f79e-…",
    "detail": "objeto de versión retired (purga autorizada)"
  }],
  "skipped": 106
}
```

```json
{ "event": "sweep.applied", "results": [ { "ok": true } ] }
```

### After the purge

| Artifact | Result |
|---|---|
| V1 original | **deleted** (eventually HTTP 400) |
| V1 blurred derivative | **retained** — 200 |
| V2 original | **retained** — 200 |
| V2 blurred derivative | **retained** — 200 |
| V1 DB row | still `retired` (no row deletion) |
| V2 DB row | still `ready` |

This is the canonical physical-cleanup contract: **the retired original may be
purged by explicit operator action; the blurred derivative is never purged, and
the DB row is never deleted.** No `DELETE` was demanded where the product does
not define one.

## Storage deletion is asynchronous — named limitation

Immediately after the successful `delete_object`, direct service-role GETs kept
returning the old bytes:

| Sample | Time after delete | Status |
|---|---|---|
| 1–16 | 0 s … ~35 s | 200 (458 386 bytes) |
| 17 | **~37 s** | **400** |

Full sample list in `RETIREMENT_RUN.json`
(`cases.CLEANUP_SWEEP.purge_retired_opt_in.v1_original_absence_propagation`).

Interpretation:

- **Database retirement is immediate** — authorization is denied from the
  instant `photo_set_derivative` commits.
- **Storage object deletion is eventually consistent** at the storage layer.
  The final state is deleted (the cleanup bulk listing no longer contains the
  object, and the GET turns 400), but an operator should not assume
  read-after-delete.
- This cannot extend user access: no user-facing path can obtain a new signed
  URL after retirement, and the only pre-issued URL dies with its own 30 s TTL.

## Assertions

| # | Assertion | Result |
|---|---|---|
| 1 | Default sweep executes successfully | PASS |
| 2 | Default sweep deletes nothing for retired V1 | PASS |
| 3 | Default sweep leaves rows and all four objects untouched | PASS |
| 4 | `--purge-retired` is an explicit opt-in and executes | PASS |
| 5 | It deletes only the retired original; derivative retained | PASS |
| 6 | Active V2 and both DB rows survive | PASS |

## Out of scope

- No `failed`, `pending_upload` or `processing` synthetic rows were created, so
  the `mark_failed` / residual-deletion branches of the planner were not
  exercised. They are not part of the retirement lifecycle.
- No real profile was included in any plan: the worker refuses `--apply`
  without `--profile`, and the planner filters every action by `profileId`.
