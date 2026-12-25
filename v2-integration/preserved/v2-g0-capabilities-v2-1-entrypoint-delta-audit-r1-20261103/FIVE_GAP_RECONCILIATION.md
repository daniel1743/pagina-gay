# Five-gap reconciliation

## Accepted snapshot

The canonical manifest remains the accepted snapshot: `approved/src/contracts/capabilities.json`, revision `r11-rooms-20261102.1`, SHA `aa97172fd2ca504a025edca5ad337e1a178fb53163fe1ed18504480d22a472a8`, 102 total and 26 certified available. No evidence of a later manifest change was found during this audit.

| Gap | Current finding | Classification | G0 effect |
|---|---|---|---|
| `remoteCertification=false` | Defined at `approved/src/contracts/capabilities.json:6`; no source/runtime/test consumer. It records that the catalog has no remote certification claim. | `OWNER_DECISION_REQUIRED` | Named G0-B3 item; not an implementation failure by itself. |
| `scopeRevision="unbound"` | Defined at `approved/src/contracts/capabilities.json:4`; runtime uses a separate local invalidation token (`scope-0`, `runtime.tsx:111-129`). No manifest consumer binds the two. | `METADATA_DEBT` | Named G0-B3 item until the owner defines the binding; no runtime break reproduced. |
| Root `v2-integration/capabilities.json` | r7 copy; no runtime, test, or build consumer found. Historical/promotion docs call it a convenience workspace copy. | `SUPERSEDED_COPY` | Can mislead a human, but does not explain current runtime availability. |
| `approved/delivery/PENDING_CAPABILITIES.json` | r7 copy; used by `approved/README.md:43` as the literal pending inventory and referenced by delivery/promotion documentation, not runtime/tests/build. | `DANGEROUS_STALE_ARTIFACT` | Can produce a false “0 available” report when read as current delivery truth. |
| Onboarding + Principal tabs | Onboarding operations are certified, but `productTruth.ts:379-390` is stale and the flow remains blocked by `NORMS_RECORDABLE=false`. `ChatParts.tsx:42-45` visibly links private/request tabs and `ChatShell.tsx:83` renders them for Principal. | `MULTIPLE_DEFECTS / REAL_OMISSION` | G0-B3 remains blocked by named repairs; both Anti Gravity gates require reopening. |

## Consolidated answers

- `REMOTE_CERTIFICATION = OWNER_DECISION_REQUIRED`
- `SCOPE_REVISION = METADATA_DEBT`
- `STALE_MANIFEST_1 = SUPERSEDED_COPY`
- `STALE_MANIFEST_2 = DANGEROUS_STALE_ARTIFACT`
- `ONBOARDING_CAPABILITY = CAPABILITY_CORRECT`
- `ONBOARDING_FLOW = BLOCKED`
- `ONBOARDING_BLOCKED_BY = NORMS_OWNER_DECISION_PENDING + MISSING_RECORDABLE_SERVER_RECEIPT`
- `PRIVATE_CHAT_TAB_VISIBLE = YES`
- `REQUESTS_TAB_VISIBLE = YES`
- `DESTINATIONS_FAIL_CLOSED = YES`
- `DATA_LEAK = NO_REPRODUCED`

