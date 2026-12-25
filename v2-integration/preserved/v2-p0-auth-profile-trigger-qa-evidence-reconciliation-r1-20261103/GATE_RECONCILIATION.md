# Gate reconciliation

| Gate | Preserved state | Relation to Auth → Profile trigger |
|---|---|---|
| `V2_MVP_AUTH_RULES_ELIGIBILITY_QA_CLOSURE_R1` | `ACCEPTED_PARTIAL / CODE_AND_RUNTIME_CLOSED / EMAIL_CONFIG_PENDING` | Auth/session/onboarding/elegibility runtime is substantially evidenced; trigger-specific QA is explicitly missing because QA lacked the trigger. |
| `V2_MVP_PROFILE_PEOPLE_SAFETY_QA_FINAL_REPAIR_R1` | `CERTIFIED / FROZEN_100` | Profile CRUD, RLS, People, and Safety are certified; this does not certify creation of a profile at `auth.users` insert time. |
| Master Production bundle `V2_PRODUCTION_PROMOTION_MASTER_BUNDLE_PREP_R1` | `PARTIAL / NAMED_PRODUCTION_BUNDLE_GAPS` | Correctly lists `AUTH_PROFILE_TRIGGER_QA_EVIDENCE_MISSING` as open and blocks P03G. |

## Classification decision

`P0_AUTH_PROFILE_TRIGGER_QA_EVIDENCE_MISSING = REAL`

It is not `STALE`: the candidate trigger exists on disk, but the preserved QA report says the trigger was absent in QA and the observed profile rows came from application bootstrap. It is not fully absent either: the source contract and compensating bootstrap behavior are documented. The correct result is `PARTIAL / EXACT_TRIGGER_EVIDENCE_GAP`.

