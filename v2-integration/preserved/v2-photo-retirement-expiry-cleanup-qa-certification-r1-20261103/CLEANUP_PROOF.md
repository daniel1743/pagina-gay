# CLEANUP_PROOF

**Result: PASS** — every synthetic artifact created by this gate was removed,
and the unrelated-data snapshot is byte-identical to the pre-run baseline.

## Required zeros

Verified by direct PostgREST queries scoped to the synthetic UUIDs
(`RETIREMENT_RUN.json` → `cleanup.syntheticRemaining`):

| Artifact class | Remaining |
|---|---|
| `SYNTHETIC_USERS` (auth users) | **0** — both admin GETs return **404** |
| `SYNTHETIC_PROFILES` | **0** |
| `SYNTHETIC_PHOTO_VERSIONS` | **0** |
| `SYNTHETIC_GRANTS` (`photo_reveal_requests`) | **0** |
| `SYNTHETIC_EVENTS` (`photo_reveal_events`) | **0** |
| `SYNTHETIC_BLOCKS` | **0** |
| `SYNTHETIC_ONBOARDING_ROWS` (receipts + completions) | **0 + 0** |
| `SYNTHETIC_NOTIFICATIONS` | **0** |
| `SYNTHETIC_STORAGE_OBJECTS` (bucket-prefix scan) | **0** |
| Exact synthetic object paths remaining | **0** |

Aggregate:

```
SYNTHETIC_DB_ROWS         = 0
SYNTHETIC_STORAGE_OBJECTS = 0
AUTH_USERS_REMAINING      = 0
UNRELATED_DATA_CHANGED    = NO
CLEANUP                   = PASS
```

## Teardown steps actually executed

| # | Step | HTTP | Rows / objects |
|---|---|---|---|
| 1 | Bulk delete `profile-original` synthetic prefixes | 200 | 1 (V2 original; V1 was already purged by the gate) |
| 2 | Bulk delete `profile-blurred` synthetic prefixes | 200 | 2 (V1 + V2 derivatives) |
| 3 | Delete events by request id | 200 | 7 |
| 4 | Delete events by synthetic actor | 200 | 0 (already removed by step 3) |
| 5 | Delete reveal requests (owner or viewer synthetic) | 200 | 2 |
| 6 | Delete blocks | 200 | 0 |
| 7 | Delete `onboarding_completions` | 200 | 2 |
| 8 | Delete `onboarding_policy_receipts` | 200 | 2 |
| 9 | Delete notifications (user or actor synthetic) | 200 | 0 |
| 10 | Delete `profile_photo_versions` (including B’s DB-only eligibility fixture) | 200 | 3 |
| 11 | Delete profiles | 200 | 2 |
| 12 | Delete auth users | 200 / 200 | 2 |

Every predicate was scoped to the two synthetic UUIDs or the two synthetic
request IDs. No table-wide delete, no real-record delete.

## Storage evidence of the purge

The step-1 bulk delete response contained **only** the V2 original
(`8e18…/f03fe7cc…/original.jpg`). The V1 original
(`8e18…/1e105296…/original.jpg`) was already gone, independently corroborating
the `--purge-retired` deletion recorded in `CLEANUP_SWEEP_RESULTS.md`.

The step-2 bulk delete removed both synthetic derivatives, including the V1
derivative that the product intentionally retains until an operator removes the
whole account/artifacts. (The gate’s teardown is not a product policy; it is
fixture disposal.)

## Fixture identity

| Item | Value |
|---|---|
| File | `synthetic_input.jpg` (kept in this package for reproducibility) |
| Bytes | 458 386 |
| Dimensions | 960 × 720 |
| MIME | `image/jpeg` |
| sha256 | `c272c01b17a2bca1582a3d8b2a7e05a58323c20c189476f6bf7644b0f92c58b6` |

Both V1 and V2 were produced from this exact byte sequence; their blurred
derivatives had identical sha256 (`5b282d13…`), as expected from a deterministic
recipe.

## What remains in QA

The pre-run baseline, unchanged:

- profiles 36, photo versions 66, reveal requests 28, reveal events 125,
  blocks 0, onboarding receipts 32, completions 30, notifications 23;
- `profile-original` 9 objects / `profile-blurred` 1 object (unrelated snapshot
  counts), identical listing hash;
- the 31 pre-existing `retired` rows untouched.

## Safety

- `PRODUCTION_CONTACTED = NO`
- `PRODUCTION_CHANGED = NO`
- `DEPLOY = NO`
- `PUSH = NO`
