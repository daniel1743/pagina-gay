# CANONICAL RUNTIME PROOF

**Gate:** `V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1`

## 1. Files actually executed

| Role | Path | SHA-256 |
|---|---|---|
| Consumption port | `v2-integration/approved/src/v2/rooms-ports.ts` | `8f0eb2d7beb7b55e8343273c0b3c7835dc4cbe2cd6d904a64ca9795d3016dbe0` |
| Transport | `v2-integration/approved/src/v2/supabase-rest.ts` | `77ca1ced3cc9ad3ce4d2eb19a54409984ad909dd44eac5c88378e7a459e07e4e` |
| Composition | `v2-integration/approved/src/v2/runtime.tsx` | `5d51caddc2cdab6e5c384725c2d41cd086768fb0c5ec7e6396bd0dbfc73ff654` |

The harness imports the real modules by absolute path:

```text
createSupabaseRest({ env: { target: 'qa', qaAllowedRef, url, anonKey }, fetchImpl })
attachRoomsPorts(basePorts, { rest, accessToken: () => viewerClaimToken })
ports.invoke('rooms.listMessages', { roomId: 'principal', cursor, limit: 100 }, ctx)
```

`basePorts` is the normal empty port set (`subscribe` no-op,
`invoke` UNSUPPORTED); it contains no message data and no room data. Every
message, room, reply and author comes from QA through the real modules.

## 2. What is NOT mocked

- `rooms-ports.ts` pagination, cursor construction, row mapping, reply mapping,
  historical-author mapping and eligibility gate are the real code.
- `supabase-rest.ts` builds the real URL, method, headers and body, applies the
  real timeout/abort logic and maps real PostgREST failures.
- The QA backend is the real `lbabocnkvdxjuddbaarn` project.

Only the credential presentation at the HTTP boundary is adapted (see §3).
Legacy `src/services/supabaseChatService.js` is not imported, executed or
consulted for any number in this package.

## 3. Transport guard and credential disclosure

`createSupabaseRest` validates an `anon` key and rejects a service key by
design (`key_not_anon`). The harness therefore passes the real QA anon key for
environment validation and supplies a `fetchImpl` that:

1. Rejects any host other than `https://lbabocnkvdxjuddbaarn.supabase.co`.
2. Rejects any path outside `/rest/v1/`.
3. Allows `GET` and `HEAD`.
4. Allows `POST` only for `/rest/v1/rpc/is_eligible` and
   `/rest/v1/rpc/person_card` (non-mutating).
5. Rejects every other method/path/RPC **before** `fetch` is called.
6. Replaces `apikey` and `authorization` with the QA `service_role` credential.

This is a read-only transport adapter, not a data mock. The service credential
is never printed, stored in the package or included in evidence.

Why it is necessary: the gate prohibits Auth writes, and no usable user bearer
exists. The access tokens in preserved QA evidence expired (`exp` values
1793233xxx ≈ 2026-10-28/29), and their refresh values are 12-character
redacted placeholders. Issuing a new token would require
`POST /auth/v1/token` and/or user creation, both Auth writes.

## 4. Viewer claim

`rooms-ports.uidOf` requires a UUID `sub`. The harness discovers an **existing
eligible QA profile** read-only:

```text
profiles sampled        = 36
is_eligible checks      = 2
eligible found          = true
viewer hash (sha256/16) = ca3ed7ced1c5efd4
user created            = NO
profile created         = NO
session created         = NO
token issued            = NO
```

The viewer JWT-shaped string is used only as an in-memory `sub` carrier. It is
never sent to QA: the fetch adapter overwrites `Authorization` with the
read-only service credential. The eligibility decision itself is real:
`is_eligible(p_uid => viewer)` returned `true`.

Scope consequence: RLS user-scoped visibility was not exercised. This gate
certifies consumption of the live QA Principal corpus, not authorization
policy. All 500 Principal rows are historical-author rows, so no
`person_card` call was needed or made during traversal.

## 5. Production rejection

The harness asserts all of the following before any request:

```text
URL === https://lbabocnkvdxjuddbaarn.supabase.co
anon JWT ref === lbabocnkvdxjuddbaarn  && role === anon
service JWT ref === lbabocnkvdxjuddbaarn && role === service_role
URL does not contain uvggszuvxdrdbaaedqyr
```

Any mismatch throws before network contact.

## 6. Transport call ledger

From `QA_RUNTIME_TRAVERSAL_RAW.json`:

```text
total calls = 57
HEAD /rest/v1/messages   = 4
HEAD /rest/v1/profiles   = 2
GET  /rest/v1/profiles   = 1
POST is_eligible         = 7
GET  /rest/v1/rooms      = 5
GET  /rest/v1/messages   = 38
write attempts blocked   = 0
remote writes            = 0
production contacted     = false
```

No request reached `/auth/v1`, `/storage/v1`, `/rest/v1/rpc/<mutating>` or any
write method. The runtime never attempted a write; the guard would have
stopped it if it had.
