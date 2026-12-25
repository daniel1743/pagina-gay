# RUN1_IMPORT_RESULT

**Status: `NOT_EXECUTED`**

```text
RUN1_EXECUTED        = NO
RUN1_INSERTS         = 0
RUN1_UPDATES         = 0
RUN1_DUPLICATES      = 0
RUN1_QUARANTINE      = 0
BATCH_ROWS_REMOTE    = 0
REPLIES_RESOLVED     = 0
REMOTE_WRITES        = 0
PARTIAL_IMPORT_STATE = NO
```

RUN 1 was not started because the remote precheck failed before any write.

The blocking condition is schema-level, not data-level:

- `messages.client_id` does not exist in QA, but the executor sends it in
  every insert row.
- `messages.is_historical` does not exist in QA, while the R2 post-import
  verifier references it.

Under the gate instructions, a precheck failure stops the run and forbids
on-the-fly repair. No import was attempted and no rollback is needed.

Plan-side expectations remain available for the repaired gate:

```text
source rows          = 500
importable rows      = 500
quarantine           = 0
duplicates           = 0
replies              = 33
authors null         = 500
authors mapped       = 0
room                 = principal
OPIN rows            = 0
```

See `BATCH_ROW_AUDIT.md` for the exact payload/column mismatch.
