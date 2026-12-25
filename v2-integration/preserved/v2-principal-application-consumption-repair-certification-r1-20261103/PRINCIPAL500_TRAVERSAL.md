# PRINCIPAL500 LOCAL TRAVERSAL

**Gate:** `V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1`
**Implementation exercised:** `v2-integration/approved/src/v2/rooms-ports.ts`
**Corpus:** synthetic, in-process. No real message content, no PII.

## 1. Result

```text
LOCAL_ROWS_REACHABLE = 500
LOCAL_ROWS_UNIQUE = 500
LOCAL_DUPLICATES = 0
LOCAL_MISSING = 0
CURSOR_LOOP = false
PAGE_SIZE = 100
PAGES = 5
HISTORICAL_REPLIES_RENDERABLE = 33/33
HISTORICAL_AUTHOR_ROWS_MAPPED = 250/250
NETWORK_CALLS = 0
```

## 2. Corpus shape

- 500 rows in room `principal`.
- IDs are deterministic UUIDs.
- `created_at` ascending, one distinct timestamp per row.
- 4 synthetic authors; every author resolves through `person_card`.
- 250 rows carry `author_id = null` plus a synthetic `historical_author`
  snapshot (`{ username: "Historico N" }`); all 250 map through the historical
  author path.
- Last 33 rows carry `reply_to_id` pointing to an earlier row in the same
  room. Every target is inside the corpus.
- All rows are `message_type = 'text'`, `deleted_at = null`.

No real names, photos, content, or identifiers are present.

## 3. Traversal

The harness calls the real port, not a reimplementation:

```text
attachRoomsPorts(base, { rest, accessToken })
ports.invoke('rooms.listMessages', { roomId: 'principal', cursor, limit: 100 })
```

Each page follows `nextCursor` until `null`. The fake REST layer implements the
same PostgREST shape the port emits:

- `GET /rest/v1/rooms` for `activeRoom`
- RPC `is_eligible`
- `GET /rest/v1/messages` with `room_id`, `deleted_at=is.null`,
  `order=created_at.asc,id.asc`, `limit=101`, and the `or=(...)` cursor filter
- RPC `person_card` for authors
- `GET /rest/v1/messages?id=eq.<reply>` for reply targets

Observed pages: `100, 100, 100, 100, 100`, then `nextCursor = null`.

## 4. Reply traversal

All 33 reply rows are in the corpus and all 33 resolve:

```text
expected = 33
mapped = 33
renderable = 33/33
```

The mapper reads `reply_to_id`; the target is fetched by `id`; the target author
is resolved through `person_card`; `MessageVM.reply` is populated. The UI
component renders that object (`m.reply` block in `ChatParts.tsx`).

## 5. What this does not measure

This is not QA and not Production. It does not prove that 500 rows exist in
`lbabocnkvdxjuddbaarn` or in `uvggszuvxdrdbaaedqyr`. It proves that the V2
runtime's pagination and reply mapping can traverse a 500-row corpus without
duplicates, gaps, or cursor loops, using continuation rather than one request.

```text
QA_ROWS_MEASURED = NO
PRODUCTION_ROWS_MEASURED = NO
```
