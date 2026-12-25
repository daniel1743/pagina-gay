# GAP ACCEPTANCE MATRIX

**Gate:** `V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_VERIFIER_PREP_R1`  
**Source gate:** `V2_PRINCIPAL500_QA_APPLICATION_CONSUMPTION_CERTIFICATION_R1`  
**Verifier:** `PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs`

Legend: `PASS` means the repaired source satisfies the gap's behavioral
contract. `FAIL` means the verifier observed the named defect. This gate
prepares and tests the verifier; it does not certify the repair.

## Summary

| Gap | Severity | Defect | Check | Current source | Expected after repair |
| --- | --- | --- | --- | --- | --- |
| GAP-01 | CRITICAL | `QA_MESSAGE_REACTIONS_TABLE_MISSING_BREAKS_PRINCIPAL_READ` | `REACTIONS_FAIL_SOFT` | `FAIL` `REACTIONS_FAILURE_DISCARDS_BASE_MESSAGES` | `PASS` `BASE_MESSAGES_RENDER_WITHOUT_REACTIONS_TABLE` |
| GAP-02 | HIGH | `PRINCIPAL_PUBLIC_HISTORY_WINDOW_LATEST_100_NO_CURSOR` | `PAGINATION_AVAILABLE` | `FAIL` `NO_CONTINUATION_TOKEN` | `PASS` `PAGINATION_REACHES_FULL_CORPUS` |
| GAP-03 | HIGH | `APP_WRITE_PATH_USES_NONEXISTENT_REPLY_TO_COLUMN` | `REPLY_WRITE_CONTRACT` | `FAIL` `WRITE_PAYLOAD_USES_REPLY_TO_COLUMN` | `PASS` `WRITE_CONTRACT_USES_REPLY_TO_ID` |
| GAP-04 | MEDIUM | `HISTORICAL_REPLY_TO_ID_NOT_MAPPED_TO_REPLY_TO_OBJECT` | `REPLY_READ_CONTRACT` | `FAIL` `MAPPER_IGNORES_REPLY_TO_ID` | `PASS` `HISTORICAL_REPLIES_RENDERABLE_33_33` |

---

## GAP-01 CRITICAL — reactions must fail soft

**Defect:** the `message_reactions` table is absent. The current hydration path
does an unguarded `if (error) throw error`, `getRoomMessages` catches the throw,
and returns `messages: []`. The principal room shows zero messages.

**Synthetic scenario**

- Fake `messages` table: 500 synthetic rows in `room_id=principal`.
- Fake `message_reactions` table: returns `PGRST205`
  (`Could not find the table 'public.message_reactions' in the schema cache`).
- The real/fixture `getRoomMessages('principal', 100)` is executed.

**PASS criteria**

| Assertion | Required |
| --- | --- |
| `delivered_messages` | `> 0` |
| Base messages render with the reactions table absent | `YES` |
| Reaction state is default/empty: zero counts, empty array, or absent | `YES` |
| `getRoomMessages` does not throw | `YES` |
| `error_code` may be `PGRST205` | recorded, non-fatal |
| `network_calls` | `0` |
| `fake_client_only` | `true` |

**Explicit non-requirement:** the verifier does **not** require creating the
`message_reactions` table and does **not** fail the repair because the table is
missing. The MVP without that table is accepted when base messages still render
and reactions default to zero/empty.

**Current evidence**

- `delivered_messages: 0`
- `error_code: PGRST205`
- `hydration_has_unguarded_throw: true`
- `read_catch_returns_empty: true`
- `all_reactions_default: false`

---

## GAP-02 HIGH — the application contract must reach 500 rows

**Defect:** the read path asks for a batch of 500 but the application contract
is capped at 100. Rows 101–500 are unreachable; there is no cursor, older-page
function, or continuation token.

**Synthetic scenario**

- 500 synthetic rows, deterministic `created_at` and `id` ordering.
- The verifier calls the application read function at page size 100 and feeds
  back any continuation token, up to 50 pages.
- Both `getRoomMessages`, `getRoomMessagesPage`, `listRoomMessages`, and
  `loadOlderMessages` are recognized as read entry points.
- A cursor passed as a positional argument, as a third options object, or as a
  timestamp-only argument is supported.

**PASS criteria**

| Assertion | Required |
| --- | --- |
| Unique reachable rows | `500` |
| Duplicates | `0` |
| Missing rows | `0` |
| Cursor loop | `NO` |
| Pages | `>= 2` |
| Coverage | `100%` |
| Read function accepts a cursor/options parameter, or an equivalent token | `YES` |

**Explicit non-requirement:** the repair does **not** need to return 500 rows in
one request. Pagination, a cursor, load-older, an options object, or an
equivalent provable mechanism is accepted. A `hasMore` flag alone is not a
continuation mechanism unless the read function accepts a cursor or options
parameter.

**Current evidence**

- `read_function: getRoomMessages`
- `parameter_names: ["roomId", "limit"]`
- `cursor_parameter_present: false`
- `pages: 1`
- `reachable_rows: 100`
- `unique_rows: 100`
- `missing: 400`
- `coverage_percent: 20`
- `cursor_loop: false`
- `hard_cap_100: true`

---

## GAP-03 HIGH — the write path must use `reply_to_id`

**Defect:** the canonical database column is `messages.reply_to_id`, but the
application validates and inserts `reply_to`, which does not exist in the
schema. The write path cannot persist reply links.

**Synthetic scenario**

- Fake `messages` table, empty.
- `sendMessage('principal', { content, type, clientId, replyTo: { messageId, username, content } })`.
- The fake client captures the validated payload and the insert payload.
- No remote write is made.

**PASS criteria**

| Assertion | Required |
| --- | --- |
| `sendMessage` exists | `YES` |
| `validateMessagePayload` exists | optional; inspected when present |
| `insert_payload.reply_to_id` | `PRESENT` |
| `insert_payload.reply_to` | `NOT_SENT_AS_DB_COLUMN` |
| `validate_payload.reply_to_id` | optional; the insert payload is authoritative |
| `validate_payload.reply_to` | may be a view object, but must not reach the insert as `reply_to` |
| `reply_to_id` value equals the synthetic target id | `YES` |
| Remote write | `false` |

The verifier inspects the application contract/payload after the repair; it
does not require a remote write. A synthetic local payload is sufficient.

**Current evidence**

- `validate_payload_keys`: `content, media_bucket, media_mime, media_path, media_size, message_type, reply_to`
- `insert_payload_keys`: `author_id, client_id, content, media_bucket, media_mime, media_path, media_size, message_type, reply_to, room_id`
- `validate_reply_to_id: false`
- `validate_reply_to: true`
- `insert_reply_to_id: false`
- `insert_reply_to: true`
- `remote_write: false`

---

## GAP-04 MEDIUM — historical replies must map and render

**Defect:** 33 database replies have valid targets, but the UI quote contract
is lost. `normalizeMessage` reads `row.reply_to || row.replyTo` and ignores the
canonical `reply_to_id`. The UI has a `MessageQuote` renderer, but it never
receives a `replyTo` object.

**Synthetic scenario**

- 40 synthetic rows, of which 33 have `reply_to_id` pointing to rows 1–33.
- All targets exist.
- The read path is executed and normalized messages are inspected.
- A separate missing-target variant points one reply at a nonexistent id.

**PASS criteria**

| Assertion | Required |
| --- | --- |
| Reply rows read | `33/33` |
| Reply objects mapped | `33` |
| Targets resolved to the correct target content | `33/33` |
| `renderable` | `33/33` |
| Wrong ids | `0` |
| Missing targets | `0` |
| UI quote renderer present | `YES` (when the UI source is available) |
| PII in evidence | `NO` |

**Current evidence**

- `corpus_rows: 40`
- `reply_rows: 33`
- `messages_read: 40`
- `mapped_reply_objects: 0`
- `resolved_targets: 0`
- `renderable: 0/33`
- `ui_quote_renderer: true`
- `mapper_reads_reply_to_id: false`

---

## Local negative fixtures

`LOCAL_VERIFIER_TESTS.mjs` proves the verifier fails for each defect. All tests
run with `globalThis.fetch` replaced by a rejecting counter.

| # | Fixture | Expected verifier result | Test |
| --- | --- | --- | --- |
| 1 | Repaired contract | All four `PASS` | `REPAIRED_CONTRACT_ALL_PASS` |
| 2 | Reaction hydration throws | `FAIL` (`REACTIONS_FAILURE_DISCARDS_BASE_MESSAGES` or `READ_THREW_ON_REACTIONS_FAILURE`) | `NEGATIVE_REACTION_THROW_DISCARDS_BASE_MESSAGES` |
| 3 | Read returns only 100 with no continuation | `FAIL` `NO_CONTINUATION_TOKEN` | `NEGATIVE_NO_PAGINATION_RETURNS_ONLY_100` |
| 4 | Cursor repeats rows | `FAIL` `CURSOR_LOOP` or `CURSOR_REPEATS_ROWS` | `NEGATIVE_CURSOR_REPEAT_FAILS` |
| 5 | Cursor skips rows | `FAIL` `ROWS_MISSING` or `CURSOR_LOOP` | `NEGATIVE_CURSOR_SKIP_FAILS` |
| 6 | Write payload contains `reply_to` | `FAIL` `WRITE_PAYLOAD_USES_REPLY_TO_COLUMN` | `NEGATIVE_WRITE_USES_REPLY_TO_FAILS` |
| 7 | Mapper ignores `reply_to_id` | `FAIL` `MAPPER_IGNORES_REPLY_TO_ID` | `NEGATIVE_MAPPER_IGNORES_REPLY_TO_ID_FAILS` |
| 8 | Reply target missing | `FAIL` `REPLY_TARGET_MISSING` | `NEGATIVE_REPLY_TARGET_MISSING_FAILS` |

Guard tests also prove: the canonical QA ref is accepted, the Production ref is
rejected, the prior 21-character ref spelling is rejected, unknown refs and
malformed URLs are rejected, and `POST`/`PATCH`/`DELETE` are rejected before
`fetch`.

Result: `20/20 PASS`, `NETWORK_CALLS_LOCAL = 0`.

## Certification boundary

This matrix defines acceptance criteria for the future gate. A `PASS` from this
verifier is necessary but does not replace the future QA read-only traversal and
the future certification verdict. In this gate:

- `CERTIFIED = NO`
- `REPAIR_APPLIED = NO`
- `QA_EXECUTED = NO`
- `PRODUCTION_CONTACTED = NO`
