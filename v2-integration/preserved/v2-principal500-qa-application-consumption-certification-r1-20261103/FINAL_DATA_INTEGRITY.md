# Final data integrity

## Frozen batch

| Item | Before | After |
|---|---|---|
| Batch rows (`import_batch = principal500-qa-retry-r1-20261103-1210`) | 500 | 500 |
| Batch rows, not deleted | 500 | 500 |
| Replies (`reply_to_id` not null) | 33 | 33 |
| `import_ledger` rows for batch | 500 | 500 |
| OPIN posts / comments | 0 / 0 | 0 / 0 |
| Profiles | 36 | 36 |
| Room `principal` | exists, active | exists, active |

## Traversal fingerprint

Two independent full traversals of the frozen batch, ordered by
`created_at.asc,id.asc`, produced the same digest:

```
97242593039f38264a2e33fac967a39fbfaffc0520ae7668e5cbfd56059d9a4f
```

Digest material: `id | created_at | legacy_message_id | reply_to_id`, sorted.
No message content is included.

| Check | Value |
|---|---|
| First rows / second rows | 500 / 500 |
| Unique ids (first / second) | 500 / 500 |
| Duplicates (first / second) | 0 / 0 |
| Missing (first / second) | 0 / 0 |
| Fingerprint match | **true** |
| `batch_unchanged` | **true** |
| `environment_unchanged` (final run) | **true** |

## Rows

| Check | Value |
|---|---|
| Rooms represented | `["principal"]` |
| Batch values | `["principal500-qa-retry-r1-20261103-1210"]` |
| Distinct legacy ids | 500 |
| Legacy ids unique | **true** |
| Deleted rows | 0 |
| Empty content | 0 |

## Write activity

| Item | Value |
|---|---|
| Transport methods exposed | GET, HEAD only |
| Write methods attempted | **0** |
| Writes performed | **0** |
| SQL executed | **0** |

Every request is counted by the transport. Any method other than GET/HEAD
throws before `fetch`. The local test harness additionally replaces `fetch`
with a rejecting counter.

## Environment-stability observation

Across repeated read-only runs on 2026-11-03, external activity changed
non-batch counts: the room briefly showed 501 and 502 rows, and profiles moved
36 → 40 → 39 → 36. This gate performed no write. The frozen batch stayed at
500/33 throughout. The final certified snapshot matched 500 rows, 36 profiles,
0 OPIN, 500 ledger rows.

This is recorded so the numbers are not presented as if QA were frozen. The
certification is scoped to the immutable import batch and to the final captured
snapshot.

## Production boundary

| Item | Value |
|---|---|
| Production ref contacted | **NO** |
| Production requests | **0** |
| Production changes | **0** |
| Deploy / push | **NO** |
