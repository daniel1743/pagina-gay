# QA TRAVERSAL RESULTS

**Gate:** `V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1`
**Runtime:** `approved/src/v2/rooms-ports.ts` → `rooms.listMessages`
**QA target:** `lbabocnkvdxjuddbaarn` (Principal only)

## 1. Result

```text
QA_ROWS_REACHABLE = 500
QA_ROWS_UNIQUE    = 500
QA_DUPLICATES     = 0
QA_MISSING        = 0
PAGES             = 5
CURSOR_REQUESTS   = 4
CURSOR_LOOP       = NO
SINGLE_REQUEST_BULK_DOWNLOAD = NO
```

## 2. Independent baseline

Read-only `HEAD` with `Prefer: count=exact` against QA before traversal:

```text
messages room_id=principal, deleted_at is null            = 500
messages room_id=principal, deleted_at is null, reply...  = 33
messages room_id=principal, deleted_at is null, author... = 500
deleted Principal rows                                     = 0
profiles                                                   = 36
rooms(id=principal, is_active, is_public)                  = 1
```

Schema preflight (`GET ...&limit=1`) returned HTTP 200 with all 11 selected
V2 fields present, including `reply_to_id`, `historical_author` and
`legacy_source`.

## 3. Pagination shape

The runtime requested `limit = pageSize + 1 = 101` per page and followed
`nextCursor` of the form `<created_at>|<uuid>`:

```text
page 1: 100 items, nextCursor present
page 2: 100 items, nextCursor present
page 3: 100 items, nextCursor present
page 4: 100 items, nextCursor present
page 5: 100 items, nextCursor null
```

The traversal never issued a 500-row request. The largest request asked for
101 rows. Four cursor continuation requests were made; the fifth response
returned exactly the remaining 100 rows and ended pagination.

Observed transport for reads:

```text
GET /rest/v1/rooms    = 5   (one activeRoom per page)
GET /rest/v1/messages = 38  (5 pages + 33 reply-target lookups)
POST is_eligible      = 7   (5 page gates + 2 viewer-discovery checks)
```

## 4. Identity proof without PII

The harness never prints message ids. It stores them in memory and emits only a
sorted-set hash:

```text
identity_set_hash =
  6d76499aeeb0e269e5bc4cb7f4a4d3d2248e1dd97fd2a46f101367492d380f44
```

A duplicate id throws immediately (`DUPLICATE_MESSAGE_ID`), and the reported
`duplicates` is also cross-checked against the set of per-id hashes. Both
checks returned zero duplicates.

`missing = HEAD count (500) - unique reachable (500) = 0`.

## 5. Failure behavior

`traversal_error = null`. If any row had been unrenderable (non-text, media,
empty content, unresolvable author, or invalid reply target), the real runtime
would have returned `NOT_CONFIRMED` and the traversal would have stopped with
a non-null error. It did not.

## 6. Source

Raw evidence: `QA_RUNTIME_TRAVERSAL_RAW.json`.
Preflight: `QA_PREFLIGHT_RAW.json`.
