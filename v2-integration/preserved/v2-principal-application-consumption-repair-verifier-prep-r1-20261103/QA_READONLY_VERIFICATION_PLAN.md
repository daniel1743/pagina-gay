# QA READ-ONLY VERIFICATION PLAN

**Gate:** `V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_VERIFIER_PREP_R1`  
**Mode in this gate:** plan only — `QA_EXECUTED = NO`, `NETWORK_CALLS_LOCAL = 0`  
**Executable in the future gate:** `--qa-readonly --execute`

## Target

| Item | Value |
| --- | --- |
| QA project ref | `lbabocnkvdxjuddbaarn` |
| Production project ref (must be rejected) | `uvggszuvxdrdbaaedqyr` |
| Sole room | `principal` |
| Batch | `principal500-qa-retry-r1-20261103-1210` |
| Expected rows | `500` |
| Expected replies | `33` |
| Page size | `100` |

## Two modes

### Plan mode (default)

```bash
node PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs --qa-readonly
```

Reads no credentials, makes no request, and prints the full plan with every
expected assertion. `network_calls: 0`.

### Execute mode (future gate, explicit opt-in)

```bash
node PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs --qa-readonly --execute
```

The default env file is `.env.qa-temp.local` at the repository root. An
alternate file can be supplied:

```bash
node PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs --qa-readonly --execute --env-file <path>
```

The env file is read only in execute mode. It is not copied into this package,
and its values are never printed.

Accepted variables:

- URL: `VITE_SUPABASE_URL` or `QA_SUPABASE_URL`
- Key: `SUPABASE_SERVICE_ROLE_KEY` or `QA_SERVICE_ROLE_KEY`

The URL is passed through `assertRef` before the key is used. If the URL is
Production, malformed, or any ref other than `lbabocnkvdxjuddbaarn`, the run
aborts before the first request.

## Read-only enforcement

| Control | Implementation |
| --- | --- |
| Allowed methods | `GET`, `HEAD` only |
| Other methods | `POST`/`PATCH`/`PUT`/`DELETE` rejected before `fetch`; counted in `writes_attempted` |
| Path allowlist | `/rest/v1/` only; any other path rejected before `fetch` |
| Redirects | `redirect: 'error'` |
| Production guard | `uvggszuvxdrdbaaedqyr` rejected before the first request |
| Ref allowlist | only `lbabocnkvdxjuddbaarn` |
| Writes performed | `0` by construction |
| Credentials in evidence | never |
| Raw IDs in evidence | never; only counts and a SHA-256 fingerprint |
| Message content | never selected |

## Request plan

### 1. Exact batch count (HEAD)

```text
HEAD /rest/v1/messages?select=id&import_batch=eq.principal500-qa-retry-r1-20261103-1210&limit=1
Prefer: count=exact
```

The count is parsed from `Content-Range` (`.../<count>`). Expected `500`.

### 2. Visible batch count (HEAD)

```text
HEAD /rest/v1/messages?select=id&import_batch=eq.principal500-qa-retry-r1-20261103-1210&deleted_at=is.null&limit=1
Prefer: count=exact
```

Used for the `MISSING` calculation.

### 3. Ordered read-only pages (GET)

```text
GET /rest/v1/messages
  ?select=id,created_at,reply_to_id,legacy_message_id,room_id,import_batch
  &import_batch=eq.principal500-qa-retry-r1-20261103-1210
  &deleted_at=is.null
  &order=created_at.asc,id.asc
  &limit=100
  &offset=<offset>
```

`offset` starts at `0` and advances by the number of rows actually returned.
The deterministic `created_at.asc,id.asc` order plus the `id` tie-break keeps
pages stable. The traversal stops on an empty page, a short page, a repeated
page signature, or the safety maximum of
`max(10, ceil(500 / page_size) + 10)` pages.

No `content`, `author_id`, `historical_author`, `legacy_display_name`, media
path, or user identifier is selected.

## Integrity measurements

| Measurement | Method | Expected |
| --- | --- | --- |
| `PRINCIPAL500_ROWS` | HEAD exact count for the batch | `500` |
| `REACHABLE_ROWS` | unique ids across all GET pages | `500` |
| `UNIQUE_ROWS` | `Set(id).size` | `500` |
| `DUPLICATES` | id seen more than once | `0` |
| `MISSING` | visible count minus unique ids | `0` |
| `CURSOR_LOOP` | repeated page signature | `NO` |
| `PAGES` | page count | `>= 2` |
| `COVERAGE_PERCENT` | unique / 500 | `100` |
| `REPLIES` | rows with `reply_to_id` | `33` |
| `REPLY_TARGETS_RESOLVED` | reply targets present in the traversed id set | `33/33` |
| `REPLY_TARGETS_OUTSIDE_BATCH` | reply targets not in the set | `0` |
| `SELF_REPLIES` | `reply_to_id === id` | `0` |
| `Writes` | transport counter | `0` |
| `Production contacted` | guard state | `NO` |

## Certification assertion

Execute mode returns `certified: true` only when all of the following hold:

```text
principal500_rows          === 500
reachable_rows             === 500
unique_rows                === 500
duplicates                 === 0
missing                    === 0
cursor_loop                === false
replies                    === 33
reply_targets_resolved     === 33
reply_targets_outside_batch=== 0
self_replies               === 0
```

Verdict on success:

```text
PRINCIPAL500_APPLICATION_CONSUMPTION_DATA_CERTIFIED
```

Otherwise:

```text
PARTIAL / NAMED_READONLY_GAPS
```

`--expect-certified` makes the process exit non-zero when execute mode does not
certify, which is suitable for CI.

## Failure behavior

- Any non-2xx GET or HEAD aborts the traversal with a named error; no retry and
  no write fallback.
- A malformed content range leaves the count `null`; `MISSING` then falls back
  to `500 - unique`.
- Repeated IDs are counted, not hidden. A repeated page signature sets
  `cursor_loop: true`.
- A target outside the batch is counted in `reply_targets_outside_batch`; it is
  not silently treated as resolved.
- No message body is ever read, so a failure cannot leak content.

## This gate

- `QA_READONLY_IMPLEMENTED = YES`
- `QA_EXECUTED = NO`
- `QA_CONTACTED = NO`
- `QA_CHANGED = NO`
- `NETWORK_CALLS_LOCAL = 0`
- `PRODUCTION_CONTACTED = NO`
- `PRODUCTION_CHANGED = NO`

The plan and the guard tests are the only QA-facing work performed here. The
execute mode is intentionally left for the future certification gate.
