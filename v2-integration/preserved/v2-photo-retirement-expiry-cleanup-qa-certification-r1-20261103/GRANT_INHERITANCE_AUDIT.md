# GRANT_INHERITANCE_AUDIT — Case 4

**Result: PASS.**

Two questions are answered separately:

1. Is the V1 grant invalidated when V1 is retired? **Yes.**
2. Does V2 automatically inherit that access? **No.**

## V1 grant after replacement

Request `a086b258-72f5-4a73-bc14-4b986d8a5f2f`
(owner A, viewer B, photo version V1):

| Field | Value |
|---|---|
| `state` | **`invalidated`** |
| `invalidated_reason` | **`photo_replaced`** |
| `revision` | **3** (create 1 → grant 2 → invalidate 3) |
| `requested_at` | `2026-11-03T17:07:03.088518Z` |
| `decided_at` | `2026-11-03T17:07:09.166166Z` — equal to V1 `retired_at` |
| `expires_at` | `2026-11-10T17:07:03.292123Z` (the original 7-day grant TTL, untouched) |

The invalidation is performed by the retirement trigger
`photo_invalidate_on_version_retire`
(`PHOTO_P1_CANONICAL_CANDIDATE.sql:344`), which updates every `pending` or
`granted` request **for that version** and bumps `revision`.

## Audit trail for that request

| Event id | `action` | actor | `target_revision` |
|---|---|---|---|
| 222 | `request` | B | 1 |
| 223 | `grant` | A | 2 |
| 224 | `read_original` | B | 2 |
| 225 | `invalidate` | A | 3 |

The `invalidate` row is written by the audit trigger from the service-role
retirement update (`coalesce(auth.uid(), owner)` → A). This is the full,
ordered history: a grant existed, was exercised once, and was invalidated at
retirement.

## No inheritance to V2

Immediately after replacement, before any V2 request existed:

```
photo_authorize_original(V2, B) → HTTP 400 NOT_AUTHORIZED
photo_reveal_requests where photo_version_id = V2 and state = 'granted' → 0 rows
```

The authorization predicate joins the **specific** `photo_version_id`, so a V1
grant can never satisfy a V2 request. The single-active invariant does not
transfer permissions.

## Explicit V2 grant works normally

To prove the denial above is "no grant", not "V2 is unusable":

- B requested V2 → request `f1d89fb9-e09c-4830-b681-590eb6baf814`, `pending`;
- A granted it → `granted`, revision 2, TTL 604 800 s;
- `photo_authorize_original(V2, B)` → **HTTP 200, exactly 1 row**
  (`original_bucket=profile-original`, path = V2 original).

## Assertions

| # | Assertion | Result |
|---|---|---|
| 1 | V1 grant is `invalidated` with reason `photo_replaced` | PASS |
| 2 | An `invalidate` event exists for the V1 request | PASS |
| 3 | V2 does not inherit V1 access (denied before any V2 grant) | PASS |
| 4 | An explicit V2 grant authorizes exactly one row (control) | PASS |

## Interpretation

Replacement is an **access cut**, not an access migration. The owner must
explicitly grant the new version; nothing carries over. This matches the
"owner surface alone mutates grants" product rule.
