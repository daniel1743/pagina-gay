# UNRELATED_DATA_AUDIT

**Status:** PRE snapshot captured; no post state exists because no write was
performed.

---

## 1 · PRE snapshot (`PRE_SNAPSHOT.json`)

```text
captured_at = 2026-11-03T14:29:31.772Z
messages_total = 0
room_counts:
  principal                          = 0
  qa-room-1-20261028222314           = 0
  qa-room-2-20261028222314           = 0
  qa-room-off-20261028222314         = 0
  qa-room-1-20261028222649           = 0
  qa-room-2-20261028222649           = 0
  qa-room-off-20261028222649         = 0
excluding_batch_fingerprints = {}   (no rows exist)
profiles = 36
import_ledger total = 0
OPIN posts / comments = 0 / 0
```

## 2 · Unrelated data definition

The verifier compares every room except `principal` plus the preexisting
`principal` rows (excluding the imported batch) against this snapshot. With an
empty `messages` table, there are no unrelated rows to protect, and none were
touched.

```text
UNRELATED_MESSAGES_CHANGED = 0
OTHER_ROOMS_CHANGED        = NO
PROFILES_CHANGED           = NO
OPIN_CHANGED               = NO
LEDGER_CHANGED             = NO
```

## 3 · Consequence

```text
POST_SNAPSHOT_AVAILABLE = NO (no write)
PRE_STATE_PRESERVED     = YES
```

No cleanup or rollback is required.
