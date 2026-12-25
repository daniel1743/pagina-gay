# OLD_BLURRED_PRESENTATION — Case 3

**Result: PASS.** (Supporting artifact; the gate's required minimum does not
name this file, but the case is part of the certification.)

The frontend was **not modified**. The presentation contract and its data plane
were verified directly:

- `person_card(p_profile_id)` (`V2_P0_ART06_PROFILE_PRIVACY_R1.sql:65`) selects
  the profile's `state='ready'` version.
- `photo_operation_vm` (`PHOTO_P1_CANONICAL_CANDIDATE.sql:498`) emits
  `presentation.kind='blurred'` only for `state='ready'`; anything else gets
  `kind='none'`, `photoVersion=null`.
- The real handler `/api/photo/blur` refuses any row whose `state !== 'ready'`
  (`handler.ts:106`).

## Evidence

### `person_card(A)` read by VIEWER_B

```json
{
  "alt": "Persona A",
  "kind": "blurred",
  "photoVersion": "c0851f7b-e8e7-4575-8e26-0d8a7224f1e9",
  "presentationHandle": "pv:c0851f7b-e8e7-4575-8e26-0d8a7224f1e9"
}
```

`photoVersion` is **V2**. V1 is not presented.

### Operation VM

| Version | `state` | `presentation` |
|---|---|---|
| V1 | `retired` | `{ kind: "none", alt: "", photoVersion: null }` |
| V2 | `ready` | `{ kind: "blurred", photoVersion: "c0851f7b…", presentationHandle: "pv:c0851f7b…" }` |

### Real handler `/api/photo/blur`

| Request | Result |
|---|---|
| V2 as B | HTTP **200**, 1 974 bytes, sha256 equals the stored blurred object (`5b282d13…`) |
| V1 as B | HTTP **404**, 0 sign calls |

The V1 404 is the same failure the handler uses for "no such photo": it does
not distinguish retired from missing, so retirement is not observable as a
state oracle.

## Assertions

| # | Assertion | Result |
|---|---|---|
| 1 | `person_card` presents V2 as current | PASS |
| 2 | V1 operation VM is retired/`none` | PASS |
| 3 | V2 operation VM is ready/blurred | PASS |
| 4 | Real handler serves V2 blurred bytes | PASS |
| 5 | Real handler refuses V1 blurred (404, no signature) | PASS |

## Note

`canOpenOriginal = true` in the V2 operation VM is for **OWNER_A** (the owner
self-read flag, `p_row.profile_id = auth.uid()`); it does not grant VIEWER_B
anything. Viewer access still goes through `photo_authorize_original`.
