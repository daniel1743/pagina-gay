# Timestamp and order audit

## Corpus

| Item | Value |
|---|---|
| Rows | 500 |
| Distinct `created_at` | **500** |
| Duplicate timestamps | **0** |
| Invalid timestamps | **0** |
| Minimum | `2026-10-15T13:14:42.548+00:00` |
| Maximum | `2026-11-02T18:01:19.22+00:00` |
| Monotonic ascending under `created_at.asc,id.asc` | **yes** |

The frozen corpus has a unique timestamp per row, so there are no ties to break.
The traversal returns a strictly increasing sequence across all 5 pages.

## Application ordering

The app queries `order=created_at.desc&limit=100` and then calls
`hydrated.reverse()` before publishing. The audit verified the reversed array:

- `reverse_ascending = true`
- Window bounds: oldest `2026-10-24T22:11:05.199+00:00` →
  newest `2026-11-02T18:01:19.22+00:00`

So the messages that do reach the room are displayed in chronological order.

## Tie risk

The app query orders only by `created_at` and has no secondary key. With the
current 500 distinct timestamps this is deterministic. If two messages ever
share a timestamp, the order within that tie is not guaranteed by the app
query. The audit traversal uses `created_at.asc,id.asc` to make the audit
deterministic, but that tiebreaker is **not** present in the browser contract.

This is an observation, not a failure for the current corpus.

## Page-boundary stability

The 500 rows have 500 distinct timestamps, so offset pagination cannot skip or
duplicate a row at a page boundary. The two independent traversals produced the
same fingerprint:

`97242593039f38264a2e33fac967a39fbfaffc0520ae7668e5cbfd56059d9a4f`

See `FINAL_DATA_INTEGRITY.md`.
