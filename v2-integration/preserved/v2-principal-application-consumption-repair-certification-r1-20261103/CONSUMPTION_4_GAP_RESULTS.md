# CONSUMPTION 4-GAP RESULTS

**Gate:** `V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_CERTIFICATION_R1`
**Verifier:** `preserved/v2-principal-application-consumption-repair-verifier-prep-r1-20261103/PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs`
**Local only:** no QA or Production request was made.

## 1. Summary

```text
REACTIONS_FAIL_SOFT = PASS_NON_QUALIFYING_LEGACY_SOURCE
PAGINATION          = PASS_NON_QUALIFYING_LEGACY_SOURCE
REPLY_WRITE         = PASS_NON_QUALIFYING_LEGACY_SOURCE
REPLY_READ          = PASS_NON_QUALIFYING_LEGACY_SOURCE

V2_RUNTIME_BINDING = NO
V2_REPAIR_CERTIFIED = NO
```

The verifier returns 4/4 PASS, but it loads
`src/services/supabaseChatService.js` — the root legacy V1 service. Under the
gate rule, a PASS counts as V2 certification only if Phase 0 proves the tested
code belongs to the real V2 runtime. It does not.

## 2. Run A — default root (legacy binding)

Command:

```text
node preserved/v2-principal-application-consumption-repair-verifier-prep-r1-20261103/PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs --summary
```

Raw report: `VERIFIER_RESULT.json`; summary: `verifier_summary_raw.txt`.

```text
GAPS_COVERED = 4/4

REACTIONS_FAIL_SOFT_CHECK = PASS (BASE_MESSAGES_RENDER_WITHOUT_REACTIONS_TABLE)
PAGINATION_CHECK          = PASS (PAGINATION_REACHES_FULL_CORPUS)
REPLY_WRITE_CHECK         = PASS (WRITE_CONTRACT_USES_REPLY_TO_ID)
REPLY_READ_CHECK          = PASS (HISTORICAL_REPLIES_RENDERABLE_33_33)

NETWORK_CALLS_LOCAL = 0
FINAL_VERDICT = PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER_READY
```

Source inventory reported by the verifier itself:

```text
source_root_label = gay chat
chat_service.rel = src/services/supabaseChatService.js
chat_service.sha256 = 0453aa9f24b8985397e0a6d00256e03ff76579b9527560fa47709251f193b79b
chat_facade.rel = src/services/chatService.js
chat_page.rel = src/pages/ChatPage.jsx
chat_messages.rel = src/components/chat/ChatMessages.jsx
message_quote.rel = src/components/chat/MessageQuote.jsx
chat_input.rel = src/components/chat/ChatInput.jsx
```

Every loaded file is root V1. No approved V2 file is in the inventory.

### Exact dynamic evidence

| Gap | Evidence |
|---|---|
| Reactions | 100 base messages delivered; `all_reactions_default=true`; `hydration_has_try_catch=true`; `hydration_has_unguarded_throw=false`; 0 network calls |
| Pagination | 500 expected, 500 reachable, 500 unique, 0 duplicates, 0 missing, 6 pages of 100/100/100/100/100/0, `cursor_loop=false`, `coverage_percent=100` |
| Reply write | payload keys include `reply_to_id`, exclude `reply_to`; `reply_to_id_matches_target=true`; fake client only, 0 remote writes |
| Reply read | 40 corpus rows, 33 reply rows, 33 mapped, 33/33 renderable, 0 unresolved targets, 0 wrong ids |

## 3. Run B — V2 canonical root

Command:

```text
node preserved/v2-principal-application-consumption-repair-verifier-prep-r1-20261103/PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs --source-root approved --summary
```

Raw output: `VERIFIER_APPROVED_ROOT_RAW.txt`.

```text
GAPS_COVERED = 0/4

REACTIONS_FAIL_SOFT_CHECK = NOT_RUN (SOURCE_SERVICE_NOT_FOUND)
PAGINATION_CHECK          = NOT_RUN (SOURCE_SERVICE_NOT_FOUND)
REPLY_WRITE_CHECK         = NOT_RUN (SOURCE_SERVICE_NOT_FOUND)
REPLY_READ_CHECK          = NOT_RUN (SOURCE_SERVICE_NOT_FOUND)

FINAL_VERDICT = PARTIAL / NAMED_VERIFIER_GAPS
```

This is the boundary proof: the verifier has no V2 source to test.

## 4. Run C — independent V2 runtime traversal

Because Run B proves the verifier cannot see V2, this gate additionally drove
the **real** V2 export through an in-process REST double:

```text
approved/src/v2/rooms-ports.ts
export attachRoomsPorts
importer approved/src/v2/runtime.tsx
```

Harness: `tools/v2-runtime-traversal.mjs`
Raw report: `V2_RUNTIME_TRAVERSAL_RAW.json`

| Gap | V2 runtime result |
|---|---|
| Reactions | `message_reactions_reads = 0`; no hydration operation exists in the V2 contract |
| Pagination | 500 expected, 500 reachable, 500 unique, 0 duplicates, 0 missing, 5 pages of 100, `cursor_loop=false` |
| Reply write | `POST` body contains `reply_to_id=<target>` and no `reply_to`; `ok=true` |
| Reply read | 33 expected, 33 mapped, `33/33` renderable |

```text
NETWORK_CALLS = 0
REMOTE_WRITES = 0
PII_IN_EVIDENCE = false
```

This proves the canonical V2 runtime already behaves correctly for the four
consumption gaps. It does **not** retroactively certify the Anti Gravity repair,
because the repair did not touch that runtime.

## 5. Certification decision

```text
VERIFIER_4_OF_4_ON_LEGACY = TRUE
VERIFIER_4_OF_4_ON_V2 = NOT_RUNNABLE
V2_RUNTIME_BEHAVIOR = PASS
REPAIR_APPLIED_TO_V2 = NO
V2_REPAIR_CERTIFIED = NO
```

Per the gate hard stop, the verdict is:

```text
PARTIAL / REPAIR_APPLIED_TO_NON_RUNTIME_OR_LEGACY_SOURCE
```
