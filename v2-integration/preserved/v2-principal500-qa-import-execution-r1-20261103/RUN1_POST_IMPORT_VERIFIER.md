# RUN1_POST_IMPORT_VERIFIER

**Status: `NOT_EXECUTED`**

No import ran, so there is no batch to verify and the executor's
`verifyPostImport()` was not invoked.

```text
PRINCIPAL_IMPORTED_ROWS        = 0
LEGACY_IDS_UNIQUE              = n/a
DUPLICATES                     = 0
ORDER_PRESERVED                = n/a
TIMESTAMPS_PRESERVED           = n/a
REPLIES_RESOLVED               = 0
ROOM                           = n/a
FAKE_ACCOUNTS_CREATED          = 0
FABRICATED_UUIDS               = 0
OTHER_ROOMS_CHANGED            = NO
OPIN_IMPORTED                  = NO
LEDGER_ROWS                    = 0
PREEXISTING_PRINCIPAL_CHANGED  = NO
SELF_REPLIES                   = 0
REPLIES_OUTSIDE_BATCH          = 0
```

The independent PRE snapshot is saved as `PRE_SNAPSHOT.json`. Because no
write occurred, the post state is identical to the pre state for every table
read by the verifier.

A verifier cannot pass or fail an import that was never executed. This file
records the non-execution; it is not a PASS.
