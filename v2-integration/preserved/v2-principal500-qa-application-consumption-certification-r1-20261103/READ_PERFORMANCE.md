# Read performance

Measured from the audit host against QA with the service-role key. Timings are
wall-clock `fetch` round trips, single run, no warm-up and no retry.

## Application request

| Item | Value |
|---|---|
| Request | `select=*`, room `principal`, `deleted_at is null`, `created_at desc`, `limit 100` |
| Status | 200 |
| Rows | 100 |
| **First page** | **203 ms** |

## Full read-only traversal

| Page | Rows | Time |
|---|---|---|
| 1 | 100 | 268 ms |
| 2 | 100 | 202 ms |
| 3 | 100 | 180 ms |
| 4 | 100 | 212 ms |
| 5 | 100 | 233 ms |

| Summary | Value |
|---|---|
| Pages | 5 |
| Rows | 500 |
| Min page | 180 ms |
| **Max page** | **268 ms** |
| **Total traversal** | **1095 ms** |
| Average page | 219 ms |

## Network accounting

| Method | Calls |
|---|---|
| GET | 14 |
| HEAD | 16 |
| **Total** | **30** |
| Writes | **0** |

The 30 calls cover precheck counts, room lookup, the app-equivalent read, the
reactions follow-up, two complete traversals, the anon probe, and the
before/after counts.

## Interpretation

- These are QA numbers, not a Production SLA.
- The full 500-row corpus can be traversed in about 1.1 s in five pages of 100.
- The app itself never performs that traversal: it stops at 100 rows.
- The reactions follow-up adds one failed request (404) to every room open in
  the audited QA state.

No caching, connection reuse tuning, index analysis or production measurement
was performed in this gate.
