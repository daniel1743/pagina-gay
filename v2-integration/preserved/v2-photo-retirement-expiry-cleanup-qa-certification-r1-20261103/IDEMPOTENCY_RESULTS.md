# IDEMPOTENCY_RESULTS — Case 7

**Result: PASS.**

The exact same `--sweep --apply --profile <A> --older-than-minutes 0
--purge-retired` was executed a second time, on the same synthetic artifact.

## Before / after

| Measure | Before re-run | After re-run | Identical |
|---|---|---|---|
| Plan actions | — | **0** (`actionsDetail: []`, `skipped: 106`) | — |
| Applied results | — | **`[]`** | — |
| DB rows (`profile_photo_versions` for A) | hash `384ff77b…` | hash `384ff77b…` | **yes** |
| Object state (4 artifacts) | hash `ddae24d0…` | hash `ddae24d0…` | **yes** |
| Synthetic reveal events (`actor in A,B`) | 7 | 7 | **yes** |
| V1 `state` | `retired` | `retired` | **yes** |
| V2 `state` | `ready` | `ready` | **yes** |

The second sweep’s full report:

```json
{
  "versions": 69, "objects": 13, "complete": true,
  "candidateCounts": { "retired_with_objects": 9, "...": "..." },
  "findings": 108,
  "plan": { "actions": 0, "skipped": 106, "actionsDetail": [] }
}
{ "event": "sweep.applied", "results": [] }
```

## Why it is idempotent

1. `planDelete` looks up the object in the current listing; the V1 original is
   already gone, so no action is planned (`maintenance.ts`, `byPath.get(...)`
   returns `undefined` → return).
2. The V1 row is still `retired` and still claims a `blurred_path`; the planner
   never plans deletion of a derivative.
3. `livePaths` still contains V2’s original and derivative; no live path can be
   planned for deletion.
4. No trigger fires: no relevant row changes state, so no audit events are
   inserted.

## Explicit checks

| # | Check | Result |
|---|---|---|
| 1 | No foreign deletion (actions 0) | PASS |
| 2 | No duplicate event explosion (7 → 7) | PASS |
| 3 | No resurrected version (V1 stays retired) | PASS |
| 4 | No active-state corruption (V2 stays ready, single active) | PASS |
| 5 | No object drift (hash identical) | PASS |
