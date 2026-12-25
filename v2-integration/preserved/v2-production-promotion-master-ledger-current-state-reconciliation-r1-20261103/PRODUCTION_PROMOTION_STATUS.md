# Production promotion status

| Domain | QA status | Candidate status | Production status | Required gate |
|---|---|---|---|---|
| Auth/Profile trigger | `QA_PARTIAL / trigger not executed` | `PRODUCTION_CANDIDATE_READY` | `NOT_EXECUTED` | Exact trigger QA, then catalog/authorization |
| Profile/People/Safety | `QA_CERTIFIED` | `PRODUCTION_CANDIDATE_READY` | `PREFLIGHT_PENDING / NOT_APPLIED` | Production catalog + authorization |
| Onboarding/P0 substrate | Capability QA certified for bounded operations; substrate gate partial | `PRODUCTION_CANDIDATE_READY` | `PREFLIGHT_PENDING` | QA/P0 substrate certification and norms decision |
| Rooms | Principal QA certified | Existing/candidate migrations ready | `PRODUCTION_PREFLIGHT_PENDING` | Catalog capture and authorized promotion |
| Messages import | Principal500 QA import certified | Production import package ready | `PRODUCTION_EXECUTION_PENDING` | Schema/catal​og proof, dependency certificate, owner authorization |
| Principal application | `QA_PARTIAL / NAMED_FAILURES` | Frontend repair active | Not promotable as closed | Fix and rerun application consumption gate |
| RLS/grants | Behavioral QA partial by domain | `PRODUCTION_CANDIDATE_READY` | `NOT_EXECUTED / VERIFIER_PENDING` | Authorized window + verifier |
| Realtime | `QA_PARTIAL / ACTIVE_REPAIR` | `PRODUCTION_CANDIDATE_READY` | `NOT_EXECUTED` | QA publication repair, then authorized Production step |
| Photo DB/Storage | QA certified; Production substrate absent | `PRODUCTION_CANDIDATE_READY` | `PREFLIGHT_PENDING` | P1 catalog/authorization |
| Photo worker | Type safety certified | Host operations package ready | Host not assigned / not installed | Host assignment and window |
| Public copy | Factual canonical reconciled | Source gate closed for claims | Legal finalization still pending | Norms/legal owner decisions |

## Allowed status meanings

- `QA_CERTIFIED`: bounded QA evidence passed.
- `QA_PARTIAL`: named QA failures or missing evidence remain.
- `PRODUCTION_CANDIDATE_READY`: candidate/verifier/rollback package exists.
- `PRODUCTION_PREFLIGHT_PENDING`: Production catalog or target checks are incomplete.
- `OWNER_AUTHORIZATION_PENDING`: no authorized window exists.
- `PRODUCTION_EXECUTION_PENDING`: candidate has not been applied.
- `PRODUCTION_VERIFIER_PENDING`: post-apply read-only verification has not run.

