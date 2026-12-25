# WRITE_BOUNDARY_AUDIT

**Batch:** `principal500-qa-retry-r1-20261103-1210`
**Target:** `lbabocnkvdxjuddbaarn` (QA)
**Production:** `uvggszuvxdrdbaaedqyr` — never contacted

---

## 1 · Allowed vs observed writes

| Object | Allowed | RUN 1 | RUN 2 | Result |
|---|---|---:|---:|---|
| `messages` (Principal500 batch) | YES | 500 POST | 500 PATCH | allowed |
| `import_ledger` (same batch) | YES | 500 upsert | 500 upsert | allowed |
| `profiles` | NO | 0 | 0 | clean |
| Auth users | NO | 0 | 0 | clean |
| `opin_posts` / `opin_comments` | NO | 0 | 0 | clean |
| Norms / Photo / Storage | NO | 0 | 0 | clean |
| `reports` / `blocks` | NO | 0 | 0 | clean |
| Any row outside the batch | NO | 0 | 0 | clean |
| Production | NO | 0 | 0 | clean |

## 2 · Code-path audit

The frozen executor (`principal500-qa-import-executor.mjs`, SHA
`8c2773a6…d8ec3f`) exposes only these write calls:

```text
insertMessages()      POST   /messages                 (batch rows only)
updateMessageById()   PATCH  /messages?id=eq.<uuid>    (rows already proven same batch/room)
upsertLedger()        POST   /import_ledger            (batch rows only)
```

Every other transport method is `GET` or `HEAD`. The executor imports only Node
built-ins: no Auth SDK, no Storage SDK, no Firebase, no SQL client.

Before any update, `applyBatch()` requires the existing row to satisfy both:

```text
row.import_batch = batch
row.room_id      = principal
```

A row bound to another batch aborts with `LEGACY_ID_BOUND_TO_OTHER_BATCH` and is
never reassigned or repaired.

## 3 · No collision guard event

```text
LEGACY_ID_BOUND_TO_OTHER_BATCH = 0
```

No legacy ID was bound to another batch, so no collision path was taken.

## 4 · Remote calls

| Run | network calls | result |
|---|---:|---|
| RUN 1 | 84 | PASS |
| RUN 2 | 577 | PASS |

RUN 1: 500 inserts + 33 reply patches + 500 ledger upserts + reads.
RUN 2: 500 updates + 33 reply patches + 500 ledger upserts + reads.

## 5 · Tables unchanged

```text
PROFILES_TOTAL         = 36  (PRE 36)
AUTH_USERS_CREATED     = 0
OPIN_POSTS_TOTAL       = 0   (PRE 0)
OPIN_COMMENTS_TOTAL    = 0   (PRE 0)
OTHER_ROOMS_ROWS       = 0   (PRE 0)
PRODUCTION_CHANGED     = NO
```

```text
WRITE_BOUNDARY_AUDIT = PASS
```
