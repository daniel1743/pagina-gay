# OLD_ACCESS_INVALIDATION — Case 2

**Result: PASS.**

Certifies that once V1 is retired, the old original is no longer authorizable
through **any** path that the product actually exposes, and that the only
residual capability is a signed URL issued *before* retirement, bounded by its
own 30 s TTL.

## Evidence (all after `photo_set_derivative` retired V1)

### 1. Domain authorization — DENIED

```
photo_authorize_original(p_photo_version_id = V1, p_viewer_profile_id = B)
→ HTTP 400, message NOT_AUTHORIZED
```

Reason in `photo_authorize_original`
(`V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql:822`): the join requires
`v.state='ready'`; V1 is `retired`, so no row exists.

### 2. New reveal request for the retired version — REJECTED

```
photo_request_reveal(A, V1, …)
→ HTTP 400, message PHOTO_VERSION_CHANGED
```

`photo_request_reveal` only accepts a target version with `state='ready'`.

### 3. New signed URL issuance through the real handler — NONE

The real server handler (`approved/src/server/photo/handler.ts`) was invoked
locally with a wrapper that counts every call to
`/storage/v1/object/sign/`.

```
GET /api/photo/original?h=pv:<V1>&v=<V1>   (Bearer = B)
→ HTTP 403, 86-byte JSON failure
→ /storage/v1/object/sign/ calls: 0
```

This proves the handler denies **before** the signing stage
(`handler.ts:123-125`), so no new URL is minted.

### 4. Direct Storage access as the viewer — DENIED

```
GET /storage/v1/object/profile-original/<V1 path>   (Bearer = B, apikey = anon)
→ HTTP 400, 88-byte error envelope, 0 image bytes
```

The bucket is private and has no authenticated SELECT policy.

### 5. Pre-issued signed URL — residual, bounded by its own TTL

A signed URL was issued with the service role **before** the retirement
decision (while V1 was active), with `expiresIn = 30`.

| Measurement | Result |
|---|---|
| Signed at | `2026-11-03T17:07:05.706Z` |
| First fetch after replacement (+6 506 ms) | HTTP **200**, 458 386 bytes, sha256 matches the fixture |
| Fetch after its own TTL (+~32 s) | HTTP **400**, 110-byte error |

Classification: **`STATELESS_STORAGE_CAPABILITY_BOUNDED_BY_ITS_OWN_TTL`**.

A Supabase signed URL is a self-contained capability checked by Storage; it is
not a database grant and cannot be revoked by retiring the version. It dies
when its TTL expires. This is a **named limitation**, not a failure: the
product's own TTL (30 s) bounds it, and no user-facing path can mint a new one.

## Summary

| Path | Result |
|---|---|
| `photo_authorize_original` | DENIED (`NOT_AUTHORIZED`) |
| `photo_request_reveal` for retired V1 | REJECTED (`PHOTO_VERSION_CHANGED`) |
| Real handler `/api/photo/original` | 403, **0 sign calls** |
| Direct Storage as viewer | 400, 0 image bytes |
| Pre-issued signed URL | works until its 30 s TTL, then 400 |

## Assertions

| # | Assertion | Result |
|---|---|---|
| 1 | `authorize(V1,B)` denied after replacement | PASS |
| 2 | New reveal request for retired V1 rejected | PASS |
| 3 | Real handler issues no new signature for V1 | PASS |
| 4 | Viewer gets no direct Storage bytes | PASS |
| 5 | Pre-issued signed URL expires on its own TTL | PASS |
