# REPLACEMENT_RESULTS — Case 1

**Result: PASS.**

Two real photos were uploaded through the real client path, activated and
processed by the real `processPhotoJob` (one version per child process; the
queue was never drained). V2 was activated with
`p_expected_photo_version = V1`, so `photo_set_derivative` performed the
replacement.

## Actors and fixture

| Item | Value |
|---|---|
| OWNER_A | `8e18f79e-b2d7-460d-ac83-bdbc5c514228` |
| VIEWER_B | `ca216473-e826-4187-a8f5-8fe611bed93b` |
| Fixture | `synthetic_input.jpg`, 458 386 bytes, 960×720 JPEG |
| Fixture sha256 | `c272c01b17a2bca1582a3d8b2a7e05a58323c20c189476f6bf7644b0f92c58b6` |
| Upload path | authenticated `POST /storage/v1/object/profile-original/...`, **no `x-upsert`** → HTTP 200 |

A client upload with `x-upsert` was avoided on purpose: the certified
reconciliation proved it resolves the Storage UPDATE branch (no policy) and
produces a false positive.

## Version rows after replacement

| | V1 | V2 |
|---|---|---|
| `id` | `ef3d564c-baf7-4a6f-926b-d4cad9080f62` | `c0851f7b-e8e7-4575-8e26-0d8a7224f1e9` |
| `version_no` | 1 | 2 |
| `state` | **`retired`** | **`ready`** |
| `ready_at` | `2026-11-03T17:06:57.559886Z` | `2026-11-03T17:07:09.166166Z` |
| `retired_at` | `2026-11-03T17:07:09.166166Z` | `null` |
| `blurred_path` | `8e18…/1e105296-…/blurred.webp` | `8e18…/f03fe7cc-…/blurred.webp` |

`photo_activate` for V2 returned `state='processing'`; the single-job processor
returned `outcome='activated'` with a blurred derivative of 1 974 bytes.

## Single-active invariant

```json
[ { "id": "c0851f7b-e8e7-4575-8e26-0d8a7224f1e9", "version_no": 2 } ]
```

Exactly **one** row with `state='ready'` for OWNER_A, and it is V2. This is
also enforced structurally by the unique partial index
`profile_photo_one_ready`.

## Assertions

| # | Assertion | Result |
|---|---|---|
| 1 | V2 is active/current (`ready`) | PASS |
| 2 | V1 is `retired` after replacement | PASS |
| 3 | V1 `retired_at` is recorded | PASS |
| 4 | Exactly one `ready` version exists for A | PASS |
| 5 | Version numbers monotonic (1 → 2) | PASS |
| 6 | V2 blurred derivative exists in the private bucket | PASS |

## Notes

- V1's `retired_at` and V2's `ready_at` are identical because both were written
  by the same `photo_set_derivative` statement.
- No frontend code was modified for this case; the state was read from the
  canonical tables and the real server handler.
