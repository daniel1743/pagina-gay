# UNRELATED_DATA_AUDIT — Case 8

**Result: PASS — nothing unrelated changed.**

Method: a full snapshot was taken **before** any synthetic actor existed, and
again **after** teardown. Rows belonging to synthetic profiles were excluded
from both sides (the pre-snapshot had none). Each table is compared by
canonicalised SHA-256 of all rows, not by eyesight. Storage is compared by the
recursive object listing.

## Database

| Table | Before | After | Row hash before | Row hash after | Identical |
|---|---|---|---|---|---|
| `profiles` | 36 | 36 | `b30e46ad…` | `b30e46ad…` | **yes** |
| `profile_photo_versions` | 66 | 66 | `05afdc9b…` | `05afdc9b…` | **yes** |
| `photo_reveal_requests` | 28 | 28 | `a183a33b…` | `a183a33b…` | **yes** |
| `photo_reveal_events` | 125 | 125 | `6be33ae9…` | `6be33ae9…` | **yes** |
| `blocks` | 0 | 0 | `4f53cda1…` (empty) | `4f53cda1…` | **yes** |
| `onboarding_policy_receipts` | 32 | 32 | `a70c6082…` | `a70c6082…` | **yes** |
| `onboarding_completions` | 30 | 30 | `fe5a1353…` | `fe5a1353…` | **yes** |
| `notifications` | 23 | 23 | `741aff8a…` | `741aff8a…` | **yes** |

The counts also match the read-only preflight exactly
(`PRECHECK_RAW.json`: 36 / 66 / 28 / 125 / 0 / 32 / 30 / 23).

## Storage

Recursive listings, excluding synthetic prefixes:

| Snapshot | Before | After | Identical |
|---|---|---|---|
| `profile-original` objects | 9 | 9 | **yes** |
| `profile-blurred` objects | 1 | 1 | **yes** |
| Combined listing hash | (computed) | same | **yes** (`identical: true`) |
| Objects added | — | **0** | — |
| Objects removed | — | **0** | — |

The bulk delete used during cleanup listed only synthetic paths; no real
object appeared in any delete request.

## Required flags

| Flag | Value |
|---|---|
| `REAL_USERS_CHANGED` | **0** |
| `UNRELATED_PHOTO_VERSIONS_CHANGED` | **0** |
| `UNRELATED_STORAGE_OBJECTS_CHANGED` | **0** |
| `UNRELATED_GRANTS_CHANGED` | **0** |
| `UNRELATED_DATA_CHANGED` | **NO** |

## How the isolation was enforced

- Every write targeted an ID created by this run (A/B, their versions,
  requests, events, onboarding rows, objects under `<A>/`).
- The sweep was profile-scoped (`--apply` refuses to run without `--profile`);
  the planner additionally filters every action by `profileId` and refuses
  paths that do not start with that UUID.
- The single-job runner processed exactly one version per invocation; no
  `watch`, no `--once`, no queue drain.
- No block was created; `blocks` stayed at 0 throughout.
- No service-role table-wide DELETE/PATCH was issued except the synthetic-scoped
  cleanup predicates (and one PATCH on the synthetic V2 request to force
  `expires_at` into the past).

## Caveat

The comparison is scoped to the tables and buckets that constitute the photo
lifecycle plus adjacent profile/onboarding/notification state. Tables that hold
no reference to these flows (for example unrelated product domains) were not
enumerated; nothing in this gate writes to them.
