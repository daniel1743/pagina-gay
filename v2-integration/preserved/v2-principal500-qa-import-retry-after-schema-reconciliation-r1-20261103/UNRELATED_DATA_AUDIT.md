# UNRELATED_DATA_AUDIT

**Batch:** `principal500-qa-retry-r1-20261103-1210`
**PRE:** `PRE_SNAPSHOT.json` (captured before RUN 1)
**POST:** `REMOTE_AUDIT.json` (captured after RUN 2)

---

## 1 · PRE vs POST

| Object | PRE | POST | Delta | Expected |
|---|---:|---:|---:|---|
| `messages` total | 0 | 500 | +500 | +500 (the batch) |
| `messages` excluding batch | 0 | 0 | 0 | 0 |
| `principal` room | 0 | 500 | +500 | +500 |
| other rooms (all) | 0 | 0 | 0 | 0 |
| `profiles` | 36 | 36 | 0 | 0 |
| `opin_posts` | 0 | 0 | 0 | 0 |
| `opin_comments` | 0 | 0 | 0 | 0 |
| `import_ledger` total | 0 | 500 | +500 | +500 (the batch) |
| `import_ledger` other batches | 0 | 0 | 0 | 0 |

The only changes are the authorized batch rows and their ledger receipts.

## 2 · Room distribution after RUN 2

```text
qa-room-off-20261028222314  = 0
qa-room-off-20261028222649  = 0
principal                   = 500
qa-room-1-20261028222314    = 0
qa-room-2-20261028222314    = 0
qa-room-1-20261028222649    = 0
qa-room-2-20261028222649    = 0
```

Every non-`principal` room is exactly as it was PRE (0 rows).

## 3 · Content and PII

The audit selected only structural columns (`id`, `room_id`, `author_id`,
`client_id`, `created_at`, `edited_at`, `legacy_source`, `legacy_message_id`,
`reply_to_id`, `import_batch`, `imported_at`). No message content was selected
or printed.

```text
CONTENT_SELECTED        = NO
PII_PRINTED             = NO
UNRELATED_MESSAGES_CHANGED = 0
OTHER_ROOMS_CHANGED     = NO
PROFILES_CHANGED        = NO
OPIN_CHANGED            = NO
```

```text
UNRELATED_DATA_AUDIT = PASS
```
