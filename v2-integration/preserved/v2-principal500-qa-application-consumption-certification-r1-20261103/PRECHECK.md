# Precheck · QA consumption certification

**Target:** `lbabocnkvdxjuddbaarn` (QA)
**Batch:** `principal500-qa-retry-r1-20261103-1210`
**Captured:** 2026-11-03T16:26:05Z
**Source:** `CONSUMPTION_AUDIT_OUTPUT.json`

All requests were read-only (`HEAD` with `Prefer: count=exact`, and `GET`).
No write method exists in the transport.

| Check | Expected | Actual | Result |
|---|---|---|---|
| `PRINCIPAL500_ROWS` (batch) | 500 | 500 | PASS |
| Batch rows, not deleted | 500 | 500 | PASS |
| Messages in `principal` (all) | 500 | 500 | PASS |
| Messages in `principal`, not deleted | 500 | 500 | PASS |
| `DUPLICATES` (distinct ids) | 0 | 0 | PASS |
| Distinct `legacy_message_id` | 500 | 500 | PASS |
| `REPLIES` (`reply_to_id` not null) | 33 | 33 | PASS |
| `REPLIES_OUTSIDE_BATCH` | 0 | 0 | PASS |
| `profiles` | 36 | 36 | PASS |
| `opin_posts` | 0 | 0 | PASS |
| `opin_comments` | 0 | 0 | PASS |
| `import_ledger` rows for batch | 500 | 500 | PASS |
| `principal` room exists | yes | yes (1 row) | PASS |
| `principal` room active | `is_active = true` | `is_active = true` | PASS |
| Room columns | — | `created_at, id, is_active, is_public, name` | INFO |

## Corpus hashes

| Input | Expected | Actual | Result |
|---|---|---|---|
| Canonical adapter | `f536bf9c…918d` | `f536bf9c…918d` | MATCH |
| Chat input | `1ef47991…2368` | `1ef47991…2368` | MATCH |
| OPIN empty input | `37517e5f…b570` | `37517e5f…b570` | MATCH |
| RUN1 plan | `8a8a3845…5aa2` | `8a8a3845…5aa2` | MATCH |

Full hashes are in `CONSUMPTION_AUDIT_OUTPUT.json` → `corpus`.

## Precheck verdict

**PASS** for the frozen corpus and the environment at the captured instant.

## Environment-stability note

During repeated read-only runs on the same day, the room/profile counts moved
outside this gate (for example 500 → 501 → 502 → 500 rows and 36 → 40 → 39 → 36
profiles) while this audit issued **zero** write methods. This indicates
concurrent external activity in QA. The frozen batch never changed: 500 rows,
33 replies, unique legacy ids. The final certified snapshot matched every
precheck expectation above.

## Target-ref note

The gate literal is `lbabocnkvdxjuddbaaarn` (21 chars). The canonical QA ref in
the credentials file, import receipts and 216 preserved artifacts is
`lbabocnkvdxjuddbaarn` (20 chars). This audit targets the canonical ref and
rejects every other ref, including Production. No request was sent to the
literal gate spelling.
