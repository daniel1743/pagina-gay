# HASH_GUARDS

**Status:** `HASH_GUARDS_READY`
**Order:** all hash checks run before any network construction.

---

## 1 · Frozen hashes

| Artifact | SHA-256 | Rows / shape |
|---|---|---|
| `CANONICAL_TO_RUNNER_ADAPTER.mjs` | `f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d` | adapter |
| `runner-input.chat.principal500.json` | `1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368` | 500 rows |
| `runner-input.opin.empty.json` | `37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570` | exactly `[]\n` (3 bytes) |
| `run1/migration-plan.json` | `8a8a384576fa3eafbd44988e637f59a8e1f96aadbe017366ed45c9f43d295aa2` | 500 inserts / 0 quarantine |

These are the R2 `AUTHORITATIVE_INPUTS.md` values. The executor was checked
against the actual local files during this gate:

```text
adapter  : f536bf9c…918d  MATCH
chat     : 1ef47991…2368  MATCH
OPIN     : 37517e5f…b570  MATCH
plan     : 8a8a3845…5aa2  MATCH
```

---

## 2 · `verifyFileHashes()`

Checks, in order:

1. adapter SHA → `ADAPTER_HASH_MISMATCH`;
2. chat input SHA → `INPUT_HASH_MISMATCH`;
3. OPIN input SHA → `OPIN_INPUT_MISMATCH`;
4. OPIN content, trimmed, must equal `[]` → `OPIN_INPUT_MISMATCH`;
5. runner plan SHA → `RUNNER_PLAN_HASH_MISMATCH`.

A hash mismatch always aborts with `ABORT_BEFORE_NETWORK` semantics. The
function returns the four computed hashes only after all checks pass.

The OPIN content check is deliberate: the R2 runbook requires the exact 3-byte
file `5B 5D 0A`. The shape `{"posts":[],"comments":[]}` produced a phantom row
in the runner and is rejected even if its SHA were supplied.

---

## 3 · Plan-level checks

`validatePlan()` additionally requires:

```text
counts.source_rows            = 500
counts.rows_to_insert         = 500
counts.quarantined            = 0
counts.duplicates             = 0
chat.source_messages          = 500
chat.importable               = 500
chat.replies                  = 33
chat.unresolved_replies       = 0
chat.principal_only           = true
chat.quarantined              = 0
opin.posts/comments/quar.     = 0
operations.length             = 500
plan inputs chat hash/rows     = certified chat hash / 500
plan inputs opin hash/rows     = certified empty OPIN hash / 0
```

---

## 4 · Why this matters

A matching plan SHA proves the plan is the certified RUN 1 plan. A matching
chat SHA proves the transformed corpus is byte-identical to the certified
output. A matching OPIN SHA plus the exact `[]` text proves no OPIN row can
enter the batch.

---

## 5 · Test coverage

| Test | Assertion |
|---|---|
| T05 | Adapter SHA mismatch aborts |
| T06 | Chat input SHA mismatch aborts |
| T07 | Plan SHA mismatch aborts |
| T08 | Row count ≠ 500 aborts |
| T09 | 500-row certified shape is accepted |
| T11 | `[]\n` is accepted; object-shaped OPIN is rejected |

Tests compute temporary hashes for the mismatch cases so no fixture is ever
claimed to be a certified corpus.
