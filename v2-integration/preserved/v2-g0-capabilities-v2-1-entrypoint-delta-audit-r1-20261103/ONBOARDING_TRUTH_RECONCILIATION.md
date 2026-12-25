# Onboarding truth reconciliation

## Five-way separation

| Question | Finding | Evidence |
|---|---|---|
| Capability implemented? | Yes. Ports and route invoke `onboarding.getState`, `onboarding.acceptPolicyAge`, and `onboarding.complete`. | `src/v2/onboarding-ports.ts:65-127`, `src/routes/incorporacion/index.tsx:87-134` |
| Capability certified? | Yes for the named manifest operations. | Canonical manifest entries for the three operations; accepted QA closure status; supplied manifest SHA. |
| Flow currently completable? | No. The frontend hardcodes `NORMS_RECORDABLE = false`, disables the norms checkbox, and does not expose a server receipt operation. | `src/routes/incorporacion/index.tsx:24-30,54-61,119-129`; norms-state packet. |
| Blocking dependency? | Norms owner decision plus a recordable server receipt/version contract. | `approved/evidence/launch-legal-minimum-r1/03_NORMS_RECORDABLE_BLOCKER_PACKET_R1.md` |
| Stale reason copy? | Yes. `productTruth.ts` still marks `product.onboarding` `NOT_IMPLEMENTED` and says `onboarding.* = NOT_IMPLEMENTED_YET`, despite the canonical manifest/QA state. | `src/server/assistant/productTruth.ts:379-390`; alignment test exception at `src/test/assistant-product-truth-capability-alignment.test.ts:372-377`. |

## Verdict

`CAPABILITY_CORRECT / FLOW_BLOCKED_BY_NORMS` with `PRODUCT_TRUTH_STALE` as a separate assistant-truth defect. At the reconciliation level this is `MULTIPLE_DEFECTS`, not a reason to downgrade the accepted capability manifest or to approve Norms.

No Norms content was modified or approved.

