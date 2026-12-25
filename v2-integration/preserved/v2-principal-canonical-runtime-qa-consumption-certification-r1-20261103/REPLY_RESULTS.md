# REPLY RESULTS

**Gate:** `V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1`
**Runtime path:** `rooms-ports.ts` → `replyFor()` → `MessageVM.reply`

## 1. Result

```text
QA_REPLY_ROWS        = 33
QA_REPLIES_RENDERABLE = 33/33
REPLIES_UNAVAILABLE   = 0
```

## 2. How each reply is resolved

For every Principal row with `reply_to_id` set, the real runtime:

1. Returns `null` when `reply_to_id` is null.
2. `GET /rest/v1/messages?select=<V2 columns>&id=eq.<reply>&deleted_at=is.null&limit=1`.
3. Maps the target author (historical snapshot or canonical card).
4. Returns `{ messageId, authorName, preview, unavailable: false }`.

The UI renders `m.reply` in `approved/src/components/v2/ChatParts.tsx`.

## 3. Evidence

```text
expected from HEAD count = 33
mapped by runtime        = 33
renderable               = 33
unavailable              = 0
reply_set_hash           = e1989b85aacb56cbe3b0f72333b9b383c591b8acd695afebfc3ab8fb7eb947bc
```

`unavailable: true` is returned only when the target lookup returns no row. It
did not occur. If `replyFor` had returned `'invalid'` for any row, the real
runtime would have dropped the message and aborted the page with
`NOT_CONFIRMED`; the traversal completed with 500/500 rows, so no invalid reply
was encountered.

## 4. Privacy

No reply preview, author name, message id or content is stored in this package.
Only counts and a sorted-set hash are recorded.

Raw evidence: `QA_RUNTIME_TRAVERSAL_RAW.json` (`replies` block).
