# EXPIRY_CONTRACT — Case 5

**Result: PASS** — because the gate certifies the **real** contract, not a
preferred one.

Two independent contracts were measured:

| Object | Contract | Verdict |
|---|---|---|
| `profile_photo_versions` (V1, V2) | No expiry field, no TTL, no worker, no purge RPC | **`NO_CERTIFIED_EXPIRY_CONTRACT`** |
| `photo_reveal_requests` (grants) | `expires_at`, default `now() + 7 days`, enforced lazily | **`CERTIFIED_LAZY_7D_DEFAULT`** |

No 24 h, 7-day or any other TTL was invented for photo versions.

## Photo versions — no expiry exists

Evidence:

1. Canonical columns (`PRECHECK_RAW.json` + `PHOTO_P1_CANONICAL_CANDIDATE.sql`):
   `id, profile_id, version_no, state, original_bucket, original_path,
   original_mime, original_bytes, blurred_bucket, blurred_path, blurred_bytes,
   process_error, created_at, ready_at, retired_at`.
   `expiryLikeColumns = []`.
2. QA exposes 53 RPCs; `expiryOrCleanupRpcs = []`.
3. No scheduled cleanup daemon: the worker watches `processing` only; the
   sweep is operator-invoked.
4. `retired` is not purged by default (`maintenance.ts:167-171`).
5. Live QA at recon: 31 `retired` rows, all with `retired_at`, the oldest far
   beyond any plausible TTL — retention is intentional today.

**Consequence:** “expiry” of a photo version does not exist. Retention is the
contract; `--purge-retired` is a manual operator action, not an expiry.

## Reveal grants — real 7-day default, enforced lazily

Source (`V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql:646`):

```sql
expires_at = case p_decision when 'grant'
               then coalesce(p_expires_at, now() + interval '7 days')
               else null end
```

Enforcement (`photo_authorize_original`, same file `:822`):

```sql
r.state = 'granted' and (r.expires_at is null or r.expires_at > now())
```

### Measured

| Measurement | Value |
|---|---|
| V1 grant `decided_at` → `expires_at` | `2026-11-03T17:07:03.292123Z` → `2026-11-10T17:07:03.292123Z` |
| V2 grant TTL (measured) | **604 800 s** (7 × 24 h) |
| Live V2 grant, `authorize` | HTTP 200, 1 row |
| `expires_at` forced into the past (service-role PATCH) | HTTP 200, 1 row updated |
| `authorize` after forcing expiry | HTTP 400 **`NOT_AUTHORIZED`** |
| Grant row `state` after expiry | **still `granted`** |
| Any row ever swept to `expired` | **NONE** — QA preflight shows 0 `expired` rows of 28 |

### Trigger

**`LAZY_READ_TIME`** — the authorization/request predicates compare
`expires_at > now()`. No worker, trigger or RPC transitions a row to `expired`.
The `expired` value exists only in the CHECK constraint; it is dead state in
the current implementation.

### Named limitation

A grant that has expired still **reads** as `granted` in the table until some
future implementation sweeps it. Security is unaffected (every read path checks
the timestamp), but reporting/lists that filter by `state='granted'` without
checking `expires_at` would over-report. This was not observed in the
presentation paths tested here.

## Assertions

| # | Assertion | Result |
|---|---|---|
| 1 | Grant TTL is real and ~7 days (604 800 s) | PASS |
| 2 | A live explicit V2 grant authorizes (1 row) | PASS |
| 3 | `authorize` denies once `expires_at` is past | PASS |
| 4 | Expiry is lazy: row stays `granted`, no sweeper | PASS |
| 5 | Photo versions have no expiry/TTL/purge contract | PASS |

## Explicit non-findings

- No photo-version TTL was assumed.
- No purge rule was assumed.
- No physical deletion was assumed.
- `PHOTO_EXPIRY / RETIRED_CLEANUP` in the source state was listed as
  `NOT_CERTIFIED`; this gate certifies the **actual absence** of a photo-version
  expiry contract and the **actual presence** of the grant TTL, closing that
  ambiguity rather than inventing a feature.
