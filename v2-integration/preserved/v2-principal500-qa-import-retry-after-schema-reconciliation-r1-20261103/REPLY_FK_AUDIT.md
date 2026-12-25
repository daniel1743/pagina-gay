# REPLY_FK_AUDIT

**Batch:** `principal500-qa-retry-r1-20261103-1210`
**Source:** `REMOTE_AUDIT.json`, `RUN1_RECEIPT.json`, `RUN2_RECEIPT.json`

---

## 1 · Result

```text
REPLY_ROWS               = 33
REPLIES_RESOLVED         = 33/33
SELF_REPLIES             = 0
REPLIES_OUTSIDE_BATCH    = 0
```

## 2 · Identifier space

`reply_to_id` stores a **remote `messages.id` UUID**, not a
`legacy_message_id`. The audit compares `reply_to_id` against the set of `id`
values of the same batch:

```text
reply_to_id ∈ { id of messages where import_batch = batch }   -> 33/33
reply_to_id = id (self)                                       -> 0
reply_to_id outside batch                                     -> 0
```

This is the correction recorded as D01 in the executor audit. The reconciled
SQL verifier (`REPLIES_OUTSIDE_BATCH`) uses the same identifier space:

```sql
not exists (
  select 1 from public.messages t
  where t.id = b.reply_to_id
    and t.import_batch = p.batch
)
```

## 3 · Plan consistency

The RUN 1 plan declared 33 reply operations, all `reply_resolution = resolved`,
all targets inside the 500-row corpus. The executor resolved all 33 through the
runtime UUID map (`legacy_id -> id`) and patched only the 33 reply rows.

## 4 · After RUN 2

RUN 2 repatched the 500 rows and re-resolved the same 33 replies. The final
counts are identical:

```text
REPLY_ROWS               = 33
REPLIES_OUTSIDE_BATCH    = 0
SELF_REPLIES             = 0
```

```text
REPLY_FK_AUDIT = PASS
```
