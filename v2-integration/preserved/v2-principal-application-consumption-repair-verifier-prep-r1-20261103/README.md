# V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_VERIFIER_PREP_R1

**Owner:** CIAN / AGENTE 1  
**Date:** 2026-11-03  
**Mode:** `READ_ONLY / LOCAL VERIFIER PREPARATION`  
**Source gate:** `V2_PRINCIPAL500_QA_APPLICATION_CONSUMPTION_CERTIFICATION_R1`  
**Source gate verdict:** `PARTIAL / NAMED_PRINCIPAL500_CONSUMPTION_FAILURES`

## What this package is

This package prepares an independent verifier for the future repair of the four
named application-consumption defects:

| Gap | Name | Verifier check |
| --- | --- | --- |
| GAP-01 CRITICAL | `QA_MESSAGE_REACTIONS_TABLE_MISSING_BREAKS_PRINCIPAL_READ` | `REACTIONS_FAIL_SOFT` |
| GAP-02 HIGH | `PRINCIPAL_PUBLIC_HISTORY_WINDOW_LATEST_100_NO_CURSOR` | `PAGINATION_AVAILABLE` |
| GAP-03 HIGH | `APP_WRITE_PATH_USES_NONEXISTENT_REPLY_TO_COLUMN` | `REPLY_WRITE_CONTRACT` |
| GAP-04 MEDIUM | `HISTORICAL_REPLY_TO_ID_NOT_MAPPED_TO_REPLY_TO_OBJECT` | `REPLY_READ_CONTRACT` |

The verifier reads the current source read-only, executes the relevant
read/write paths against an in-process synthetic Supabase double, and returns
an individual `PASS`/`FAIL` for each check.

**This gate does not repair, certify, deploy, or contact QA/Production.** The
current source is expected to fail all four checks; that is the baseline the
verifier is built to detect.

## Preparation result

| Item | Result |
| --- | --- |
| Gaps covered | `4/4` |
| Checks executed | `4` |
| Current source baseline | `4 FAIL` (expected) |
| Local fixtures | `20/20 PASS` |
| Local network calls | `0` |
| Production contacted | `NO` |
| Production changed | `NO` |
| QA changed | `NO` |
| Source changed | `NO` |
| Verifier verdict | `PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER_READY` |

### Current source baseline

These failures are the verifier working correctly against the unrepaired
source. They are not a certification result.

| Check | Status | Code | Current evidence |
| --- | --- | --- | --- |
| `REACTIONS_FAIL_SOFT` | `FAIL` | `REACTIONS_FAILURE_DISCARDS_BASE_MESSAGES` | `message_reactions` returns `PGRST205`; `hydrateMessageReactions` has an unguarded `if (error) throw error`; `getRoomMessages` catches and returns `messages: []`; `0` base messages delivered. |
| `PAGINATION_AVAILABLE` | `FAIL` | `NO_CONTINUATION_TOKEN` | 500-row synthetic corpus; page size 100; `100` reachable, `400` missing, `0` duplicates, `CURSOR_LOOP=NO`; no cursor parameter or continuation token. |
| `REPLY_WRITE_CONTRACT` | `FAIL` | `WRITE_PAYLOAD_USES_REPLY_TO_COLUMN` | Synthetic write probe: `reply_to` is present in both the validated payload and the captured insert; `reply_to_id` is absent. No remote write was performed. |
| `REPLY_READ_CONTRACT` | `FAIL` | `MAPPER_IGNORES_REPLY_TO_ID` | 40 synthetic rows with 33 replies and 33 valid targets; `40` messages read, `0` reply objects mapped, `0/33` renderable. The UI quote renderer exists, so the loss is in the mapper. |

Full evidence: `CURRENT_SOURCE_VERIFIER_REPORT.json`.

## What the future certification must show

The future gate must run this verifier against the repaired source and obtain
four `PASS` results. Expected data values for the QA read-only traversal are:

```
PRINCIPAL500_ROWS = 500
REACHABLE_ROWS = 500
UNIQUE_ROWS = 500
DUPLICATES = 0
MISSING = 0
CURSOR_LOOP = NO
BASE_MESSAGES_RENDER_WITHOUT_REACTIONS_TABLE = YES
REPLY_WRITE_COLUMN = reply_to_id
HISTORICAL_REPLIES_RENDERABLE = 33/33
RUNTIME_ERRORS = 0
```

### GAP-01 acceptance without `message_reactions`

The verifier **does not require** the `message_reactions` table to be created.
The MVP is acceptable when the table is absent, provided reaction hydration
fails soft and the base message rows still render with a default/empty reaction
state (zero counts, an empty array, or no reaction state at all). The synthetic
scenario makes `message_reactions` return `PGRST205`; the check passes only if
`getRoomMessages` still delivers messages and no delivered message carries a
non-zero reaction state.

### GAP-02 acceptance without 500 rows in one request

The verifier does not require 500 rows in one request. It requires a provable
way to reach the full 500-row corpus using the application contract:

- a cursor or continuation token, or
- an options-object cursor/before token, or
- an explicit older-page function, or
- an equivalent mechanism whose token can be fed back to the read function.

It traverses up to `MAX_PAGES` (50) pages at page size 100 and certifies
`UNIQUE_REACHABLE=500`, `DUPLICATES=0`, `MISSING=0`, `CURSOR_LOOP=NO`. A
continuation token that is merely derived by the caller from `hasMore` is not
considered available unless the read function actually accepts a cursor or
options parameter.

### GAP-03 acceptance without a remote write

The verifier calls the application `sendMessage` path only against the
in-process fake client. A reply payload is built synthetically. The check
passes only when:

- the captured **insert** payload has `reply_to_id` and not `reply_to`;
- the `reply_to_id` value equals the synthetic target id.

A `validateMessagePayload` helper is inspected when present, but it is not
required: a repair may inline validation. The database-bound insert payload is
authoritative. A validator may carry a `reply_to` view object as long as that
object is not inserted as a database column.

### GAP-04 acceptance

A synthetic 40-row corpus contains 33 reply rows whose targets exist in the
corpus. The check passes only when all 33 rows are read, each produces a
normalized reply object with the correct target id and target content, and the
UI quote renderer is present. Missing targets, ignored `reply_to_id`, wrong ids,
or unread reply rows each fail with a distinct code.

## Commands

From this directory:

```bash
# Human-readable baseline against the current source
node PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs --summary

# Machine-readable report
node PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs --out CURRENT_SOURCE_VERIFIER_REPORT.json

# Local positive/negative fixtures (no network)
node LOCAL_VERIFIER_TESTS.mjs

# QA read-only plan (no network)
node PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs --qa-readonly
```

The verifier also accepts `--source-root <dir>` when the repaired source lives
in a different checkout. Candidate roots are the supplied root, its `approved/`
subdirectory, and its `v2-integration/` subdirectory.

## Safety invariants

- `approved/src/**`, QA, Production, SQL, schema, frontend, and backend are not
  modified by this package.
- No remote write exists in the verifier. The write check uses an in-process
  fake Supabase client and records `remote_write: false`.
- The QA mode is a plan by default. With `--execute` it uses `GET` and `HEAD`
  only, only on `/rest/v1/`, with `redirect: 'error'`.
- The Production ref `uvggszuvxdrdbaaedqyr` is rejected before any request.
- The canonical QA ref is `lbabocnkvdxjuddbaarn`; any other ref is rejected.
- The QA traversal selects no message content, author id, or historical display
  name. Evidence contains counts and a SHA-256 fingerprint, never credentials,
  raw content, or PII.
- Local tests replace `globalThis.fetch` with a rejecting counter and report
  `NETWORK_CALLS_LOCAL = 0`.

## Package contents

| File | Purpose |
| --- | --- |
| `README.md` | This document. |
| `PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs` | Independent four-check verifier plus QA read-only mode. |
| `LOCAL_VERIFIER_TESTS.mjs` | Repaired fixture, named negative fixtures, guard tests, network guard. |
| `GAP_ACCEPTANCE_MATRIX.md` | Per-gap acceptance criteria and negative-test mapping. |
| `QA_READONLY_VERIFICATION_PLAN.md` | QA traversal design, read-only enforcement, and expected values. |
| `STATUS.json` | Machine-readable status and current baseline. |
| `CURRENT_SOURCE_VERIFIER_REPORT.json` | Full evidence from the current source run. |
| `LOCAL_VERIFIER_TEST_OUTPUT.json` | Full local test results and source inventory baseline. |
| `SHA256SUMS.txt` | SHA-256 checksums for the package files. |
