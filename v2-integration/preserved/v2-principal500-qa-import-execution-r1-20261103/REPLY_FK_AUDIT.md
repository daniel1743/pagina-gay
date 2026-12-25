# REPLY_FK_AUDIT

**Status:** plan-side only; no remote IDs exist because no import ran.

---

## 1 · Plan-side resolution

```text
replies in plan              = 33
reply_resolution = resolved  = 33
reply targets inside batch   = 33 (validated by validatePlan)
self replies                 = 0
unresolved replies           = 0
```

`validatePlan()` requires every `legacy_reply_to_id` to exist among the 500
plan legacy ids and rejects a self-reference. The frozen plan passes.

## 2 · Two identifier spaces

- `legacy_reply_to_id` refers to a legacy message id inside the corpus.
- `reply_to_id` in the remote table is a real `messages.id` UUID.

The executor resolves the second space only after the rows exist and their
remote UUIDs are read back. With no rows written, there is nothing to resolve.

## 3 · Remote state

```text
remote UUIDs resolved        = 0
reply_to_id values written   = 0
replies outside batch        = 0
replies pointing at unknown  = 0
```

No UUID was fabricated. No legacy id is printed in this package.

## 4 · Consequence

```text
REPLIES_RESOLVED = 0  (not executed)
EXPECTED_ON_RUN1 = 33
BLOCKER          = QA_MESSAGES_SCHEMA_MISSING_CLIENT_ID
```
