# RUN2_IDEMPOTENCY_RESULT

**Status: `NOT_EXECUTED`**

```text
RUN2_EXECUTED        = NO
REASON               = RUN1_NOT_EXECUTED
NEW_INSERTS_RUN2     = NOT_MEASURED
UPDATES_RUN2         = NOT_MEASURED
DUPLICATES_RUN2      = NOT_MEASURED
PARTIAL_IMPORT_STATE = NO
REMOTE_WRITES        = 0
```

The second run exists to prove idempotency (`0 inserts / 500 updates`) after a
successful first run. A first run never happened, so this measurement is
undefined. It is not reported as zero or as a pass.

The candidate's offline T18 already covers the same-batch RUN 2 path in the
frozen executor package; that evidence was not re-run or modified here.
