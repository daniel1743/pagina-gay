# Collision and Duplication Risk Matrix

| Risk | Classification | Evidence-based reason | Current control |
|---|---|---|---|
| Duplicate profile | `LOW / NOT_REPRODUCED` in current bounded QA | Supabase profile path is keyed by Auth UUID; trigger/bootstrap use conflict protection, but trigger is not certified | Explicit profile/bootstrap checks; trigger evidence still open |
| Duplicate email identity | `P1 / REAL` | Foundation records 6 historical duplicate-email groups covering 18 accounts; no Firebase↔Supabase resolver | Future import runbook quarantines collisions |
| Orphan historical content | `P1 / REAL` | Principal500 has 500 null authors and snapshot-only attribution by policy | Preserve `historical_author`; no fake account creation |
| Wrong author attribution | `P1 / REAL_IF_HEURISTIC_MAPPING` | No authoritative map; name/email/UID heuristics are prohibited | `author_id=NULL`, non-clickable snapshots |
| Account takeover by email reuse | `LOW / NOT_REPRODUCED` | No automatic email claim exists in current code; collision is not auto-adopted | Recovery/quarantine required |
| Legacy UID collision | `LOW / NOT_REPRODUCED` | No live import or map rows were created by this gate | Future 1:1 unique map and verifier required |
| Lost anonymous continuity | `P1 / REAL` | 16,225 anonymous identities classified as non-migratable; no bridge | New Supabase guest identity / explicit owner policy |
| Re-verification of a historical verified user | `P1 / POLICY_UNRESOLVED` | `emailVerified` was observed but not retained; current Supabase path does not consult it | Owner must choose import confirmation/recovery policy |

No P0 takeover vulnerability is claimed. The P1 classifications describe continuity, attribution and support risk at cutover.
