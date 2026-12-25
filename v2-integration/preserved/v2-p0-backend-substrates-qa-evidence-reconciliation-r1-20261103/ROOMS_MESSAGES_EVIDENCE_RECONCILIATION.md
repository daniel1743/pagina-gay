# Rooms and Messages Evidence Reconciliation

## Rooms

`v2-integration/preserved/v2-mvp-principal-operational-qa-closure-r1-20261102/STATUS.json` records a certified bounded QA contract: Principal exists, is active/public, and room list, send and message-list operations pass (`63/63`). The canonical capabilities manifest is revision `r11-rooms-20261102.1`, SHA `aa97172fd2ca504a025edca5ad337e1a178fb53163fe1ed18504480d22a472a8`.

The Production preflight is only partial: catalog capture and authorization remain pending. Nine legacy non-public rooms were observed in the preserved snapshot; this does not turn QA room operations into Production certification.

## Messages

| Claim | Evidence | Result |
|---|---|---|
| Canonical QA schema | `v2-integration/preserved/v2-qa-messages-schema-principal500-reconciliation-r1-20261103/STATUS.json` | `QA_CERTIFIED`; `client_id` and `edited_at` repaired, `is_historical` not added |
| Principal500 import | `v2-integration/preserved/v2-principal500-qa-import-retry-after-schema-reconciliation-r1-20261103/STATUS.json` | `QA_CERTIFIED`; 500 inserts, 0 duplicates, 33/33 replies, idempotent retry |
| Production import readiness | `v2-integration/preserved/v2-principal500-production-import-preparation-r1-20261103/STATUS.json` | Ready package; Production import not executed; schema/catalog/authorization pending |
| Application consumption | `v2-integration/preserved/v2-principal500-qa-application-consumption-certification-r1-20261103/STATUS.json` | `PARTIAL / NAMED_FAILURES`; reactions 404, only 100/500 history reachable, `reply_to` mismatch, reply quotes lost |
| Realtime publication membership | `v2-integration/preserved/v2-messages-realtime-qa-publication-repair-recertification-r1-20261103/STATUS.json` | Membership repaired and post-verified in QA |
| Realtime functional delivery | Same package | `QA_PARTIAL`; unfiltered delivery passes, filtered `room_id` subscriptions reject; recertification pending |

The later publication repair supersedes the old “messages not a publication member” state. It does not close the filtered-delivery gap.
