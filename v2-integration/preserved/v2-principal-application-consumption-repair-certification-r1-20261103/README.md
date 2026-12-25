# V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1

**Gate:** `V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1`
**Owner:** CIAN / AGENTE 1
**Date:** 2026-11-03
**Mode:** `STRICT READ_ONLY / OFFLINE CERTIFICATION`
**QA target:** `lbabocnkvdxjuddbaarn`
**Production target (rejected):** `uvggszuvxdrdbaaedqyr`

## 1. Verdict

```text
FINAL_VERDICT =
PARTIAL / REPAIR_APPLIED_TO_NON_RUNTIME_OR_LEGACY_SOURCE
```

The Anti Gravity repair was applied to the **root legacy service**
`gay chat/src/services/supabaseChatService.js`. The canonical V2 frontend under
`v2-integration/approved` does **not** import that file and does not resolve it
through any alias, path mapping, symlink, or build indirection. Its Principal
read/write implementation is
`v2-integration/approved/src/v2/rooms-ports.ts`.

Therefore the prepared independent verifier —
`PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs` — certifies the legacy module it
loads, not the V2 runtime. Its own source inventory proves the binding:

```text
chat_service.rel = src/services/supabaseChatService.js
chat_service.sha256 = 0453aa9f24b8985397e0a6d00256e03ff76579b9527560fa47709251f193b79b
source_root_label = gay chat
```

Run against the V2 canonical root (`--source-root approved`) it returns:

```text
GAPS_COVERED = 0/4
REACTIONS_FAIL_SOFT        = NOT_RUN (SOURCE_SERVICE_NOT_FOUND)
PAGINATION_AVAILABLE       = NOT_RUN (SOURCE_SERVICE_NOT_FOUND)
REPLY_WRITE_CONTRACT       = NOT_RUN (SOURCE_SERVICE_NOT_FOUND)
REPLY_READ_CONTRACT        = NOT_RUN (SOURCE_SERVICE_NOT_FOUND)
FINAL_VERDICT = PARTIAL / NAMED_VERIFIER_GAPS
```

This is the Phase 0 hard stop. The repair is real, but it is not in the V2
runtime. ANTI GRAVITY owns the source correction; this gate did not modify it.

## 2. Important distinction

The **canonical V2 runtime was already correct** for the four named behaviors.
An independent in-process traversal of the real `attachRoomsPorts` export
measured:

| Behavior | V2 runtime result |
|---|---|
| Reactions fail-soft | No `message_reactions` read exists in the V2 runtime path (0 reads) |
| Pagination | 500/500 reachable, 100 per page, 5 pages, 0 duplicates, 0 missing |
| Reply write | POST body uses `reply_to_id`; `reply_to` absent |
| Reply read | 33/33 synthetic historical replies mapped and renderable |

So there are two separate facts:

```text
V2_CANONICAL_RUNTIME_BEHAVIOR = PASS (independent local traversal)
DELIVERED_ANTI_GRAVITY_REPAIR_BOUND_TO_V2 = NO
REPAIR_CERTIFICATION = NOT_ISSUED
```

The verdict is about the **delivered repair**, not about whether the V2 runtime
can consume Principal500 today. It already can. But a certification of a repair
must certify the code the repair actually changed, and that code is not the V2
runtime.

## 3. Navigation certification

```text
PRIVATE_CHAT_TAB_VISIBLE = NO
REQUESTS_TAB_VISIBLE = NO
PRIVATE_REQUEST_BADGE_READS = REMOVED
DEEP_LINKS_FAIL_CLOSED = YES
```

`ChatTabs` mounts exactly one tab (`Salas`). `ChatShell` is only mounted with
`section="salas"` in production routes and passes no badges. The two badge
components and the private/requests panes remain in the file as dead V2.1 code;
no mounted V2.0 path invokes `privateChat.list` or `requests.list`. Deep links
`/chat/privados`, `/chat/privados/$threadId`, and `/chat/solicitudes` render
`HiddenSurface`. All navigation tests pass.

## 4. Local corpus traversal

```text
LOCAL_ROWS_REACHABLE = 500
LOCAL_ROWS_UNIQUE = 500
LOCAL_DUPLICATES = 0
LOCAL_MISSING = 0
HISTORICAL_REPLIES_RENDERABLE = 33/33
NETWORK_CALLS = 0
```

This is a synthetic corpus driven through the canonical V2 `rooms-ports.ts`.
It is not a QA or Production measurement. QA was **not** contacted, because the
Phase 0 boundary condition for Phase 6 was not met.

## 5. QA read-only

```text
QA_READONLY_EXECUTED = NO
REASON = RUNTIME_BINDING_INVALID
QA_CONTACTED = NO
QA_CHANGED = NO
PRODUCTION_CONTACTED = NO
PRODUCTION_CHANGED = NO
```

No environment file was read. No credentials were used. No request was made to
either project.

## 6. Regression

```text
TYPECHECK = PASS (tsgo --noEmit)
FULL_SUITE = 78/78 files, 1073/1073 tests PASS
TARGETED_SUITE = 4/4 files, 41/41 tests PASS
TEST_FILES_MODIFIED_BY_THIS_GATE = 0
SOURCE_CHANGED = NO
```

## 7. Package index

| File | Purpose |
|---|---|
| `README.md` | This document. |
| `RUNTIME_IMPORT_GRAPH.md` | Exact V2 entrypoints, import chain, and implementation paths. |
| `SOURCE_BOUNDARY_AUDIT.md` | Every changed file classified; hash and mtime evidence. |
| `NAV_CERTIFICATION.md` | Private/requests tab isolation and deep-link fail-closed. |
| `CONSUMPTION_4_GAP_RESULTS.md` | Verifier 4/4 on legacy, 0/4 on approved, V2 runtime results. |
| `PRINCIPAL500_TRAVERSAL.md` | 500-row local traversal, pagination, 33/33 replies. |
| `QA_READONLY_RESULTS.md` | Why QA was not executed; no-contact statement. |
| `REGRESSION_RESULTS.md` | Typecheck, targeted and full suite results. |
| `INTERRUPTED_GATE_CHECKPOINT.md` | Checkpoint of the interrupted schema/ledger gate. |
| `VERIFIER_RESULT.json` | Raw independent verifier report (default root). |
| `V2_RUNTIME_TRAVERSAL_RAW.json` | Raw V2 runtime traversal report. |
| `tools/v2-runtime-traversal.mjs` | Read-only local traversal harness. |
| `STATUS.json` | Machine-readable status. |
| `SHA256SUMS.txt` | Checksums for this package. |
